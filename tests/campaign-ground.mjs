import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3007';
const stopServer = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const context = await browser.newContext({ viewport: { width: 1536, height: 1024 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const held = new Set();
async function input(goal, state, sprint = true) {
  const dx = goal ? goal.x - state.x : 0,
    dy = goal ? goal.y - state.y : 0;
  const wanted = new Set([
    ...(Math.abs(dx) > 10 ? [dx > 0 ? 'd' : 'a'] : []),
    ...(Math.abs(dy) > 10 ? [dy > 0 ? 's' : 'w'] : []),
    ...(goal && sprint ? ['Shift'] : []),
  ]);
  for (const key of held)
    if (!wanted.has(key)) {
      await page.keyboard.up(key);
      held.delete(key);
    }
  for (const key of wanted)
    if (!held.has(key)) {
      await page.keyboard.down(key);
      held.add(key);
    }
}
async function read() {
  return page.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const s = game.scene.getScene('campaign');
    return {
      id: s.id,
      completed: s.completed,
      kind: s.kind,
      x: s.x,
      y: s.y,
      clock: s.clock,
      noise: s.noise,
      caught: s.caught,
      wave: s.wave,
      bossHits: s.bossHits,
      nightReady: s.nightReady,
      nightUntil: s.nightUntil,
      jumpUntil: s.jumpUntil,
      lastJump: s.lastJump,
      diveTokens: s.diveTokens,
      diveFailures: s.diveFailures,
      diverBrake: s.diverBrake,
      enemies: s.enemies.map((e) => ({
        x: e.x,
        y: e.y,
        phase: e.phase,
        time: e.time,
        alive: e.alive,
        capturable: e.capturable,
        aimX: e.aimX,
        aimY: e.aimY,
        fromX: e.fromX,
        fromY: e.fromY,
      })),
      targets: s.targets.map((t) => ({ x: t.x, y: t.y, found: t.found })),
      traps: s.traps,
      modal: document.querySelector('#modal-title')?.textContent,
    };
  });
}
async function start(id, assisted = false) {
  await input(null, { x: 0, y: 0 });
  await page.evaluate(
    async ({ id, assisted }) => {
      const { game } = await import(
        [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
      );
      const { store } = await import('/src/state.ts');
      const { controls } = await import('/src/controls.ts');
      store.change((s) => {
        s.introSeen = true;
        s.completed = Array.from({ length: id - 1 }, (_, i) => i + 1);
        s.medallions = [];
        s.fish = 0;
        s.assistance = assisted ? [id] : [];
        s.skills = { doubleJump: true, speed: true, nightVision: true, wallClimb: true };
        s.records = {};
      });
      document.querySelector('#modal-root').innerHTML = '';
      controls.blocked = false;
      controls.clear();
      game.scene.stop('adventure');
      game.scene.stop('campaign');
      game.scene.start('campaign', { id });
    },
    { id, assisted },
  );
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
}
async function recover(state) {
  if (state.modal === 'Even de snorharen rechtzetten') {
    await input(null, state);
    await page.getByRole('button', { name: 'Opnieuw proberen', exact: true }).click();
    return true;
  }
  return false;
}
async function run(id, controller, seconds = 100) {
  if (
    process.env.SANDER_CHALLENGES &&
    !process.env.SANDER_CHALLENGES.split(',').map(Number).includes(id)
  )
    return;
  await start(id);
  const deadline = Date.now() + seconds * 1000;
  let state;
  let captured = false;
  while (Date.now() < deadline) {
    state = await read();
    if (state.completed) break;
    if (await recover(state)) continue;
    if (!captured && state.clock > 1.5) {
      captured = true;
      await page.screenshot({ path: `${output}/sander-kat-playing-${id}.png`, fullPage: true });
    }
    await controller(state);
    await page.waitForTimeout(35);
  }
  await input(null, state);
  assert.equal(
    (await read()).completed,
    true,
    `Challenge ${id} incomplete: ${JSON.stringify(await read())}`,
  );
  await page.screenshot({ path: `${output}/sander-kat-challenge-${id}.png`, fullPage: true });
  console.log(
    `CAMPAIGN ${id} PASS`,
    JSON.stringify({
      elapsed: state.clock,
      caught: state.caught,
      bossHits: state.bossHits,
      diveTokens: state.diveTokens,
    }),
  );
}
let combatTarget;
function combat() {
  combatTarget = undefined;
  return async (state) => {
    const live = state.enemies.filter((e) => e.alive);
    const threat = live
      .filter((e) => e.phase === 'warning' || e.phase === 'dash')
      .sort(
        (a, b) =>
          Math.hypot(a.x - state.x, a.y - state.y) - Math.hypot(b.x - state.x, b.y - state.y),
      )[0];
    const resting = live
      .filter((e) => e.phase === 'rest' && e.capturable)
      .sort(
        (a, b) =>
          Math.hypot(a.x - state.x, a.y - state.y) - Math.hypot(b.x - state.x, b.y - state.y),
      )[0];
    if (resting && (!threat || Math.hypot(resting.x - state.x, resting.y - state.y) < 140))
      combatTarget = { x: resting.x, y: resting.y };
    else if (threat) {
      const dx = threat.aimX - threat.fromX,
        dy = threat.aimY - threat.fromY,
        len = Math.hypot(dx, dy) || 1;
      const candidates = [-1, 1].map((side) => ({
        x: Math.min(1320, Math.max(200, threat.aimX - (dy / len) * 110 * side)),
        y: Math.min(770, Math.max(310, threat.aimY + (dx / len) * 110 * side)),
      }));
      combatTarget = candidates.sort(
        (a, b) =>
          Math.hypot(a.x - state.x, a.y - state.y) - Math.hypot(b.x - state.x, b.y - state.y),
      )[0];
    }
    // A mouse can run beyond the playable edge. Lure it back into the arena instead
    // of trying to reach an inaccessible corner or winning by stationary spam.
    if (resting && (resting.x < 150 || resting.x > 1370 || resting.y < 250 || resting.y > 830))
      combatTarget = { x: 768, y: 520 };
    await input(combatTarget, state);
    if (
      threat &&
      (threat.phase === 'dash' || threat.time < 0.15) &&
      state.clock - state.lastJump > 0.86
    )
      await page.keyboard.press('Space');
    if (resting && Math.hypot(resting.x - state.x, resting.y - state.y) < 80)
      await page.keyboard.press('f');
  };
}
try {
  await page.goto(url);
  await page.locator('#loading.loaded').waitFor();
  if (await page.getByRole('button', { name: 'Begin de jacht', exact: true }).isVisible())
    await page.getByRole('button', { name: 'Begin de jacht', exact: true }).click();
  await run(
    6,
    async (s) => {
      const near = Math.hypot(s.x - 780, s.y - 500) < 470;
      const pause = near && (s.noise > 55 || (s.noise > 10 && s.clock % 7 > 4.4));
      await input(pause ? null : { x: 1310, y: 330 }, s, false);
      if (near) await page.keyboard.down('c');
      else await page.keyboard.up('c');
    },
    60,
  );
  await page.keyboard.up('c');
  await run(10, combat(), 100);
  await run(
    12,
    async (s) => {
      const obstacle = Math.max(0, Math.ceil((s.y - 625) / 340));
      const x = obstacle % 2 === 0 ? 1000 : 560;
      await input({ x, y: s.y }, s, false);
      if (Math.abs(x - s.x) > 160 && s.clock - s.lastJump > 1.1) await page.keyboard.press('Space');
    },
    90,
  );
  await run(13, combat(), 150);
  await run(
    14,
    async (s) => {
      if (s.clock >= s.nightReady) await page.keyboard.press('q');
      const target = s.enemies
        .filter((e) => e.alive)
        .sort((a, b) => Math.hypot(s.x - a.x, s.y - a.y) - Math.hypot(s.x - b.x, s.y - b.y))[0];
      await input(target, s);
      if (target && Math.hypot(s.x - target.x, s.y - target.y) < 75) await page.keyboard.press('f');
      const threat = s.enemies.find((e) => e.alive && e.phase === 'dash');
      if (threat && s.clock - s.lastJump > 0.86) await page.keyboard.press('Space');
    },
    80,
  );
  await run(
    16,
    async (s) => {
      const enemy = s.enemies.find((e) => e.alive);
      if (!enemy) return;
      const trap = s.traps.reduce((best, t) =>
        Math.hypot(t.x - enemy.x, t.y - enemy.y) < Math.hypot(best.x - enemy.x, best.y - enemy.y)
          ? t
          : best,
      );
      const dx = trap.x - enemy.x,
        dy = trap.y - enemy.y,
        len = Math.hypot(dx, dy) || 1;
      const goal = {
        x: Math.min(1300, Math.max(210, trap.x + (dx / len) * 100)),
        y: Math.min(760, Math.max(320, trap.y + (dy / len) * 100)),
      };
      await input(goal, s);
      if (enemy.phase === 'dash' && s.clock - s.lastJump > 0.86) await page.keyboard.press('Space');
    },
    140,
  );
  if (
    !process.env.SANDER_CHALLENGES ||
    process.env.SANDER_CHALLENGES.split(',').map(Number).includes(22)
  ) {
    await start(22);
    let stationaryDeadline = Date.now() + 25000;
    while (Date.now() < stationaryDeadline) {
      const s = await read();
      if (s.completed || s.modal === 'Even de snorharen rechtzetten') break;
      if (s.clock - s.lastJump > 0.86) await page.keyboard.press('Space');
      await page.keyboard.press('f');
      await page.waitForTimeout(35);
    }
    assert.equal(
      (await read()).completed,
      false,
      'Standing still and spamming jump/capture must not win Knaagtand',
    );
    console.log('CAMPAIGN 22 STATIONARY SPAM CANNOT WIN PASS');
    await start(22);
    const fight = combat();
    let deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      const s = await read();
      if (s.bossHits >= 2) {
        await input(null, s);
        break;
      }
      await fight(s);
      await page.waitForTimeout(35);
    }
    assert.ok(
      (await read()).bossHits >= 2,
      'The fixture must earn two real boss captures before losing',
    );
    await page
      .getByRole('heading', { name: 'Even de snorharen rechtzetten', exact: true })
      .waitFor({ timeout: 30000 });
    assert.equal((await read()).bossHits, 0, 'Losing resets the boss attempt');
    await page.getByRole('button', { name: 'Opnieuw proberen', exact: true }).click();
    assert.equal(
      (await read()).enemies.filter((e) => e.alive).length,
      1,
      'A retry removes summoned guards',
    );
    console.log('CAMPAIGN 22 ACTUAL LOSS AND RETRY PASS');
  }
  await run(22, combat(), 180);
  assert.equal(errors.length, 0, errors.join('\n'));
} finally {
  await context.close();
  await browser.close();
  await stopServer();
}
