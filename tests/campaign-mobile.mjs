import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { ensureTestServer } from './test-server.mjs';
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const url = process.env.SANDER_URL || 'http://127.0.0.1:3008',
  stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
});
const page = await context.newPage(),
  errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
async function read() {
  return page.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const s = game.scene.getScene('campaign');
    return { x: s.x, y: s.y, r: { ...s.runner } };
  });
}
try {
  await page.goto(url);
  await page.locator('#loading.loaded').waitFor({ state: 'attached' });
  await page.evaluate(async () => {
    const { store, freshSave, validateSave } = await import('/src/state.ts');
    const s = freshSave();
    s.introSeen = true;
    s.completed = [1, 2, 3, 4];
    s.chapter = 1;
    s.fish = 3;
    store.data = validateSave(s);
    store.save();
  });
  await page.reload();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).tap();
  await page.locator('#loading').waitFor({ state: 'hidden' });
  const start = await read(),
    joy = await page.locator('#joystick').boundingBox();
  assert.ok(joy);
  const cdp = await context.newCDPSession(page),
    x = joy.x + joy.width / 2,
    y = joy.y + joy.height / 2;
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: x + 24, y, id: 1 }],
  });
  await page.waitForTimeout(180);
  await page.getByRole('button', { name: 'Springen', exact: true }).tap();
  await page.waitForTimeout(110);
  const jumping = await read();
  assert.ok(jumping.r.jumps === 1);
  assert.ok(jumping.r.y < start.y - 20);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.screenshot({
    path: `${output}/campaign-mobile-platform.png`,
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Dagboek', exact: true }).tap();
  await page.getByRole('button', { name: 'Open je inventaris', exact: true }).tap();
  await page.locator('#buy-help').tap();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')),
  );
  assert.equal(saved.fish, 0);
  assert.ok(saved.assistance.includes(5));
  await page.getByRole('button', { name: 'Sluiten', exact: true }).tap();
  await page.waitForFunction(() =>
    document.querySelector('#challenge-hud')?.textContent.includes('hulp actief'),
  );
  assert.match(await page.locator('#challenge-hud').textContent(), /hulp actief/);
  await page.reload();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).tap();
  await page.waitForFunction(() =>
    document.querySelector('#challenge-hud')?.textContent.includes('hulp actief'),
  );
  assert.match(await page.locator('#challenge-hud').textContent(), /hulp actief/);
  assert.deepEqual(errors, []);
  console.log('MOBILE campaign native joystick, jump, purchase and reload passed');
} finally {
  await browser.close();
  await stop();
}
