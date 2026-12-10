import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
import { TRAIL_SOLUTION } from '../src/trail-puzzle.ts';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3037';
const stop = await ensureTestServer(url);
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const errors = [];
async function start(page) {
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(url);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.evaluate(async () => {
    const { store, freshSave, validateSave } = await import('/src/state.ts');
    const save = freshSave();
    save.introSeen = true;
    save.completed = Array.from({ length: 21 }, (_, i) => i + 1);
    save.chapter = 4;
    save.fish = 6;
    store.data = validateSave(save);
    store.save();
  });
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.locator('#trail-board').waitFor();
}
const save = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')));
const cell = (page, index) => page.locator(`[data-trail="${index}"]`);
async function play(page, touch = false, firstPair = 0) {
  for (const path of TRAIL_SOLUTION.slice(firstPair)) {
    for (const index of path) {
      if (touch) await cell(page, index).tap();
      else await cell(page, index).click();
    }
  }
}
try {
  const desktop = await browser.newContext({ viewport: { width: 1536, height: 1024 } });
  const page = await desktop.newPage();
  await start(page);
  assert.equal(await page.locator('#trail-board button').count(), 36);
  assert.equal(await page.locator('.full-guide[open]').count(), 0, 'Full rules stay collapsed');
  assert.equal(await page.locator('.full-guide').count(), 1);
  await page.locator('.full-guide summary').click();
  assert.match(await page.locator('.full-guide').textContent(), /Enter|pijlen/);
  await page.locator('.full-guide summary').click();
  await cell(page, 4).click();
  await cell(page, 5).click();
  const board = await page.locator('#trail-board').innerHTML();
  await cell(page, 20).click();
  assert.equal(await page.locator('#trail-board').innerHTML(), board, 'Cannot jump over cells');
  await page.locator('#interlude-shop').click();
  await page.locator('#inventory-trial').click();
  assert.equal(await page.locator('#trail-board').innerHTML(), board, 'Shop preserves drawn route');
  await page.locator('.modal-close').click();
  await page.keyboard.press('e');
  await page.locator('#trail-board').waitFor();
  assert.equal(
    await page.locator('#trail-board').innerHTML(),
    board,
    'Closing and E reopening preserve route',
  );
  await page.keyboard.press('z');
  assert.match(await page.locator('#trail-progress').textContent(), /1 \/ 36/);
  await page.locator('#trail-reset').click();
  assert.match(await page.locator('#trail-progress').textContent(), /0 \/ 36/);
  // Native keyboard entry and drawing through the first pair.
  await cell(page, 4).focus();
  await page.keyboard.press('Enter');
  for (const key of [
    'ArrowRight',
    'ArrowDown',
    'ArrowLeft',
    'ArrowDown',
    'ArrowRight',
    'ArrowDown',
  ])
    await page.keyboard.press(key);
  assert.match(await page.locator('#trail-progress').textContent(), /1 \/ 5 sporen/);
  await page.locator('#trail-reset').click();
  // Directly connecting adjacent clock endpoints leaves holes, so it cannot win.
  for (const index of [9, 8]) await cell(page, index).click();
  assert.equal((await save(page)).interludes.completed.includes('factory'), false);
  await page.locator('#trail-reset').click();
  await page.screenshot({
    path: `${output}/trail-board-desktop.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await play(page);
  assert.ok((await save(page)).interludes.completed.includes('factory'));
  assert.equal((await save(page)).fish, 7);
  console.log(
    'TRAIL desktop: baseline all five paths, incomplete rejected, undo/reset, keyboard, menu/E cache, one-time reward PASS',
  );
  await start(page);
  for (const path of TRAIL_SOLUTION.slice(1))
    for (const index of path) await cell(page, index).click();
  await page.locator('#interlude-shop').click();
  await page.locator('#buy-help').click();
  await page.locator('#inventory-trial').click();
  await page.waitForFunction(() =>
    JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')).interludes.completed.includes(
      'factory',
    ),
  );
  assert.ok((await save(page)).interludes.completed.includes('factory'));
  assert.equal((await save(page)).fish, 4, 'Help completes the last remaining path exactly once');
  await desktop.close();

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const touch = await mobile.newPage();
  await start(touch);
  await cell(touch, 9).tap();
  await cell(touch, 3).tap();
  await touch.locator('#trail-undo').tap();
  assert.match(await touch.locator('#trail-progress').textContent(), /1 \/ 36/);
  await touch.locator('#interlude-shop').tap();
  await touch.locator('#buy-help').tap();
  await touch.locator('#inventory-trial').tap();
  assert.equal((await save(touch)).fish, 3);
  assert.ok((await save(touch)).interludes.assistance.includes('factory'));
  assert.equal(await touch.locator('.trail-locked').count(), TRAIL_SOLUTION[0].length);
  const fixed = await touch.locator('#trail-board').innerHTML();
  const lockedBox = await cell(touch, 4).boundingBox();
  assert.ok(lockedBox);
  await touch.touchscreen.tap(
    lockedBox.x + lockedBox.width / 2,
    lockedBox.y + lockedBox.height / 2,
  );
  assert.equal(
    await touch.locator('#trail-board').innerHTML(),
    fixed,
    'Paid fixed path cannot be erased',
  );
  await touch.locator('#trail-reset').tap();
  assert.equal(await touch.locator('.trail-locked').count(), TRAIL_SOLUTION[0].length);
  await touch.locator('#trail-board').scrollIntoViewIfNeeded();
  await touch.screenshot({
    path: `${output}/trail-board-mobile.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await play(touch, true, 1);
  assert.ok((await save(touch)).interludes.completed.includes('factory'));
  assert.equal((await save(touch)).fish, 4);
  console.log(
    'TRAIL mobile: native taps, undo, three-fish fixed-path help, reset and four remaining paths PASS',
  );
  await mobile.close();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await stop();
}
