import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
import { MIRROR_SOLUTION, WAREHOUSE_SOLUTION } from '../src/interlude-puzzles.ts';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3019';
const stop = await ensureTestServer(url);
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const page = await browser.newPage({ viewport: { width: 1536, height: 1024 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const before = { mirrors: 15, warehouse: 12 };
async function start(p, id) {
  await p.goto(url);
  await p.locator('#loading.loaded').waitFor({ state: 'attached' });
  await p.evaluate(
    async ({ id, before }) => {
      const { store, freshSave, validateSave } = await import('/src/state.ts');
      const s = freshSave();
      s.introSeen = true;
      s.fish = 12;
      s.chapter = id === 'warehouse' ? 2 : id === 'mirrors' ? 3 : 4;
      s.completed = Array.from({ length: before - 1 }, (_, i) => i + 1);
      store.data = validateSave(s);
      store.save();
    },
    { id, before: before[id] },
  );
  await p.reload();
  await p.locator('#loading').waitFor({ state: 'hidden' });
  await p.locator(id === 'mirrors' ? '#mirror-board' : '#warehouse-board').waitFor();
}
const save = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')));
async function shopAndBack(p) {
  await p.locator('#interlude-shop').click();
  await p.locator('#inventory-trial').click();
}
async function completeMirrors(p, touch = false) {
  for (let i = 0; i < 7; i++) {
    const b = p.locator(`[data-mirror="${i}"]`);
    if (
      (await b.getAttribute('aria-label')).includes(
        MIRROR_SOLUTION[i] === '/' ? 'rechtsonder' : 'rechtsboven',
      )
    ) {
      if (touch) await b.tap();
      else await b.click();
    }
  }
  if (touch) await p.locator('#mirror-test').tap();
  else await p.locator('#mirror-test').click();
}
const keys = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };

try {
  await start(page, 'mirrors');
  await page.locator('#mirror-test').click();
  assert.match(await page.locator('#interlude-feedback').textContent(), /Alarm|0 \/ 3/);
  await page.locator('[data-mirror="0"]').click();
  const turn = await page.locator('[data-mirror="0"]').getAttribute('aria-label');
  await shopAndBack(page);
  assert.equal(await page.locator('[data-mirror="0"]').getAttribute('aria-label'), turn);
  await page.locator('.modal-close').click();
  await page.keyboard.press('e');
  await page.locator('#mirror-board').waitFor();
  assert.equal(await page.locator('[data-mirror="0"]').getAttribute('aria-label'), turn);
  await page.screenshot({
    path: `${output}/interlude-mirrors-desktop.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await completeMirrors(page);
  assert.ok((await save(page)).interludes.completed.includes('mirrors'));
  assert.equal((await save(page)).fish, 13);
  console.log('EXTRA mirrors baseline: wrong route rejected, shop/close cache, E reopen, complete');

  await start(page, 'warehouse');
  const first = WAREHOUSE_SOLUTION.slice(0, 8);
  for (const key of first) await page.keyboard.press(keys[key]);
  const board = await page.locator('#warehouse-board').innerHTML();
  await shopAndBack(page);
  assert.equal(await page.locator('#warehouse-board').innerHTML(), board);
  await page.keyboard.press('z');
  assert.notEqual(await page.locator('#warehouse-board').innerHTML(), board);
  await page.keyboard.press(keys[first.at(-1)]);
  assert.equal(await page.locator('#warehouse-board').innerHTML(), board);
  await page.screenshot({
    path: `${output}/interlude-warehouse-desktop.png`,
    fullPage: true,
    animations: 'disabled',
  });
  for (const key of WAREHOUSE_SOLUTION.slice(8)) await page.keyboard.press(keys[key]);
  assert.ok((await save(page)).interludes.completed.includes('warehouse'));
  assert.equal((await save(page)).fish, 13);
  console.log(
    'EXTRA warehouse baseline: exact reference65step17push route; undo and shop preserve board',
  );

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  mobile.on('pageerror', (e) => errors.push(String(e)));
  await start(mobile, 'mirrors');
  await mobile.locator('[data-mirror="0"]').tap();
  await mobile.locator('#interlude-shop').tap();
  await mobile.locator('#buy-hint').tap();
  await mobile.locator('.modal-close').tap();
  assert.equal((await save(mobile)).fish, 10);
  assert.ok(await mobile.locator('.aid-note').count());
  await mobile.locator('#interlude-shop').tap();
  await mobile.locator('#buy-help').tap();
  await mobile.locator('#inventory-trial').tap();
  assert.equal((await save(mobile)).fish, 7);
  assert.equal(await mobile.locator('[data-mirror="0"]').isDisabled(), true);
  assert.equal(await mobile.locator('[data-mirror="1"]').isDisabled(), true);
  await mobile.screenshot({
    path: `${output}/interlude-mirrors-mobile.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await completeMirrors(mobile, true);
  assert.ok((await save(mobile)).interludes.completed.includes('mirrors'));
  assert.equal((await save(mobile)).fish, 8);

  await start(mobile, 'warehouse');
  await mobile.locator('[data-step="-1,0"]').tap();
  const mobileBoard = await mobile.locator('#warehouse-board').innerHTML();
  await mobile.locator('#warehouse-undo').tap();
  assert.notEqual(await mobile.locator('#warehouse-board').innerHTML(), mobileBoard);
  await mobile.locator('#interlude-shop').tap();
  await mobile.locator('#buy-help').tap();
  await mobile.locator('#inventory-trial').tap();
  assert.equal((await mobile.locator('.dead-corner').count()) > 0, true);
  assert.equal(await mobile.locator('#warehouse-pull').isVisible(), true);
  await mobile.locator('.interlude-direction-pad').scrollIntoViewIfNeeded();
  await mobile.screenshot({
    path: `${output}/interlude-warehouse-mobile.png`,
    fullPage: true,
    animations: 'disabled',
  });

  console.log('EXTRA mobile mirror and warehouse: touch, hint/help, undo and cache PASS');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await stop();
}
