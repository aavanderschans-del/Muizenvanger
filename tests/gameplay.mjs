import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { ensureTestServer } from './test-server.mjs';
import { verifyRegressions } from './browser-regressions.mjs';
import { balanceWeather, isLooseRope, BALANCE } from '../src/balance.ts';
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
      balance: { ...s.balance },
      bossPhase: s.bossPhase,
      bossTimer: s.bossTimer,
      bossHits: s.bossHits,
      boss: s.boss?.active ? { x: s.boss.x, y: s.boss.y } : null,
      bossAim: { ...s.bossAim },
      bossFrom: { ...s.bossFrom },
      bossAttackCount: s.bossAttackCount,
      bossSecondRun: s.bossSecondRun,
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
  assert.fail(`Sander bereikte ${x}, ${y} niet: ${JSON.stringify(await scene())}`);
}
async function interact() {
  await page.keyboard.press('e');
  await page.waitForTimeout(150);
}

async function catchRinus() {
  const held = new Set();
  let warning = '',
    target,
    followupSeen = false;
  async function steer(position, goal) {
    const dx = goal ? goal.x - position.x : 0,
      dy = goal ? goal.y - position.y : 0;
    const wanted = new Set([
      ...(Math.abs(dx) > 9 ? [dx > 0 ? 'd' : 'a'] : []),
      ...(Math.abs(dy) > 9 ? [dy > 0 ? 's' : 'w'] : []),
      ...(goal ? ['Shift'] : []),
    ]);
    for (const key of held)
      if (!wanted.has(key)) {
        await page.keyboard.up(key);
        held.delete(key);
      }
    for (const key of wanted)
      if (!held.has(key)) {
        await page.keyboard.down(key);
        held.add(key);
      }
  }
  const deadline = Date.now() + 45000;
  try {
    while (Date.now() < deadline) {
      const current = await scene();
      if (current.mode !== 'boss') break;
      if (current.bossPhase === 'warning') {
        followupSeen ||= current.bossSecondRun;
        const key = `${current.bossAttackCount}:${current.bossSecondRun}:${current.bossAim.x}:${current.bossAim.y}`;
        if (key !== warning) {
          warning = key;
          // Een echte sprong laat Sander onderweg ook over de zichtbare dakprops stappen.
          await page.keyboard.press('Space');
          const dx = current.bossAim.x - current.boss.x,
            dy = current.bossAim.y - current.boss.y;
          const length = Math.hypot(dx, dy) || 1;
          const candidates = [-1, 1].map((side) => ({
            x: Math.max(240, Math.min(1300, current.bossAim.x - (dy / length) * 72 * side)),
            y: Math.max(320, Math.min(800, current.bossAim.y + (dx / length) * 72 * side)),
          }));
          target = candidates.sort(
            (a, b) =>
              Math.hypot(current.x - a.x, current.y - a.y) -
              Math.hypot(current.x - b.x, current.y - b.y),
          )[0];
        }
      }
      const goal =
        current.bossPhase === 'stunned'
          ? current.boss
          : current.bossPhase === 'recover'
            ? null
            : target;
      await steer(current, goal);
      if (
        current.bossPhase === 'stunned' &&
        Math.hypot(current.x - current.boss.x, current.y - current.boss.y) < 78
      )
        await page.keyboard.press('f');
      await page.waitForTimeout(35);
    }
  } finally {
    for (const key of held) await page.keyboard.up(key);
  }
  assert.equal(
    (await scene()).mode,
    'explore',
    'Rinus moet met ontwijken en achtervolgen te vangen zijn',
  );
  assert.ok(followupSeen, 'De aangekondigde tweede sprint moet ook worden ontweken');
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
    [405, 545, 'Groen blad'],
    [710, 390, 'Blauwe knoop'],
    [1110, 695, 'Gele veer'],
    [1160, 345, 'Rode sjaal'],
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
  assert.equal(
    (await readSave()).fish,
    1 + (await readSave()).collectedFish.length,
    'Aanwijzingen geven geen extra vissen',
  );
  await page.reload();
  await page.waitForTimeout(500);
  assert.deepEqual((await readSave()).clues, ['leaf', 'button', 'feather', 'cloth']);
  console.log('SAVE RELOAD PASS');
  await move((await scene()).x, 500);
  await move(345, 500);
  await move(345, 405);
  await interact();
  await page.getByRole('button', { name: 'Op de waslijn', exact: true }).click();
  // Alleen W is aantoonbaar onvoldoende; de speler moet actief tegensturen.
  await page.keyboard.down('w');
  const failureDeadline = Date.now() + 10000;
  while ((await scene()).balance.falls === 0 && Date.now() < failureDeadline)
    await page.waitForTimeout(100);
  assert.ok(
    (await scene()).balance.falls > 0,
    'Alleen vooruitlopen moet ook in de echte browser tot vallen leiden',
  );
  await page.keyboard.up('w');
  let steering = '',
    forward = false;
  const start = Date.now();
  while ((await scene()).mode === 'balance' && Date.now() - start < 90000) {
    const { balance: b } = await scene();
    const weather = balanceWeather(b.phase),
      walking = Math.abs(b.speed) / BALANCE.walkSpeed,
      loose = isLooseRope(b.progress) ? 1.7 : 1;
    const steps =
      (Math.sin((b.progress * 850) / 16) * 0.5 + Math.sin((b.progress * 850) / 9 + 0.8) * 0.16) *
      walking;
    const u =
      (-b.tilt * 9 -
        b.velocity * 3 -
        weather.force * (0.35 + walking * 0.95) * loose -
        steps * loose) /
      4.5;
    const next = u > 0.12 ? 'd' : u < -0.12 ? 'a' : '';
    const walk = Math.abs(b.tilt) < 0.25 && weather.stage !== 'gust';
    if (next !== steering) {
      if (steering) await page.keyboard.up(steering);
      if (next) await page.keyboard.down(next);
      steering = next;
    }
    if (walk !== forward) {
      if (walk) await page.keyboard.down('w');
      else await page.keyboard.up('w');
      forward = walk;
    }
    await page.waitForTimeout(70);
  }
  if (steering) await page.keyboard.up(steering);
  await page.keyboard.up('w');
  console.log('BALANCE', await scene(), (await readSave()).completed);
  await page.getByRole('heading', { name: 'Op vier stevige pootjes.', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Op naar de schoorstenen', exact: true }).click();
  await move(900, 340);
  await interact();
  await page.getByRole('button', { name: 'Geel', exact: true }).click();
  await page.getByRole('button', { name: 'Rood', exact: true }).click();
  await page.getByRole('button', { name: 'Groen', exact: true }).click();
  await page.getByRole('button', { name: 'Blauw', exact: true }).click();
  assert.ok(
    (await page.locator('#puzzle-feedback').textContent()).includes('Die volgorde klopt nog niet'),
  );
  for (const name of ['Groen', 'Blauw', 'Geel', 'Rood'])
    await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('heading', { name: 'Een verborgen doorgang!', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Verder op pad', exact: false }).click();
  console.log('PUZZLE PASS');
  await move(1100, 530);
  await interact();
  await page.getByRole('button', { name: 'De jacht begint', exact: true }).click();
  await page
    .getByRole('button', { name: 'Nog een poging', exact: true })
    .waitFor({ timeout: 20000 });
  assert.equal(
    (await readSave()).completed.includes(4),
    false,
    'Stilstaan in Rinus zijn baan moet de poging verliezen',
  );
  assert.equal((await readSave()).medallions.includes(1), false);
  assert.equal((await readSave()).health, 3, 'Een verloren poging herstelt de levens');
  console.log('BOSS BODY COLLISION LOSS PASS');
  await page.getByRole('button', { name: 'Nog een poging', exact: true }).click();
  await catchRinus();
  console.log('BOSS PASS: drie vangmomenten, eerste medaillon.');
  await page.getByRole('heading', { name: 'Rinus gevangen!', exact: true }).waitFor();
  assert.deepEqual((await readSave()).medallions, [1]);
  assert.deepEqual((await readSave()).completed, [1, 2, 3, 4]);
  assert.equal(
    (await readSave()).fish,
    5 + (await readSave()).collectedFish.length,
    'Drie gewone proeven en Rinus geven samen vijf vissen',
  );
  await page.screenshot({ path: `${output}/sander-kat-medaillon.png`, fullPage: true });
  await page.getByRole('button', { name: 'Naar Het Wilde Woud', exact: true }).click();
  await page.getByRole('button', { name: 'Ik ga ervoor', exact: true }).click();
  assert.equal((await readSave()).chapter, 1, 'De overwinning opent Het Wilde Woud');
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
  await mp.keyboard.press('Control+Shift+D');
  await mp.locator('#admin-challenge').selectOption('2');
  await mp.getByRole('button', { name: 'Start bij dit checkpoint', exact: true }).tap();
  await mp.keyboard.down('a');
  await mp.waitForTimeout(1950);
  await mp.keyboard.up('a');
  await mp.keyboard.down('w');
  await mp.waitForTimeout(900);
  await mp.keyboard.up('w');
  await mp.keyboard.press('e');
  await mp.getByRole('button', { name: 'Op de waslijn', exact: true }).tap();
  const touch = await mobile.newCDPSession(mp),
    ropeJoy = await mp.locator('#joystick').boundingBox();
  const cx = ropeJoy.x + ropeJoy.width / 2,
    cy = ropeJoy.y + ropeJoy.height / 2;
  const ropeState = () =>
    mp.evaluate(async () => {
      const { game } = await import(
        [...document.scripts].find((s) => s.src.includes('/src/main.ts')).src
      );
      return { ...game.scene.getScene('adventure').balance };
    });
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: cx, y: cy }],
  });
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: cx, y: cy - 30 }],
  });
  await mp.waitForTimeout(1700);
  const moving = await ropeState();
  assert.ok(moving.progress > 0);
  assert.ok(moving.speed > 0);
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: cx - 22, y: cy }],
  });
  await mp.waitForTimeout(450);
  const braking = await ropeState();
  assert.ok(Math.abs(braking.speed) < moving.speed);
  assert.ok(braking.tilt < moving.tilt);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await mp.locator('#interact-prompt').isHidden(), true);
  assert.ok(await mp.getByRole('button', { name: 'Waslijn verlaten', exact: true }).isVisible());
  await mp.screenshot({
    path: `${output}/sander-kat-mobile-waslijn.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await mp.getByRole('button', { name: 'Waslijn verlaten', exact: true }).tap();
  await mp.waitForFunction(
    () => !document.querySelector('.game-frame').classList.contains('is-balancing'),
  );
  console.log('MOBILE PASS', pos, widths);
  await mobile.close();
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log('ALL CHECKS PASS', errors);
} finally {
  await browser.close();
  await stopServer();
}
