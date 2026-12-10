import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';

const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
let server;
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const errors = [],
    externalRequests = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) externalRequests.push(request.url());
  });
  const file = new URL('../dist/Sander-Kat.html', import.meta.url);
  let url = file.href;
  if (process.env.SANDER_STANDALONE_FILE !== '1') {
    const html = await readFile(file);
    server = createServer((request, response) => {
      if (request.url !== '/') {
        response.writeHead(404);
        response.end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(html);
    });
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(3003, '127.0.0.1', resolve);
    });
    url = 'http://127.0.0.1:3003/';
  }
  await page.goto(url);
  await page.getByRole('button', { name: 'Begin de jacht', exact: true }).click();
  await page.evaluate(() => document.fonts.ready);
  await page.keyboard.down('a');
  await page.waitForFunction(() =>
    document.querySelector('#interact-prompt')?.textContent.includes('Groen blad'),
  );
  await page.keyboard.up('a');
  await page.keyboard.press('e');
  await page.getByRole('heading', { name: 'Groen blad', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Verder op pad', exact: false }).click();
  await page.reload();
  await page.locator('#loading.loaded').waitFor({ state: 'attached' });
  await page.getByRole('button', { name: 'Dagboek', exact: true }).click();
  await page
    .getByText('Groen blad: groen staat helemaal vooraan of helemaal achteraan.', { exact: true })
    .waitFor();
  await page.getByRole('button', { name: 'Sluiten', exact: true }).click();
  await page.screenshot({
    path: `${output}/sander-kat-standalone.png`,
    fullPage: true,
    animations: 'disabled',
  });
  // Start the first new region from a saved checkpoint inside the same single file.
  await page.evaluate(() => {
    const key = 'sander-kat.avontuur.v1';
    const saved = JSON.parse(localStorage.getItem(key));
    saved.completed = [1, 2, 3, 4];
    saved.medallions = [1];
    saved.chapter = 1;
    saved.introSeen = true;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  assert.match(await page.locator('#challenge-hud').textContent(), /Het grote bosparcours/);
  await page.keyboard.down('d');
  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
  await page.keyboard.up('d');
  await page.screenshot({ path: `${output}/sander-kat-standalone-campaign.png`, fullPage: true });
  await page.evaluate(() => {
    const key = 'sander-kat.avontuur.v1';
    const saved = JSON.parse(localStorage.getItem(key));
    saved.completed = [1, 2, 3, 4, 5, 6];
    saved.chapter = 1;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await page.locator('#maze-board').waitFor();
  await page.getByRole('button', { name: 'Sluiten', exact: true }).click();
  await page.locator('#interact-prompt').click();
  await page.locator('#maze-board').waitFor();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('#maze-feedback').textContent(), /Stap 1/);
  await page.evaluate(() => {
    const key = 'sander-kat.avontuur.v1';
    const saved = JSON.parse(localStorage.getItem(key));
    saved.completed = Array.from({ length: 8 }, (_, i) => i + 1);
    saved.chapter = 2;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  assert.match(await page.locator('#challenge-hud').textContent(), /Van boot naar boot/);
  await page.screenshot({
    path: `${output}/sander-kat-standalone-harbor.png`,
    fullPage: true,
    animations: 'disabled',
  });
  // Missing extras are inserted at their actual saved main-route checkpoint.
  for (const [completed, chapter, board] of [
    [9, 2, 'crane'],
    [11, 2, 'warehouse'],
    [14, 3, 'mirror'],
    [21, 4, 'trail'],
  ]) {
    await page.evaluate(
      ({ completed, chapter }) => {
        const key = 'sander-kat.avontuur.v1';
        const saved = JSON.parse(localStorage.getItem(key));
        saved.completed = Array.from({ length: completed }, (_, i) => i + 1);
        saved.chapter = chapter;
        localStorage.setItem(key, JSON.stringify(saved));
      },
      { completed, chapter },
    );
    await page.reload();
    if (board === 'crane') {
      await page.getByRole('button', { name: 'Aan de kraan', exact: true }).click();
      assert.match(await page.locator('#challenge-hud').textContent(), /Vracht 0 \/ 4/);
    } else {
      await page.locator(`#${board}-board`).waitFor();
      await page.getByRole('button', { name: 'Sluiten', exact: true }).click();
      await page.keyboard.press('e');
      await page.locator(`#${board}-board`).waitFor();
      assert.match(
        await page
          .locator('.interlude-illustration .sprite')
          .evaluate((el) => getComputedStyle(el).backgroundImage),
        /^url\("?data:image\/png/,
      );
    }
  }
  await page.screenshot({ path: `${output}/sander-kat-standalone-extras.png`, fullPage: true });
  await page.keyboard.press('Control+Shift+D');
  assert.equal(await page.locator('#admin-challenge option').count(), 28);
  await page.locator('#admin-challenge').selectOption('warehouse');
  await page.locator('#admin-start').click();
  await page.locator('#warehouse-board').waitFor();
  await page.keyboard.press('Control+Shift+D');
  await page.locator('#admin-challenge').selectOption('23');
  await page.locator('#admin-start').click();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  assert.match(await page.locator('#challenge-hud').textContent(), /Klokkentoren/);
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  mobile.on('pageerror', (error) => errors.push(String(error)));
  await mobile.goto(url);
  await mobile.getByRole('button', { name: 'Begin de jacht', exact: true }).tap();
  await mobile.locator('#loading').waitFor({ state: 'hidden' });
  await mobile.evaluate(() => {
    const key = 'sander-kat.avontuur.v1';
    const saved = JSON.parse(localStorage.getItem(key));
    saved.introSeen = true;
    saved.chapter = 5;
    saved.completed = Array.from({ length: 22 }, (_, i) => i + 1);
    saved.interludes.completed = ['crane', 'warehouse', 'mirrors', 'factory'];
    saved.records = { 'checkpoint-23': 9, 'platform-rules-23': 2, 'platform-lives-23': 2 };
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await mobile.reload();
  await mobile.getByRole('button', { name: 'Ik ga ervoor', exact: true }).tap();
  await mobile.locator('#loading').waitFor({ state: 'hidden' });
  assert.match(
    await mobile.locator('#challenge-hud').textContent(),
    /Checkpoint 1\/1.*2\/3 levens/,
  );
  const hud = await mobile.locator('#challenge-hud').boundingBox();
  assert.ok(hud.height < 50, 'Mobile status must leave the next climbing layer visible');
  await mobile.screenshot({ path: `${output}/strict-standalone-mobile.png`, fullPage: true });
  await mobile.close();
  assert.deepEqual(errors, [], errors.join('\n'));
  assert.deepEqual(
    externalRequests.filter((request) => request !== url),
    [],
    'De zelfstandige game mag geen externe assets of diensten opvragen.',
  );
  console.log(
    `Zelfstandig HTML-bestand getest via ${server ? 'interne HTTP-testserver (file:// niet getest)' : 'file://'}: eerste spoor/save, bos, doolhofbesturing, haven en alle vier extra proeven starten; puzzels heropenen met E. Geen externe assets of diensten. Bestand: ${fileURLToPath(file)}`,
  );
} finally {
  await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
}
