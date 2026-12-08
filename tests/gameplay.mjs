import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
import { verifyRegressions } from './browser-regressions.mjs';
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const url = process.env.SANDER_URL || 'http://localhost:3000';
const stopServer = await ensureTestServer(url);
const browser = await chromium
  .launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    headless: true,
    args: process.env.CI ? ['--no-sandbox'] : [],
  })
  .catch(async (error) => {
    await stopServer();
    throw error;
  });
const context = await browser.newContext({ viewport: { width: 1536, height: 1024 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
async function scene() {
  return page.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const s = game.scene.getScene('adventure');
    return {
      x: s.x,
      y: s.y,
      mode: s.mode,
      balancePosition: s.balancePosition,
      balanceVelocity: s.balanceVelocity,
      balanceProgress: s.balanceProgress,
      balanceTime: s.balanceTime,
      bossPhase: s.bossPhase,
      bossTimer: s.bossTimer,
      bossHits: s.bossHits,
    };
  });
}
async function readSave() {
  return page.evaluate(() => JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')));
}
async function hold(key, ms) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(70);
}
async function move(x, y) {
  for (let i = 0; i < 15; i++) {
    const p = await scene();
    const dx = x - p.x,
      dy = y - p.y;
    if (Math.hypot(dx, dy) < 20) return;
    if (Math.abs(dx) > 16)
      await hold(dx > 0 ? 'd' : 'a', Math.min(1700, (Math.abs(dx) / 195) * 1000));
    if (Math.abs(dy) > 16)
      await hold(dy > 0 ? 's' : 'w', Math.min(1700, (Math.abs(dy) / 195) * 1000));
  }
  console.log('MOVE', await scene());
}
async function interact() {
  await page.keyboard.press('e');
  await page.waitForTimeout(150);
}
try {
  await page.goto(process.env.SANDER_URL || 'http://localhost:3000');
  assert.equal(await page.title(), 'Sander Kat · De Grote Muizenjacht');
  await page.getByRole('button', { name: 'Begin de jacht', exact: true }).click();
  assert.equal(await page.locator('vite-error-overlay').count(), 0);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${output}/sander-kat-desktop.png`, fullPage: true });
  console.log('START', await scene());
  for (const [x, y, title] of [
    [405, 545, 'Pootafdrukken'],
    [1110, 695, 'Een verloren veer'],
    [1160, 345, 'Een stukje stof'],
  ]) {
    await move((await scene()).x, 500);
    await move(x, 500);
    await move(x, y);
    await interact();
    await page.getByRole('heading', { name: title, exact: true }).waitFor();
    await page.getByRole('button', { name: 'Verder op pad', exact: false }).click();
    console.log('CLUE', title, await scene());
  }
  assert.deepEqual((await readSave()).completed, [1]);
  await page.reload();
  await page.waitForTimeout(500);
  assert.deepEqual((await readSave()).clues, ['paw', 'feather', 'cloth']);
  console.log('SAVE RELOAD PASS');
  await move((await scene()).x, 500);
  await move(345, 500);
  await move(345, 405);
  await interact();
  await page.getByRole('button', { name: 'Op de waslijn', exact: true }).click();
  let steering = '';
  const start = Date.now();
  while ((await scene()).mode === 'balance' && Date.now() - start < 60000) {
    const s = await scene();
    const u = -s.balancePosition * 3 - s.balanceVelocity * 2;
    const next = u > 0.06 ? 'd' : u < -0.06 ? 'a' : '';
    if (next !== steering) {
      if (steering) await page.keyboard.up(steering);
      if (next) await page.keyboard.down(next);
      steering = next;
    }
    await page.waitForTimeout(90);
  }
  if (steering) await page.keyboard.up(steering);
  console.log('BALANCE', await scene(), (await readSave()).completed);
  await page.getByRole('heading', { name: 'Op vier stevige pootjes.', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Op naar de schoorstenen', exact: true }).click();
  await move(900, 340);
  await interact();
  await page.getByRole('button', { name: 'Geel', exact: true }).click();
  await page.getByRole('button', { name: 'Rood', exact: true }).click();
  await page.getByRole('button', { name: 'Groen', exact: true }).click();
  await page.getByRole('button', { name: 'Blauw', exact: true }).click();
  assert.ok((await page.locator('#puzzle-feedback').textContent()).includes('Bijna'));
  for (const name of ['Groen', 'Blauw', 'Geel', 'Rood'])
    await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('heading', { name: 'Een verborgen doorgang!', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Verder op pad', exact: false }).click();
  console.log('PUZZLE PASS');
  await move(1100, 530);
  await interact();
  await page.getByRole('button', { name: 'De jacht begint', exact: true }).click();
  const bossStart = Date.now();
  let jumped = false;
  while ((await scene()).mode === 'boss' && Date.now() - bossStart < 30000) {
    const s = await scene();
    if (s.bossPhase === 'dash' && !jumped) {
      await page.keyboard.press('Space');
      jumped = true;
    }
    if (s.bossPhase === 'stunned') {
      await page.keyboard.press('f');
    }
    if (s.bossPhase === 'recover') jumped = false;
    await page.waitForTimeout(60);
  }
  console.log('BOSS PASS: drie vangmomenten, eerste medaillon.');
  await page.getByRole('heading', { name: 'Rinus in de kraag gevat!', exact: true }).waitFor();
  assert.deepEqual((await readSave()).medallions, [1]);
  await page.screenshot({ path: `${output}/sander-kat-medaillon.png`, fullPage: true });
  await page.getByRole('button', { name: 'Mijn eerste medaillon!', exact: true }).click();
  await page.keyboard.press('m');
  await page.getByRole('heading', { name: 'Een wereld om te ontdekken', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Sluiten', exact: true }).click();
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log('DESKTOP GAMEPLAY PASS');
  await verifyRegressions(page);
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const mp = await mobile.newPage();
  mp.on('pageerror', (e) => errors.push(String(e)));
  await mp.goto(process.env.SANDER_URL || 'http://localhost:3000');
  await mp.getByRole('button', { name: 'Begin de jacht', exact: true }).click();
  await mp.waitForTimeout(300);
  const widths = await mp.evaluate(() => ({
    body: document.body.scrollWidth,
    viewport: innerWidth,
  }));
  assert.equal(widths.body, widths.viewport);
  const joy = await mp.locator('#joystick').boundingBox();
  assert.ok(joy);
  await mp.mouse.move(joy.x + joy.width / 2, joy.y + joy.height / 2);
  await mp.mouse.down();
  await mp.mouse.move(joy.x + joy.width - 8, joy.y + joy.height / 2);
  await mp.waitForTimeout(500);
  await mp.mouse.up();
  const pos = await mp.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    return game.scene.getScene('adventure').x;
  });
  assert.ok(pos > 755, 'joystick moves the cat');
  await mp.getByRole('button', { name: 'Springen', exact: true }).tap();
  await mp.getByRole('button', { name: 'Dagboek', exact: true }).tap();
  await mp.getByRole('button', { name: 'Open je inventaris', exact: true }).tap();
  await mp.getByRole('heading', { name: 'Wat zit er in je tas?', exact: true }).waitFor();
  await mp.getByRole('button', { name: 'Sluiten', exact: true }).tap();
  await mp.screenshot({ path: `${output}/sander-kat-mobile.png`, fullPage: true });
  console.log('MOBILE PASS', pos, widths);
  await mobile.close();
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log('ALL CHECKS PASS', errors);
} finally {
  await browser.close();
  await stopServer();
}
