import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
import { freshMaze, moveMaze } from '../src/puzzles.ts';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3013',
  stop = await ensureTestServer(url);
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', (e) => errors.push(String(e)));
async function read(p = page) {
  return p.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const s = game.scene.getScene('adventure');
    return { x: s.x, y: s.y, mode: s.mode, clock: s.clock };
  });
}
async function initialize(p) {
  await p.goto(url);
  await p.locator('#loading.loaded').waitFor({ state: 'attached' });
  await p.getByRole('button', { name: 'Begin de jacht', exact: true }).click();
  await p.locator('#loading').waitFor({ state: 'hidden' });
}
async function positionBoss(p, x, y) {
  await p.evaluate(
    async ({ x, y }) => {
      const { game } = await import(
        [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
      );
      const s = game.scene.getScene('adventure');
      if (s.mode !== 'boss') s.startBoss();
      s.x = x;
      s.y = y;
      s.bossPhase = 'recover';
      s.bossTimer = 1000;
    },
    { x, y },
  );
}
async function hold(key, ms) {
  const start = (await read()).clock;
  await page.keyboard.down(key);
  const deadline = Date.now() + 8000;
  while ((await read()).clock - start < ms && Date.now() < deadline) await page.waitForTimeout(40);
  await page.keyboard.up(key);
  assert.ok((await read()).clock - start >= ms, 'Gameplay clock must advance while moving');
}
function route() {
  const q = [{ s: freshMaze(), path: [] }],
    seen = new Set();
  for (let i = 0; i < q.length; i++) {
    const { s, path } = q[i],
      k = [s.x, s.y, s.lever, s.moves % 8].join(',');
    if (seen.has(k)) continue;
    seen.add(k);
    for (const d of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const next = { ...s },
        r = moveMaze(next, ...d);
      if (r === 'win') return [...path, d];
      if (r === 'move') q.push({ s: next, path: [...path, d] });
    }
  }
  throw Error('No safe route');
}
try {
  await initialize(page);
  // The same prop still blocks exploration: only combat scenery is nonblocking.
  await page.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const s = game.scene.getScene('adventure');
    s.x = 565;
    s.y = 726;
  });
  await hold('w', 900);
  assert.ok((await read()).y > 680, 'Exploration crate must retain collision');
  const props = await page.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    return game.scene.getScene('adventure').obstacles;
  });
  for (const [i, o] of props.entries()) {
    await positionBoss(page, o.x, o.y + 90);
    await hold(i % 2 ? 'ArrowUp' : 'w', 850);
    assert.ok((await read()).y < o.y + 5, `Rinus movement blocked at prop ${i}`);
  }
  await positionBoss(page, 595, 726);
  await page.keyboard.down('a');
  await hold('w', 850);
  await page.keyboard.up('a');
  assert.ok((await read()).y < 625, 'Diagonal dodge must pass faded scenery');
  console.log(
    'RINUS keyboard: all 4 prop routes and diagonal dodge pass; exploration collision preserved',
  );
  // Reproduce the actual next-level transition through its completion dialog.
  await page.evaluate(async () => {
    const { store, validateSave, emit } = await import('/src/state.ts');
    store.data = validateSave({ ...store.data, chapter: 1, completed: [1, 2, 3, 4, 5], fish: 8 });
    store.save();
    emit('travel', { id: 6 });
  });
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  const held = new Set();
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    const s = await page.evaluate(async () => {
      const { game } = await import(
        [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
      );
      const c = game.scene.getScene('campaign');
      return { x: c.x, y: c.y, noise: c.noise, clock: c.clock, completed: c.completed };
    });
    if (s.completed) break;
    const near = Math.hypot(s.x - 780, s.y - 500) < 470,
      pause = near && (s.noise > 55 || (s.noise > 10 && s.clock % 7 > 4.4));
    const wanted = new Set(
      pause
        ? []
        : [
            ...(Math.abs(1310 - s.x) > 10 ? ['d'] : []),
            ...(Math.abs(330 - s.y) > 10 ? ['w'] : []),
            ...(near ? ['c'] : []),
          ],
    );
    for (const k of held)
      if (!wanted.has(k)) {
        await page.keyboard.up(k);
        held.delete(k);
      }
    for (const k of wanted)
      if (!held.has(k)) {
        await page.keyboard.down(k);
        held.add(k);
      }
    await page.waitForTimeout(35);
  }
  for (const k of held) await page.keyboard.up(k);
  await page.getByRole('button', { name: 'Verder op muizenjacht', exact: true }).click();
  await page.locator('#maze-board').waitFor();
  await page.keyboard.press('d');
  assert.match(await page.locator('#maze-feedback').textContent(), /Stap 1/);
  await page.getByRole('button', { name: 'Begin opnieuw', exact: true }).click();
  await page.getByRole('button', { name: 'Sluiten', exact: true }).click();
  await page.waitForFunction(() =>
    document.querySelector('#interact-prompt')?.textContent.includes('Start het muizendoolhof'),
  );
  await page.locator('#interact-prompt').click();
  await page.locator('#maze-board').waitFor();
  await page.getByRole('button', { name: 'Sluiten', exact: true }).click();
  await page.keyboard.press('e');
  await page.locator('#maze-board').waitFor();
  // One press is one step even after closing and reopening the window.
  await page.keyboard.press('ArrowDown');
  assert.match(await page.locator('#maze-feedback').textContent(), /Stap 1/);
  await page.getByRole('button', { name: 'Begin opnieuw', exact: true }).click();
  for (const [i, [dx, dy]] of route().entries())
    await page.keyboard.press(
      i % 2
        ? { '0,1': 's', '0,-1': 'w', '1,0': 'd', '-1,0': 'a' }[[dx, dy].join(',')]
        : { '0,1': 'ArrowDown', '0,-1': 'ArrowUp', '1,0': 'ArrowRight', '-1,0': 'ArrowLeft' }[
            [dx, dy].join(',')
          ],
    );
  await page
    .getByRole('dialog')
    .getByRole('heading', { name: 'Een route door het woud', exact: true })
    .waitFor();
  await page.keyboard.press('w');
  assert.deepEqual(errors, [], 'Maze listener must stop when the puzzle is replaced');
  await page.getByRole('button', { name: 'Achter Victor aan', exact: true }).click();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  assert.ok(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')).completed.includes(7),
    ),
  );
  console.log(
    'MAZE: real stealth6 -> maze7 transition, WASD/arrows, E reopen, no duplicate listener, complete -> Victor8 passed',
  );
  await page.close();
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    }),
    mobile = await context.newPage();
  mobile.on('pageerror', (e) => errors.push(String(e)));
  await initialize(mobile);
  await positionBoss(mobile, 565, 726);
  const start = await read(mobile),
    joy = await mobile.locator('#joystick').boundingBox(),
    cdp = await context.newCDPSession(mobile);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: joy.x + joy.width / 2, y: joy.y + joy.height / 2 - 30, id: 1 }],
  });
  const movementDeadline = Date.now() + 8000;
  while ((await read(mobile)).y >= start.y - 130 && Date.now() < movementDeadline)
    await mobile.waitForTimeout(40);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(
    (await read(mobile)).y < start.y - 125,
    'Joystick up must cross the former crate collider',
  );
  await mobile.screenshot({
    path: `${output}/rinus-free-movement-mobile.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await mobile.evaluate(async () => {
    const { store, validateSave, emit } = await import('/src/state.ts');
    store.data = validateSave({ ...store.data, chapter: 1, completed: [1, 2, 3, 4, 5, 6] });
    store.save();
    emit('travel', { id: 7 });
  });
  await mobile.locator('#maze-board').waitFor();
  const arrow = mobile.getByRole('button', { name: 'Doolhof omlaag', exact: true });
  const box = await arrow.boundingBox();
  assert.ok(
    box.y >= 0 && box.y + box.height <= 844,
    'Touch arrows must be visible without searching below the fold',
  );
  await arrow.tap();
  assert.match(await mobile.locator('#maze-feedback').textContent(), /Stap 1/);
  await mobile.screenshot({
    path: `${output}/maze-start-mobile.png`,
    fullPage: true,
    animations: 'disabled',
  });
  assert.deepEqual(errors, []);
  await context.close();
  console.log('MOBILE: native joystick up during Rinus and visible maze touch controls passed');
} finally {
  await browser.close();
  await stop();
}
