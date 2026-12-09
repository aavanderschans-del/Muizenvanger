import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { ensureTestServer } from './test-server.mjs';
import { PUZZLES, freshMaze, moveMaze } from '../src/puzzles.ts';
const output = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(output, { recursive: true });
const url = process.env.SANDER_URL || 'http://127.0.0.1:3006';
const stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const page = await browser.newPage({ viewport: { width: 1536, height: 1024 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
async function seed(id, finished = false) {
  await page.goto(url);
  await page.locator('#loading.loaded').waitFor({ state: 'attached' });
  await page.evaluate(
    async ({ id, finished }) => {
      const { store, freshSave, validateSave } = await import('/src/state.ts');
      const s = freshSave();
      s.introSeen = true;
      s.interludes.completed = ['crane', 'warehouse', 'mirrors', 'factory'];
      s.completed = Array.from({ length: finished ? 24 : id - 1 }, (_, i) => i + 1);
      s.chapter = id <= 8 ? 1 : id <= 13 ? 2 : id <= 18 ? 3 : id <= 22 ? 4 : 5;
      s.fish = 12;
      store.data = validateSave(s);
      store.save();
    },
    { id, finished },
  );
  await page.reload();
}
const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')));
function mazeRoute() {
  const queue = [{ s: freshMaze(), route: [] }],
    seen = new Set();
  for (let i = 0; i < queue.length; i++) {
    const { s, route } = queue[i],
      key = [s.x, s.y, s.lever, s.moves % 8].join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    for (const [x, y] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]) {
      const next = { ...s },
        r = moveMaze(next, x, y);
      if (r === 'win') return [...route, [x, y]];
      if (r === 'move') queue.push({ s: next, route: [...route, [x, y]] });
    }
  }
  throw Error('No safe maze path');
}
try {
  await seed(7);
  for (const [x, y] of mazeRoute()) await page.locator(`[data-maze="${x},${y}"]`).click();
  assert.ok((await save()).completed.includes(7));
  console.log('PUZZLE 7 safe maze complete');
  for (const id of [11, 15, 17, 21]) {
    await seed(id);
    const p = PUZZLES[id];
    const wrong = p.choices.find((c) => c !== p.answer[0]);
    for (let i = 0; i < p.answer.length; i++)
      await page.getByRole('button', { name: wrong, exact: true }).click();
    assert.match(await page.locator('#trial-feedback').textContent(), /klopt nog niet/);
    assert.equal((await save()).completed.includes(id), false);
    if (id === 11) {
      await page.getByRole('button', { name: 'Hints & hulp', exact: true }).click();
      await page.locator('#buy-help').click();
      assert.equal((await save()).fish, 9);
      assert.ok((await save()).assistance.includes(11));
      await page.getByRole('button', { name: 'Terug naar de puzzel', exact: true }).click();
      await page.getByRole('button', { name: wrong, exact: true }).click();
      assert.match(await page.locator('#trial-feedback').textContent(), /past niet/);
    }
    for (const answer of p.answer)
      await page.getByRole('button', { name: answer, exact: true }).click();
    assert.ok((await save()).completed.includes(id));
    console.log('PUZZLE', id, 'wrong rejected and complete');
  }
  await seed(24, true);
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  await page.getByRole('button', { name: 'Kaart', exact: true }).click();
  await page.getByRole('button', { name: 'Naar de medaillonpuzzel', exact: true }).click();
  assert.equal(await page.locator('.gift-hint').count(), 0);
  const p = PUZZLES[25];
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Klok', exact: true }).click();
  assert.equal((await save()).finalSolved, false);
  assert.equal(await page.locator('.gift-hint').count(), 0);
  for (const answer of p.answer)
    await page.getByRole('button', { name: answer, exact: true }).click();
  assert.equal((await save()).finalSolved, true);
  assert.equal(await page.locator('.gift-hint').textContent(), 'Een uitstekend avondmaal.');
  assert.match(await page.locator('.final-score').textContent(), /1200/);
  await page.screenshot({ path: `${output}/campaign-finale.png`, fullPage: true });
  await page.reload();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  await page.getByRole('button', { name: 'Kaart', exact: true }).click();
  await page.getByRole('button', { name: 'Naar de medaillonpuzzel', exact: true }).click();
  assert.equal(await page.locator('.gift-hint').textContent(), 'Een uitstekend avondmaal.');
  assert.deepEqual(errors, []);
  console.log('FINALE solved, score and save restored');
} finally {
  await browser.close();
  await stop();
}
