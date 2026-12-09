import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
import { solveMaze } from '../src/puzzles.ts';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3031',
  stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const errors = [];
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1536, height: 1024 },
        hasTouch: mobile,
        isMobile: mobile,
      }),
      page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(url);
    await page.locator('#loading').waitFor({ state: 'hidden' });
    await page.evaluate(async () => {
      const { store, freshSave, validateSave } = await import('/src/state.ts');
      const s = freshSave();
      s.introSeen = true;
      s.chapter = 1;
      s.completed = [1, 2, 3, 4, 5, 6];
      s.fish = 8;
      store.data = validateSave(s);
      store.save();
    });
    await page.reload();
    await page.locator('#maze-board').waitFor();
    await page.locator('[data-maze="1,0"]').click();
    await page.locator('#maze-shop').click();
    if (mobile) {
      await page.locator('#buy-help').tap();
      assert.match(await page.locator('.modal').textContent(), /Twee aangrenzende poorten/);
    }
    await page.locator('#inventory-trial').click();
    assert.match(await page.locator('#maze-state').textContent(), /Beurt 1/);
    await page.locator('.modal-close').click();
    await page.locator('#interact-prompt').click();
    assert.match(await page.locator('#maze-state').textContent(), /Beurt 1/);
    await page.locator('#maze-reset').click();
    await page.locator('[data-maze="0,0"]').click();
    assert.match(await page.locator('#maze-state').textContent(), /Beurt 1/);
    await page.locator('#maze-reset').click();
    await mkdir('/tmp/sander-kat-qa', { recursive: true });
    await page.screenshot({
      path: `/tmp/sander-kat-qa/strict-maze-${mobile ? 'mobile' : 'desktop'}.png`,
      fullPage: true,
    });
    const route = solveMaze(mobile);
    assert.ok(route);
    const keys = {
      '0,-1': 'ArrowUp',
      '1,0': 'ArrowRight',
      '0,1': 'ArrowDown',
      '-1,0': 'ArrowLeft',
      '0,0': 'Space',
    };
    for (const [x, y] of route) {
      if (mobile) await page.locator(`[data-maze="${x},${y}"]`).tap();
      else await page.keyboard.press(keys[[x, y].join(',')]);
    }
    await page.getByRole('heading', { name: 'Een route door het woud', exact: true }).waitFor();
    const save = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')),
    );
    assert.ok(save.completed.includes(7));
    assert.equal(save.fish, mobile ? 6 : 9);
    console.log(
      'MAZE',
      mobile ? 'mobile/help' : 'desktop/baseline',
      route.length,
      'steps complete, cache/wait/one-time reward PASS',
    );
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await stop();
}
