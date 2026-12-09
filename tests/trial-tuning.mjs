import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3018',
  stop = await ensureTestServer(url);
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }),
  errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
async function start(p, id) {
  await p.goto(url);
  await p.locator('#loading.loaded').waitFor({ state: 'attached' });
  await p.evaluate(async (id) => {
    const { store, freshSave, validateSave } = await import('/src/state.ts');
    store.data = validateSave({
      ...freshSave(),
      introSeen: true,
      chapter: id <= 8 ? 1 : id <= 13 ? 2 : 3,
      fish: 12,
      completed: Array.from({ length: id - 1 }, (_, i) => i + 1),
    });
    store.save();
  }, id);
  await p.reload();
  await p.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  await p.locator('#loading').waitFor({ state: 'hidden' });
}
async function read(p = page) {
  return p.evaluate(async () => {
    const { game } = await import(
        [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
      ),
      s = game.scene.getScene('campaign');
    return {
      id: s.id,
      x: s.x,
      y: s.y,
      clock: s.clock,
      lastJump: s.lastJump,
      diveTokens: s.diveTokens,
      diveFailures: s.diveFailures,
      completed: s.completed,
      nightReady: s.nightReady,
      caught: s.caught,
      runner: s.runner && { ...s.runner },
      targets: s.targets.map((t) => ({ found: t.found, visible: t.sprite.visible })),
      enemies: s.enemies.map((e) => ({ x: e.x, y: e.y, alive: e.alive, phase: e.phase })),
    };
  });
}
async function until(predicate, p = page, timeout = 10000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const s = await read(p);
    if (predicate(s)) return s;
    await p.waitForTimeout(35);
  }
  throw Error(`State not reached: ${JSON.stringify(await read(p))}`);
}
let keys = new Set();
async function input(wanted) {
  const next = new Set(wanted);
  for (const k of keys) if (!next.has(k)) await page.keyboard.up(k);
  for (const k of next) if (!keys.has(k)) await page.keyboard.down(k);
  keys = next;
}
async function steerDive(s) {
  const obstacle = Math.max(0, Math.ceil((s.y - 625) / 340)),
    x = obstacle % 2 === 0 ? 1000 : 560;
  await input(Math.abs(x - s.x) > 10 ? [x > s.x ? 'd' : 'a'] : []);
  if (Math.abs(x - s.x) > 160 && s.clock - s.lastJump > 1.1) await page.keyboard.press('Space');
}
try {
  await start(page, 12);
  let failed = false;
  let failuresBefore = 0;
  const deadline = Date.now() + 100000;
  while (Date.now() < deadline) {
    const s = await read();
    if (s.y > 1700 && s.diveTokens >= 3) {
      failuresBefore = s.diveFailures;
      await input(['a']);
      failed = true;
      break;
    }
    await steerDive(s);
    await page.waitForTimeout(35);
  }
  assert.equal(failed, true, 'Reach a later part of the dive before provoking an error');
  await until((s) => s.diveFailures > failuresBefore);
  await input([]);
  const reset = await read();
  assert.ok(reset.y < 350, 'Any error must reset to the very top');
  assert.equal(reset.diveTokens, 0);
  assert.ok(reset.targets.every((t) => !t.found && t.visible));
  assert.equal(reset.completed, false);
  console.log('DIVE: late error resets entire run and all alphabet pieces');
  const cleanDeadline = Date.now() + 90000;
  while (Date.now() < cleanDeadline) {
    const s = await read();
    if (s.completed) break;
    assert.equal(s.diveFailures, reset.diveFailures, 'The successful attempt must stay flawless');
    await steerDive(s);
    await page.waitForTimeout(35);
  }
  await input([]);
  assert.equal((await read()).completed, true);
  assert.ok((await read()).diveTokens >= 5);
  console.log('DIVE: complete flawless attempt without paid help');
  await start(page, 14);
  await page.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const s = game.scene.getScene('campaign'),
      e = s.enemies[0];
    s.x = e.x - 40;
    s.y = e.y;
    e.phase = 'warning';
    e.time = 1000;
    e.capturable = false;
  });
  await page.keyboard.press('f');
  await until((s) => s.caught === 1);
  assert.equal((await read()).enemies[0].alive, false);
  console.log('DARK: F catches an adjacent mouse even outside its resting phase');
  await start(page, 14);
  const darkDeadline = Date.now() + 90000;
  while (Date.now() < darkDeadline) {
    const s = await read();
    if (s.completed) break;
    if (await page.getByRole('button', { name: 'Opnieuw proberen', exact: true }).isVisible()) {
      await input([]);
      await page.getByRole('button', { name: 'Opnieuw proberen', exact: true }).click();
      continue;
    }
    if (s.clock >= s.nightReady) await page.keyboard.press('q');
    const target = s.enemies
      .filter((e) => e.alive)
      .sort((a, b) => Math.hypot(s.x - a.x, s.y - a.y) - Math.hypot(s.x - b.x, s.y - b.y))[0];
    await input(
      target
        ? [
            'Shift',
            ...(Math.abs(target.x - s.x) > 10 ? [target.x > s.x ? 'd' : 'a'] : []),
            ...(Math.abs(target.y - s.y) > 10 ? [target.y > s.y ? 's' : 'w'] : []),
          ]
        : [],
    );
    if (target && Math.hypot(target.x - s.x, target.y - s.y) < 75) await page.keyboard.press('f');
    if (s.enemies.some((e) => e.alive && e.phase === 'dash') && s.clock - s.lastJump > 0.86)
      await page.keyboard.press('Space');
    await page.waitForTimeout(35);
  }
  await input([]);
  assert.equal((await read()).completed, true);
  assert.equal((await read()).caught, 4);
  console.log('DARK: four moving mice caught with real movement, Q and F');
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    }),
    mobile = await context.newPage();
  mobile.on('pageerror', (e) => errors.push(String(e)));
  await start(mobile, 8);
  const before = await read(mobile);
  await mobile.getByRole('button', { name: 'Springen', exact: true }).tap();
  await until((s) => s.runner.jumps === 1 && s.runner.vy > -50, mobile);
  await mobile.getByRole('button', { name: 'Springen', exact: true }).tap();
  await until((s) => s.runner.jumps === 2 && s.y < before.y - 155, mobile);
  const after = await read(mobile);
  assert.equal(after.runner.jumps, 2);
  assert.ok(after.y < before.y - 150, 'Native touch double jump rises above a single jump');
  await mobile.screenshot({
    path: `${output}/mobile-victor-double.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await start(mobile, 14);
  await mobile.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const s = game.scene.getScene('campaign'),
      e = s.enemies[0];
    s.x = e.x - 40;
    s.y = e.y;
    e.phase = 'warning';
    e.time = 1000;
    e.capturable = false;
  });
  await mobile.getByRole('button', { name: 'Speciale vaardigheid', exact: true }).tap();
  await mobile.getByRole('button', { name: 'Vangen', exact: true }).tap();
  await until((s) => s.caught === 1, mobile);
  assert.equal((await read(mobile)).caught, 1);
  await mobile.waitForTimeout(600);
  await mobile.screenshot({
    path: `${output}/mobile-dark-capture.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await context.close();
  assert.deepEqual(errors, []);
  console.log('MOBILE: native double jump and night capture button passed');
} finally {
  await browser.close();
  await stop();
}
