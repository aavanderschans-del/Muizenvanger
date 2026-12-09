import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
import { CRANE, craneHook, craneDock } from '../src/crane.ts';

const url = process.env.SANDER_URL || 'http://127.0.0.1:3018';
const stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const errors = [];
async function read(page) {
  return page.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const scene = game.scene.getScene('interlude');
    return { ...scene.crane, active: scene.scene.isActive(), id: scene.interludeId };
  });
}
async function seed(page, fish = 8) {
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.evaluate(async (fish) => {
    const { store, freshSave, validateSave } = await import('/src/state.ts');
    const save = freshSave();
    save.introSeen = true;
    save.completed = Array.from({ length: 9 }, (_, i) => i + 1);
    save.chapter = 2;
    save.fish = fish;
    store.data = validateSave(save);
    store.save();
  }, fish);
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Aan de kraan', exact: true }).click();
  assert.equal((await read(page)).id, 'crane');
}
const context = await browser.newContext({ viewport: { width: 1536, height: 1024 } });
const page = await context.newPage();
let held = new Set();
async function setKeys(wanted) {
  const next = new Set(wanted);
  for (const key of held) if (!next.has(key)) await page.keyboard.up(key);
  for (const key of next) if (!held.has(key)) await page.keyboard.down(key);
  held = next;
}
try {
  if (!process.env.SANDER_CRANE_MOBILE_ONLY) {
    await seed(page);
    let stage = 'source',
      paused = false,
      photographed = false,
      lastDelivered = -1;
    const deadline = Date.now() + 300000;
    while (Date.now() < deadline) {
      const state = await read(page);
      if (state.finished) break;
      assert.equal(state.active, true);
      const hook = craneHook(state),
        dock = craneDock(state);
      if (state.delivered !== lastDelivered) {
        lastDelivered = state.delivered;
        console.log(`CRANE delivered ${state.delivered}/4 at ${state.elapsed.toFixed(1)}s`);
      }
      if (!paused && state.attached) {
        await setKeys([]);
        await page.keyboard.press('i');
        await page.getByRole('heading', { name: 'Wat zit er in je tas?' }).waitFor();
        assert.match(await page.locator('.modal').textContent(), /De havenkraan/);
        const stopped = await read(page);
        await page.waitForTimeout(300);
        assert.equal((await read(page)).elapsed, stopped.elapsed, 'Inventory must pause physics');
        await page.locator('#inventory-trial').click();
        assert.equal((await read(page)).attached, true, 'Opening inventory must preserve cargo');
        paused = true;
      }
      if (!photographed && state.attached && state.trolley > 600) {
        await page.screenshot({ path: `${output}/interlude-crane-playing.png`, fullPage: true });
        photographed = true;
      }
      if (!state.attached) stage = 'source';
      else if (stage === 'source') stage = 'raise';
      if (stage === 'raise' && hook.y < 315) stage = 'cross';
      if (
        stage === 'cross' &&
        Math.abs(hook.x - dock.x) < 20 &&
        Math.abs(hook.vx - dock.velocity) < 28
      )
        stage = 'lower';
      const x = stage === 'source' ? CRANE.source.x : stage === 'raise' ? state.trolley : dock.x;
      const y =
        stage === 'source'
          ? CRANE.source.y - CRANE.cargoHalf
          : stage === 'lower'
            ? dock.y - CRANE.cargoHalf - 3
            : 285;
      const vx = stage === 'lower' || stage === 'cross' ? dock.velocity : 0;
      const horizontal = (vx + (x - hook.x) * 1.6 - hook.vx * 0.6) / 180;
      const vertical = ((y - hook.y) * 1.5 - hook.vy * 0.5) / 120;
      const interact = !state.attached
        ? Math.hypot(hook.x - x, hook.y - y) < 20 && Math.hypot(hook.vx, hook.vy) < 30
        : stage === 'lower' &&
          Math.abs(hook.x - dock.x) < 14 &&
          Math.abs(hook.y - y) < 9 &&
          Math.hypot(hook.vx - dock.velocity, hook.vy) < 32;
      await setKeys([
        ...(Math.abs(horizontal) > 0.1 ? [horizontal > 0 ? 'd' : 'a'] : []),
        ...(Math.abs(vertical) > 0.1 ? [vertical > 0 ? 's' : 'w'] : []),
      ]);
      if (interact) await page.keyboard.press('e');
      await page.waitForTimeout(25);
    }
    await setKeys([]);
    const final = await read(page);
    assert.equal(final.finished, true, JSON.stringify(final));
    assert.equal(final.delivered, 4);
    assert.equal(paused, true);
    let save = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')),
    );
    assert.deepEqual(save.interludes.completed, ['crane']);
    assert.equal(save.fish, 9);
    assert.deepEqual(save.interludes.assistance, []);
    await page.screenshot({ path: `${output}/interlude-crane-completed.png`, fullPage: true });
    await page.getByRole('button', { name: 'Verder op jacht', exact: true }).click();
    await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).waitFor();
    save = await page.evaluate(() => JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')));
    assert.equal(save.fish, 9);
    console.log(
      'CRANE full keyboard route, pause, completion reward and next trial PASS',
      JSON.stringify(final),
    );
  }
  await context.close();
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const touch = await mobile.newPage();
  await seed(touch, 3);
  await touch.bringToFront();
  const start = await read(touch),
    joy = await touch.locator('#joystick').boundingBox();
  assert.ok(joy);
  const cdp = await mobile.newCDPSession(touch),
    x = joy.x + joy.width / 2,
    y = joy.y + joy.height / 2;
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: x + 23, y: y + 23, id: 1 }],
  });
  const touchDeadline = Date.now() + 10000;
  while (Date.now() < touchDeadline && (await read(touch)).elapsed - start.elapsed < 0.6)
    await touch.waitForTimeout(50);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const moved = await read(touch);
  await touch.screenshot({ path: `${output}/interlude-crane-mobile-input.png`, fullPage: true });

  assert.ok(moved.trolley > start.trolley + 15, 'Joystick must move trolley');
  assert.ok(moved.length > start.length + 10, 'Joystick must lower hook');
  await touch.getByRole('button', { name: 'Vracht grijpen of loslaten', exact: true }).tap();
  await touch.waitForFunction(() =>
    document.querySelector('#toast')?.textContent.includes('lege haak'),
  );
  assert.equal((await read(touch)).attached, false);
  await touch.getByRole('button', { name: 'Dagboek', exact: true }).tap();
  await touch.getByRole('button', { name: 'Open je inventaris', exact: true }).tap();
  await touch.locator('#buy-help').tap();
  await touch.locator('#inventory-trial').tap();
  await touch.waitForTimeout(200);
  assert.match(await touch.locator('#challenge-hud').textContent(), /Gekochte hulp actief/);
  const helped = await touch.evaluate(() =>
    JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')),
  );
  assert.equal(helped.fish, 0);
  assert.deepEqual(helped.interludes.assistance, ['crane']);
  await touch.screenshot({ path: `${output}/interlude-crane-mobile.png`, fullPage: true });
  assert.deepEqual(errors, []);
  console.log('CRANE mobile native joystick, help purchase and resume PASS');
  await mobile.close();
} finally {
  await browser.close();
  await stop();
}
