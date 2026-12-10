import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { ensureTestServer } from './test-server.mjs';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3059',
  stop = await ensureTestServer(url),
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    headless: true,
    args: process.env.CI ? ['--no-sandbox'] : [],
  });
const errors = [];
async function saved(p) {
  return p.evaluate(() => JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')));
}
async function until(p, fn) {
  for (let i = 0; i < 100; i++) {
    if (await fn()) return;
    await p.waitForTimeout(50);
  }
  throw Error('Timed out waiting for selected game');
}
async function code(p) {
  await p.keyboard.type('Snellekat');
  await p.locator('#maker-level').waitFor();
}
async function choose(p, id) {
  await code(p);
  await p.locator('#maker-level').selectOption(String(id));
  await p.locator('#maker-start').click();
}
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 },
        isMobile: mobile,
        hasTouch: mobile,
      }),
      p = await context.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.goto(url);
    await p.locator('#loading').waitFor({ state: 'hidden' });
    await p.evaluate(async () => {
      const { store } = await import('/src/state.ts');
      store.change((s) => {
        s.fish = 7;
        s.hints = [2];
        s.assistance = [2];
      });
    });
    await p.keyboard.type('Snelleka');
    assert.equal(await p.locator('#maker-level').count(), 0);
    await p.keyboard.type('t');
    await p.locator('#maker-level').waitFor();
    assert.equal(await p.locator('#maker-level option').count(), 28);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await p.screenshot({
      path: `/tmp/secret-picker-${mobile ? 'mobile' : 'desktop'}.png`,
      fullPage: true,
    });
    await p.locator('#maker-level').selectOption('24');
    await p.locator('#maker-start').click();
    await p.getByRole('button', { name: 'Ik ga ervoor', exact: true }).waitFor();
    assert.ok((await saved(p)).completed.includes(23));
    assert.equal((await saved(p)).fish, 7);
    await choose(p, 2);
    await until(p, () =>
      p.evaluate(async () => {
        const { game } = await import('/src/main.ts');
        return (
          game.scene.isActive('adventure') && game.scene.getScene('adventure').mode === 'balance'
        );
      }),
    );
    assert.ok((await saved(p)).completed.includes(23));
    assert.deepEqual((await saved(p)).hints, [2]);
    assert.deepEqual((await saved(p)).assistance, [2]);
    if (!mobile) {
      await choose(p, 3);
      await p.locator('[data-chimney]').first().waitFor();
      await choose(p, 4);
      await until(p, () =>
        p.evaluate(async () => {
          const { game } = await import('/src/main.ts');
          return game.scene.getScene('adventure').mode === 'boss';
        }),
      );
    }
    await choose(p, 'factory');
    await p.locator('#trail-board').waitFor();
    assert.equal((await saved(p)).fish, 7);
    await p.locator('.modal-close').click();
    await p.keyboard.press('Control+Shift+D');
    await p.locator('#admin-hint').waitFor();
    await p.locator('#admin-hint').focus();
    await p.keyboard.type('Snellekat');
    assert.equal(await p.locator('#maker-level').count(), 0);
    assert.equal(await p.locator('#admin-form').count(), 1);
    await context.close();
    console.log(
      `${mobile ? 'MOBILE' : 'DESKTOP'}: code, 28 choices, direct rooftop/platform/extra routes, preserved save and ignored text fields PASS`,
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await stop();
}
