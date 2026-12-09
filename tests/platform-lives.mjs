import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { ensureTestServer } from './test-server.mjs';
import { mkdir } from 'node:fs/promises';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3030';
const stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } }),
  errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
async function read() {
  return page.evaluate(async () => {
    const { game } = await import('/src/main.ts');
    const { store } = await import('/src/state.ts');
    const c = game.scene.getScene('campaign');
    return {
      id: c.id,
      r: { ...c.runner },
      health: store.data.health,
      fish: store.data.fish,
      assistance: store.data.assistance,
      records: { ...store.data.records },
      level: c.level,
    };
  });
}
async function until(fn) {
  const end = Date.now() + 10000;
  while (Date.now() < end) {
    if (await fn()) return;
    await page.waitForTimeout(30);
  }
  throw Error('state timeout');
}
async function open() {
  await page.reload();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
}
async function fail() {
  const prior = (await read()).r.falls;
  await page.evaluate(async () => {
    const { game } = await import('/src/main.ts');
    const c = game.scene.getScene('campaign');
    c.runner.y = c.level.height + 300;
    c.runner.grounded = -1;
  });
  await until(async () => (await read()).r.falls > prior);
}
try {
  for (const id of [5, 8, 9, 18, 19, 20, 23, 24]) {
    await page.goto(url);
    await page.locator('#loading').waitFor({ state: 'hidden' });
    await page.evaluate(async (id) => {
      const { store, freshSave, validateSave } = await import('/src/state.ts');
      const { campaignPlatformLevel, platformCheckpointIndex } = await import('/src/platform.ts');
      const s = freshSave();
      s.introSeen = true;
      s.completed = Array.from({ length: id - 1 }, (_, i) => i + 1);
      s.chapter = id <= 8 ? 1 : id <= 13 ? 2 : id <= 18 ? 3 : id <= 22 ? 4 : 5;
      s.interludes.completed = ['crane', 'warehouse', 'mirrors', 'factory'];
      s.fish = 9;
      s.assistance = [id];
      s.records[`checkpoint-${id}`] = platformCheckpointIndex(campaignPlatformLevel(id));
      s.records[`platform-lives-${id}`] = 3;
      s.records[`platform-rules-${id}`] = 2;
      store.data = validateSave(s);
      store.save();
    }, id);
    await open();
    let state = await read();
    const mid = state.r.checkpoint;
    assert.ok(mid > 0);
    assert.equal(state.level.platforms.filter((p) => p.checkpoint).length, 1);
    await fail();
    state = await read();
    assert.equal(state.health, 2);
    assert.equal(state.r.checkpoint, mid);
    await open();
    state = await read();
    assert.equal(state.health, 2, 'reload cannot refill lives');
    assert.equal(state.r.checkpoint, mid);
    await fail();
    state = await read();
    assert.equal(state.health, 1);
    assert.equal(state.r.checkpoint, mid);
    // Falling immediately during the respawn protection must still consume the third life.
    await fail();
    await page.getByRole('heading', { name: 'Drie levens verloren', exact: true }).waitFor();
    state = await read();
    assert.equal(state.r.checkpoint, 0);
    assert.equal(state.r.grounded, 0);
    assert.equal(state.health, 3);
    assert.equal(state.r.elapsed, 0);
    assert.ok(state.r.crumbleStarted.every((x) => x === -1));
    assert.equal(state.fish, 9);
    assert.ok(state.assistance.includes(id));
    await open();
    state = await read();
    assert.equal(state.r.checkpoint, 0, 'reload after defeat cannot restore erased checkpoint');
    assert.equal(state.health, 3);
    console.log('THREE LIVES', id, 'checkpoint/reload/third-loss/full-reset/help PASS');
  }
  // An actual time limit expiry takes one life, never two in the same frame.
  await page.evaluate(async () => {
    const { game } = await import('/src/main.ts');
    const c = game.scene.getScene('campaign');
    c.elapsed = c.level.timeLimit * 1.5 + 1;
  });
  await until(async () => (await read()).health === 2);
  await page.keyboard.press('i');
  assert.equal((await read()).health, 2);
  await page.locator('.modal-close').click();
  await mkdir('/tmp/sander-kat-qa', { recursive: true });
  await page.screenshot({ path: '/tmp/sander-kat-qa/strict-platform-lives.png', fullPage: true });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await stop();
}
