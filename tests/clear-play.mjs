import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3036',
  stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const errors = [];
async function seed(page, id) {
  await page.goto(url);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.evaluate(async (id) => {
    const { store, freshSave, validateSave } = await import('/src/state.ts');
    const s = freshSave();
    s.introSeen = true;
    s.fish = 12;
    s.completed = Array.from({ length: id - 1 }, (_, i) => i + 1);
    s.chapter = id <= 4 ? 0 : id <= 8 ? 1 : id <= 13 ? 2 : id <= 18 ? 3 : id <= 22 ? 4 : 5;
    s.interludes.completed = [];
    store.data = validateSave(s);
    store.save();
  }, id);
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'hidden' });
}
try {
  await mkdir('/tmp/sander-kat-qa', { recursive: true });
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1536, height: 1024 },
        hasTouch: mobile,
        isMobile: mobile,
      }),
      page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    for (const id of [8, 18, 20, 23, 24]) {
      await seed(page, id);
      const brief = await page.locator('.dialog-text').textContent();
      assert.ok(brief.length <= 240);
      assert.equal(await page.locator('.full-guide[open]').count(), 0);
      assert.equal(
        await page.locator('.dialog-art').count(),
        0,
        'An instruction popup should not push the start button below a decorative image',
      );
      await page.locator('.full-guide summary').click();
      assert.ok((await page.locator('.full-guide').textContent()).length > brief.length);
      await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
      assert.equal(
        await page.evaluate(async () => {
          const { game } = await import('/src/main.ts');
          return game.scene
            .getScene('campaign')
            .children.list.filter((child) => child.type === 'Text').length;
        }),
        0,
        'No labels over the logs',
      );
      if (id === 18) {
        await page.screenshot({
          path: `/tmp/sander-kat-qa/clean-platform-${mobile ? 'mobile' : 'desktop'}.png`,
          fullPage: true,
        });
        await page.getByRole('button', { name: 'Instellingen', exact: true }).click();
        await page.locator('#settings-guide').click();
        assert.match(await page.locator('#modal-title').textContent(), /Speluitleg/);
        await page.locator('#guide-return').click();
        assert.equal(await page.locator('#modal-root .modal').count(), 0);
      }
    }
    await seed(page, 12);
    await page.locator('#warehouse-board').waitFor();
    assert.equal(await page.locator('.full-guide[open]').count(), 0);
    assert.equal(await page.locator('#warehouse-board .warehouse-crate').count(), 7);
    assert.equal(await page.locator('#warehouse-board .warehouse-goal').count(), 7);
    const cells = await page
      .locator('#warehouse-board > span')
      .evaluateAll((nodes) => nodes.map((el) => el.className));
    assert.deepEqual(
      cells.flatMap((c, i) => (c.includes('warehouse-crate') ? [i] : [])),
      [19, 28, 36, 49, 51, 52, 53],
    );
    assert.deepEqual(
      cells.flatMap((c, i) => (c.includes('warehouse-goal') ? [i] : [])),
      [17, 29, 33, 44, 54, 57, 60],
    );
    assert.equal(
      cells.findIndex((c) => c.includes('warehouse-player')),
      18,
    );
    assert.equal(
      await page.locator('#warehouse-board .sprite').count(),
      8,
      'Own painted cat and crate art',
    );
    await page.screenshot({
      path: `/tmp/sander-kat-qa/reference-sokoban-${mobile ? 'mobile' : 'desktop'}.png`,
      fullPage: true,
    });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    await page.locator('.modal-close').click();
    await page.locator('[data-guide]').click();
    assert.match(await page.locator('.modal').textContent(), /zeven|7/);
    await page.locator('#guide-return').click();
    await page.locator('#warehouse-board').waitFor();
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    'CLEAR PLAY: brief intros, optional complete rules, guide return, no log text, exact reference crates/goals/player, own art and mobile layout PASS',
  );
} finally {
  await browser.close();
  await stop();
}
