import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
import { BALANCE, balanceWeather, isLooseRope } from '../src/balance.ts';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3033',
  stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
let page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
async function read() {
  return page.evaluate(async () => {
    const { game } = await import('/src/main.ts');
    const { store } = await import('/src/state.ts');
    const a = game.scene.getScene('adventure'),
      c = game.scene.getScene('campaign');
    return {
      mode: a.mode,
      b: { ...a.balance },
      rinus: a.bossHits,
      phase: a.bossPhase,
      caught: c.caught,
      hits: c.bossHits,
      completed: [...store.data.completed],
      fish: store.data.fish,
      active: c.scene.isActive(),
      first: c.enemies[0] && { alive: c.enemies[0].alive, phase: c.enemies[0].phase },
    };
  });
}
async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn()) return;
    await page.waitForTimeout(20);
  }
  throw Error('Timed out waiting for game state');
}
async function seed(id) {
  await page.goto(url);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.evaluate(async (id) => {
    const { store, freshSave, validateSave } = await import('/src/state.ts');
    const s = freshSave();
    s.introSeen = true;
    s.completed = Array.from({ length: id - 1 }, (_, i) => i + 1);
    s.chapter = id <= 4 ? 0 : id <= 8 ? 1 : id <= 13 ? 2 : id <= 18 ? 3 : id <= 22 ? 4 : 5;
    s.fish = 9;
    s.interludes.completed = ['crane', 'warehouse', 'mirrors', 'factory'];
    store.data = validateSave(s);
    store.save();
  }, id);
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'hidden' });
  if (id > 4) await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
}
let keys = new Set();
async function setKeys(wanted) {
  const next = new Set(wanted);
  for (const k of keys) if (!next.has(k)) await page.keyboard.up(k);
  for (const k of next) if (!keys.has(k)) await page.keyboard.down(k);
  keys = next;
}
function ropeKeys(b) {
  const walking = Math.abs(b.speed) / BALANCE.walkSpeed,
    loose = isLooseRope(b.progress) ? 1.55 : 1;
  const steps =
    (Math.sin((b.progress * 850) / 16) * 0.5 + Math.sin((b.progress * 850) / 9 + 0.8) * 0.16) *
    walking;
  const force = balanceWeather(b.phase).force;
  const correction =
    (-b.tilt * 9 - b.velocity * 3 - force * (0.35 + walking * 0.95) * loose - steps * loose) / 4.5;
  return [
    ...(Math.abs(b.tilt) > 0.25 || balanceWeather(b.phase).stage === 'gust' ? [] : ['w']),
    ...(correction > 0.12 ? ['d'] : correction < -0.12 ? ['a'] : []),
  ];
}
async function rinus(phase, time, queue = false) {
  await page.evaluate(
    async ({ phase, time, queue }) => {
      const { game } = await import('/src/main.ts');
      const { controls } = await import('/src/controls.ts');
      const a = game.scene.getScene('adventure');
      if (a.mode === 'boss') a.endBoss();
      a.startBoss();
      a.x = 760;
      a.y = 500;
      a.hero.setPosition(a.x, a.y);
      a.boss.setPosition(700, 500);
      a.bossFrom = { x: 700, y: 500 };
      a.bossAim = { x: 700, y: 500 };
      a.bossFollowup = false;
      a.bossPhase = phase;
      a.bossTimer = time;
      a.lastAttack = a.clock - 50;
      if (queue) controls.trigger('attack');
    },
    { phase, time, queue },
  );
}
async function enemy(id, phase, time, queue = false) {
  await page.evaluate(
    async ({ phase, time, queue }) => {
      const { game } = await import('/src/main.ts');
      const { controls } = await import('/src/controls.ts');
      const c = game.scene.getScene('campaign');
      c.captureInput.clear();
      c.caught = c.bossHits = 0;
      c.x = 760;
      c.y = 500;
      c.hero.setPosition(760, 500);
      c.lastAttack = c.clock - 0.05;
      for (const [i, e] of c.enemies.entries()) {
        e.alive = true;
        e.sprite.setVisible(true);
        e.x = i ? 1250 : 700;
        e.y = i ? 750 : 500;
        e.phase = phase;
        e.time = time;
        e.capturable = phase === 'rest';
        e.following = false;
        e.fromX = e.aimX = e.x;
        e.fromY = e.aimY = e.y;
        e.sprite.setPosition(e.x, e.y);
      }
      if (queue) controls.trigger('attack');
    },
    { id, phase, time, queue },
  );
}
try {
  await seed(2);
  await page.evaluate(async () => {
    const { game } = await import('/src/main.ts');
    game.scene.getScene('adventure').startBalance();
  });
  await until(async () => {
    const s = await read();
    await setKeys(ropeKeys(s.b));
    return s.b.checkpoint === 0.5;
  }, 120000);
  await setKeys(['w', 'd']);
  await until(async () => (await read()).b.falls > 0, 20000);
  await setKeys([]);
  assert.equal((await read()).b.checkpoint, 0.5);
  await until(async () => {
    const s = await read();
    if (s.completed.includes(2)) return true;
    await setKeys(ropeKeys(s.b));
    return false;
  }, 120000);
  await setKeys([]);
  assert.equal((await read()).b.finished, true);
  assert.equal((await read()).mode, 'explore');
  const fish = (await read()).fish;
  await page.locator('.modal-close').click();
  // The player has visibly arrived on the final deck at the exact old timeout boundary.
  await page.evaluate(async () => {
    const { game } = await import('/src/main.ts');
    const { controls } = await import('/src/controls.ts');
    const a = game.scene.getScene('adventure');
    a.startBalance();
    Object.assign(a.balance, {
      checkpoint: 0.5,
      progress: 0.93499,
      speed: 48,
      started: true,
      everStarted: true,
      sectionTime: 17.999,
    });
    controls.keys.add('KeyW');
  });
  await until(async () => (await read()).b.finished);
  await setKeys([]);
  assert.equal((await read()).b.falls, 0);
  assert.equal((await read()).fish, fish);
  await page.waitForTimeout(300);
  assert.equal((await read()).b.progress, 1);
  await mkdir('/tmp/sander-kat-qa', { recursive: true });
  await page.screenshot({ path: '/tmp/sander-kat-qa/rope-arrival-fixed.png', fullPage: true });
  console.log(
    'ROPE: actual keyboard checkpoint -> fall -> full second half -> win; visible landing at deadline wins once, no respawn',
  );
  await seed(4);
  await rinus('stunned', 0.3);
  await page.keyboard.press('f');
  await until(async () => (await read()).rinus === 1);
  await page.keyboard.press('f');
  assert.equal((await read()).rinus, 1);
  await rinus('dash', 0.06);
  await page.keyboard.press('f');
  await until(async () => (await read()).rinus === 1);
  await rinus('warning', 1);
  await page.keyboard.press('f');
  await page.waitForTimeout(220);
  assert.equal((await read()).rinus, 0);
  await page.evaluate(async () => {
    const { game } = await import('/src/main.ts');
    const a = game.scene.getScene('adventure');
    a.bossPhase = 'stunned';
    a.bossTimer = 0.5;
  });
  await page.waitForTimeout(40);
  assert.equal((await read()).rinus, 0, 'expired F must not catch automatically');
  await page.keyboard.press('f');
  await until(async () => (await read()).rinus === 1);
  await rinus('stunned', 1);
  await page.locator('#interact-prompt[data-capture="true"]').waitFor();
  assert.equal(await page.locator('#interact-prompt kbd').textContent(), 'F');
  await page.locator('#interact-prompt').click();
  await until(async () => (await read()).rinus === 1);
  console.log(
    'RINUS: fast repeat after missed input, buffered dash end, invulnerable phase, expiry and contextual F button PASS',
  );
  for (const id of [13, 22]) {
    await seed(id);
    await enemy(id, 'rest', 0.3);
    await page.keyboard.press('f');
    await until(async () => (id === 22 ? (await read()).hits === 1 : (await read()).caught === 1));
    await enemy(id, 'rest', 0.001, true);
    await until(async () => (id === 22 ? (await read()).hits === 1 : (await read()).caught === 1));
    await enemy(id, 'dash', 0.04);
    await page.keyboard.press('f');
    await until(async () => (id === 22 ? (await read()).hits === 1 : (await read()).caught === 1));
    console.log('ARENA', id, 'F near last rest frame and buffered sprint transition PASS');
  }
  for (const id of [8, 24]) {
    await seed(id);
    await page.evaluate(async () => {
      const { game } = await import('/src/main.ts');
      const { controls } = await import('/src/controls.ts');
      const c = game.scene.getScene('campaign'),
        g = c.level.goal,
        last = c.level.platforms.length - 1;
      c.x = c.runner.x = g.x;
      c.y = c.runner.y = g.y;
      c.runner.grounded = last;
      c.runner.reached = true;
      c.clock = Math.asin(0.765) / 4.2;
      c.targets[0].x = g.x + 76.5;
      c.targets[0].y = g.y;
      c.targets[0].sprite.setPosition(g.x + 76.5, g.y);
      c.hero.setPosition(g.x, g.y);
      controls.trigger('attack');
    });
    await until(async () => (await read()).completed.includes(id));
    console.log('CHASE', id, 'F catches the visible mouse before it moves out of range PASS');
  }
  await page.close();
  page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  await seed(4);
  await rinus('stunned', 1);
  await page.locator('[data-action="attack"]').tap();
  await until(async () => (await read()).rinus === 1);
  for (const id of [13, 22]) {
    await seed(id);
    await enemy(id, 'rest', 1);
    await page.locator('[data-action="attack"]').tap();
    await until(async () => (id === 22 ? (await read()).hits === 1 : (await read()).caught === 1));
  }
  await page.screenshot({ path: '/tmp/sander-kat-qa/capture-mobile-fixed.png', fullPage: true });
  console.log('MOBILE: native attack button catches Rinus and arena bosses PASS');
  assert.deepEqual(errors, []);
} finally {
  await setKeys([]).catch(() => {});
  await browser.close();
  await stop();
}
