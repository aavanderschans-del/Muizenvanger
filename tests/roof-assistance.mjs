import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { ensureTestServer } from './test-server.mjs';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3012',
  stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const page = await browser.newPage({ viewport: { width: 1100, height: 800 } }),
  errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')));
try {
  await page.goto(url);
  await page.getByRole('button', { name: 'Begin de jacht', exact: true }).click();
  await page.evaluate(async () => {
    const { store, validateSave } = await import('/src/state.ts');
    store.data = validateSave({
      ...store.data,
      chapter: 0,
      completed: [1, 2, 3, 4],
      fish: 10,
      assistance: [],
      checkpoint: { x: 345, y: 405 },
    });
    store.save();
  });
  await page.reload();
  await page.locator('#loading.loaded').waitFor({ state: 'attached' });
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Op de waslijn', exact: true }).click();
  await page.keyboard.press('i');
  await page.getByRole('heading', { name: '2. De wiebelende waslijnen', exact: true }).waitFor();
  await page.locator('#buy-help').click();
  assert.deepEqual((await save()).assistance, [2]);
  assert.equal((await save()).fish, 7);
  await page.getByRole('button', { name: 'Sluiten', exact: true }).click();
  await page.keyboard.press('e');
  await page.waitForFunction(
    () => !document.querySelector('.game-frame').classList.contains('is-balancing'),
  );
  await page.keyboard.press('i');
  await page
    .getByRole('heading', { name: '4. Een kat landt altijd op zijn pootjes', exact: true })
    .waitFor();
  await page.getByRole('button', { name: 'Sluiten', exact: true }).click();
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Op de waslijn', exact: true }).click();
  await page.keyboard.press('m');
  await page.locator('[data-travel="5"]').click();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  assert.equal(
    await page.locator('[data-action="interact"]').getAttribute('aria-label'),
    'Onderzoeken',
  );
  await page.evaluate(async () => {
    const { store, emit } = await import('/src/state.ts');
    store.change((s) => (s.checkpoint = { x: 900, y: 340 }));
    emit('travel', { id: 3 });
  });
  await page.keyboard.press('e');
  await page
    .getByRole('dialog')
    .getByRole('heading', { name: 'Het geheim van de schoorstenen', exact: true })
    .waitFor();
  await page.keyboard.press('i');
  await page
    .getByRole('heading', { name: '3. Het geheim van de schoorstenen', exact: true })
    .waitFor();
  await page.locator('#buy-help').click();
  assert.deepEqual((await save()).assistance, [2, 3]);
  assert.equal((await save()).fish, 4);
  await page.getByRole('button', { name: 'Terug naar de puzzel', exact: true }).click();
  await page.getByRole('button', { name: 'Blauw', exact: true }).click();
  assert.match(await page.locator('#puzzle-feedback').textContent(), /eerste schoorsteen is groen/);
  for (const name of ['Groen', 'Blauw', 'Geel', 'Rood'])
    await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Verder op pad', exact: false }).click();
  assert.equal((await save()).fish, 4);
  await page.reload();
  await page.locator('#loading.loaded').waitFor({ state: 'attached' });
  assert.deepEqual((await save()).assistance, [2, 3]);
  assert.deepEqual(errors, []);
  console.log(
    'ROOF REPLAY HELP: correct trial2/3, cost, persistence, no duplicate reward and touch label passed',
  );
} finally {
  await browser.close();
  await stop();
}
