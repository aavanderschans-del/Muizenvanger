import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { ensureTestServer } from './test-server.mjs';
import { mkdir } from 'node:fs/promises';
import { PUZZLES } from '../src/puzzles.ts';
import {
  platformWalkerPosition,
  platformPosition,
  platformRuntime,
  PLATFORM_PHYSICS,
} from '../src/platform.ts';
const url = process.env.SANDER_URL || 'http://127.0.0.1:3000';
const stop = await ensureTestServer(url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: process.env.CI ? ['--no-sandbox'] : [],
});
const page = await browser.newPage({ viewport: { width: 1536, height: 1024 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const out = process.env.SANDER_SCREENSHOTS || '/tmp/sander-kat-qa';
await mkdir(out, { recursive: true });
async function read() {
  return page.evaluate(async () => {
    const { game } = await import(
      [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
    );
    const s = game.scene.getScene('campaign');
    return {
      id: s.id,
      active: s.scene.isActive(),
      r: s.runner && { ...s.runner },
      level: s.level,
      mouse: s.targets[0] && { x: s.targets[0].x, y: s.targets[0].y },
      completed: s.completed,
      clock: s.clock,
      retry: [...document.querySelectorAll('button')].some(
        (button) =>
          button.offsetParent !== null && button.textContent.trim() === 'Opnieuw proberen',
      ),
    };
  });
}
async function seed(id) {
  await page.goto(url);
  await page.locator('#loading.loaded').waitFor({ state: 'attached' });
  await page.evaluate(async (id) => {
    const { store, freshSave, validateSave } = await import('/src/state.ts');
    const s = freshSave();
    s.introSeen = true;
    s.completed = Array.from({ length: id - 1 }, (_, i) => i + 1);
    // These routes exercise the main action games; the extra trials have their own route tests.
    s.interludes.completed = ['crane', 'warehouse', 'mirrors', 'factory'];
    s.chapter = id <= 8 ? 1 : id <= 13 ? 2 : id <= 18 ? 3 : id <= 22 ? 4 : 5;
    s.fish = 12;
    store.data = validateSave(s);
    store.save();
  }, id);
  await page.reload();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
}
let keys = new Set();
async function setKeys(wanted) {
  const next = new Set(wanted);
  for (const k of keys) if (!next.has(k)) await page.keyboard.up(k);
  for (const k of next) if (!keys.has(k)) await page.keyboard.down(k);
  keys = next;
}
try {
  const ids = process.env.SANDER_TRIALS
    ? process.env.SANDER_TRIALS.split(',').map(Number)
    : [5, 8, 9, 18, 19, 20, 23, 24];
  for (const id of ids) {
    await setKeys([]);
    await seed(id);
    let next = 1,
      falls = 0,
      pauseUntil = 0,
      steps = 0,
      landingTarget = -1,
      landingOffset = 0,
      takeoffY = 0;
    const visited = new Set([0]);
    const deadline = Date.now() + 240000;
    while (Date.now() < deadline) {
      const s = await read();
      if (s.completed) break;
      if (s.retry) {
        // Opening a modal clears the game's held keys, so re-press after resuming.
        await setKeys([]);
        await page.getByRole('button', { name: 'Opnieuw proberen', exact: true }).click();
      }
      const r = s.r,
        l = s.level;
      if (r.grounded >= 0) visited.add(r.grounded);
      if (r.falls > falls) {
        next = r.checkpoint + 1;
        falls = r.falls;
        pauseUntil = Date.now() + 300;
      }
      if (Date.now() < pauseUntil) {
        await setKeys([]);
        await page.waitForTimeout(70);
        continue;
      }
      // A missed high landing can leave us on an older layer below the saved flag.
      // Climb from the layer actually underfoot instead of aiming through the ceiling.
      if (r.grounded >= 0) next = r.grounded + 1;
      next = Math.min(l.platforms.length - 1, Math.max(next, 1));
      const p = l.platforms[next],
        at = platformRuntime(p, next, r);
      if (landingTarget !== next) {
        landingTarget = next;
        const walker = l.walkers?.find((w) => w.platform === next);
        if (walker) {
          const future = platformPosition(p, r.elapsed + 0.9),
            mouse = platformWalkerPosition(walker, l, r.elapsed + 0.9, false);
          landingOffset = (mouse.x >= future.x ? -1 : 1) * (p.width / 2 - 25);
        } else landingOffset = 0;
      }
      at.x += landingOffset;
      const dx = at.x - r.x,
        dir = Math.sign(dx);
      let jump = false;
      if (r.grounded >= 0) {
        const g = l.platforms[r.grounded],
          current = platformRuntime(g, r.grounded, r),
          edge = current.x + dir * (g.width / 2 - 28);
        if (
          l.walkers?.some((w) => w.platform === r.grounded) ||
          Math.abs(r.x - edge) < 12 ||
          Math.sign(edge - r.x) !== dir
        )
          jump = true;
      } else if (l.doubleJump && r.jumps === 1) {
        if (l.platforms.some((platform) => platform.crumbleAfter)) {
          const rise = takeoffY - at.y,
            flight =
              (-r.vy +
                Math.sqrt(Math.max(0, r.vy ** 2 + 2 * PLATFORM_PHYSICS.gravity * (at.y - r.y)))) /
              PLATFORM_PHYSICS.gravity,
            distanceToDeck = Math.max(0, Math.abs(dx) - p.width / 2 - 14);
          // Keep the low final chase jumps short; save a second jump for a real gap.
          jump =
            rise > 150
              ? r.vy > -50
              : r.vy > -520 &&
                distanceToDeck > 10 &&
                distanceToDeck / PLATFORM_PHYSICS.sprint > flight - 0.04;
        } else jump = r.vy > -50 && (Math.abs(dx) > 65 || r.y > at.y - 15);
      }
      if (jump && r.grounded >= 0) takeoffY = r.y;
      let x = Math.abs(dx) < 18 ? 0 : dir;
      if (s.mouse && Math.abs(r.x - l.goal.x) < 70 && Math.abs(r.y - l.goal.y) < 80) {
        x = Math.abs(s.mouse.x - r.x) < 35 ? 0 : Math.sign(s.mouse.x - r.x);
        jump = false;
        await page.keyboard.press('f');
      }
      if (r.falls > 0 && r.invulnerable > 0.9) {
        jump = false;
        x = 0;
      }
      await setKeys(['Shift', ...(x ? [x > 0 ? 'd' : 'a'] : [])]);
      if (jump) await page.keyboard.press('Space');
      await page.waitForTimeout(16);
      if (++steps % 400 === 0)
        console.log(
          'PROGRESS',
          id,
          JSON.stringify({ next, falls, x: r.x, y: r.y, cp: r.checkpoint }),
        );
    }
    await setKeys([]);
    const s = await read();
    if (s.r.grounded >= 0) visited.add(s.r.grounded);
    console.log(
      'PLATFORM',
      id,
      JSON.stringify({
        completed: s.completed,
        falls: s.r.falls,
        seconds: s.r.elapsed,
        checkpoint: s.r.checkpoint,
        observedLandings: [...visited],
      }),
    );
    await page.screenshot({ path: `${out}/campaign-${id}.png`, fullPage: true });
    assert.equal(s.completed, true, `trial ${id} did not finish via keyboard`);
    if ([18, 23].includes(id))
      assert.equal(
        s.r.grounded,
        s.level.platforms.length - 1,
        'the climb must finish with an actual landing on its last layer',
      );
    if (id === 5) {
      await page.getByRole('button', { name: 'Verder op muizenjacht', exact: true }).click();
      await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
      await page.waitForFunction(() =>
        document.querySelector('#challenge-hud')?.textContent.includes('De hond'),
      );
      const saved = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')),
      );
      assert.equal(saved.skills.doubleJump, true);
      console.log('TRANSITION 5 -> 6, skill and live HUD passed');
    }
    if (id === 24) {
      await page.getByRole('button', { name: 'Leg de medaillons neer', exact: true }).click();
      for (const answer of PUZZLES[25].answer)
        await page.getByRole('button', { name: answer, exact: true }).click();
      const saved = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')),
      );
      assert.equal(saved.medallions.length, 6);
      assert.equal(saved.finalSolved, true);
      assert.match(
        await page.locator('.final-score').textContent(),
        new RegExp(String(saved.fish * 100)),
      );
      await page.screenshot({ path: `${out}/campaign-actual-finish.png`, fullPage: true });
      console.log('TRANSITION actual final capture -> medallion puzzle -> gift passed');
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await stop();
}
