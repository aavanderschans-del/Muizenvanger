import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceRunner,
  campaignPlatformLevel,
  createRunner,
  platformPosition,
  resetRunner,
  type PlatformLevel,
} from '../src/platform.ts';

// A reactive player uses the visible platform edge and one extra jump at the apex.
// This also exercises real hazards, failed attempts and checkpoint recovery.
function traverse(level: PlatformLevel, fps = 120, assisted = false) {
  const runner = createRunner(level);
  let next = 1;
  let falls = 0;
  for (let frame = 0; frame < fps * 220 && !runner.reached; frame++) {
    if (runner.falls > falls) {
      next = runner.checkpoint + 1;
      falls = runner.falls;
    }
    if (runner.grounded >= next) next = runner.grounded + 1;
    next = Math.min(level.platforms.length - 1, Math.max(next, runner.checkpoint + 1));
    const target = platformPosition(level.platforms[next], runner.elapsed);
    const dx = target.x - runner.x;
    const direction = Math.sign(dx);
    let jump = false;
    if (runner.grounded >= 0) {
      const p = level.platforms[runner.grounded];
      const at = platformPosition(p, runner.elapsed);
      const edge = at.x + direction * (p.width / 2 - 28);
      jump = Math.abs(runner.x - edge) < 12 || Math.sign(edge - runner.x) !== direction;
    } else if (
      level.doubleJump &&
      runner.jumps === 1 &&
      runner.vy > -50 &&
      (Math.abs(dx) > 65 || runner.y > target.y - 15)
    )
      jump = true;
    if (runner.falls > 0 && runner.invulnerable > 0.9) {
      jump = false;
    }
    advanceRunner(
      runner,
      level,
      {
        x: runner.falls > 0 && runner.invulnerable > 0.9 ? 0 : Math.abs(dx) < 18 ? 0 : direction,
        sprint: true,
        jump,
      },
      1 / fps,
      assisted,
    );
  }
  return runner;
}

for (const id of [5, 8, 9, 18, 19, 20, 23, 24]) {
  test(`authored action route ${id} is traversable with hazards and checkpoints`, () => {
    const level = campaignPlatformLevel(id);
    const result = traverse(level);
    assert.equal(result.reached, true);
    assert.ok(result.elapsed < level.timeLimit, `${result.elapsed} exceeds ${level.timeLimit}`);
    assert.ok(result.checkpoint > 0);
  });
}

test('idle and holding right cannot finish the forest course', () => {
  const level = campaignPlatformLevel(5);
  const idle = createRunner(level),
    running = createRunner(level);
  for (let frame = 0; frame < 3600; frame++) {
    advanceRunner(idle, level, { x: 0, sprint: false, jump: false }, 1 / 60);
    advanceRunner(running, level, { x: 1, sprint: true, jump: false }, 1 / 60);
  }
  assert.equal(idle.reached, false);
  assert.equal(idle.falls, 0);
  assert.equal(running.reached, false);
  assert.ok(running.falls > 0);
});

test('falling restores the newest flag rather than the beginning', () => {
  const level = campaignPlatformLevel(20),
    runner = createRunner(level);
  runner.checkpoint = 6;
  runner.elapsed = 3.2;
  runner.y = level.height + 200;
  advanceRunner(runner, level, { x: 0, sprint: false, jump: false }, 1 / 60);
  const at = platformPosition(level.platforms[6], runner.elapsed);
  assert.ok(Math.abs(runner.x - at.x) < 1);
  assert.equal(runner.checkpoint, 6);
  assert.equal(runner.falls, 1);
  assert.ok(runner.invulnerable > 1);
  resetRunner(runner, level);
  assert.equal(runner.falls, 2);
});

test('paid assistance provides a measurable landing margin', () => {
  const level: PlatformLevel = {
    start: { x: 170, y: 680 },
    goal: { x: 700, y: 680 },
    width: 900,
    height: 900,
    platforms: [{ x: 170, y: 680, width: 100 }],
    hazards: [],
    doubleJump: false,
    timeLimit: 60,
  };
  const normal = createRunner(level),
    helped = createRunner(level);
  for (const runner of [normal, helped]) {
    runner.x = 245;
    runner.y = 675;
    runner.vy = 120;
    runner.grounded = -1;
  }
  advanceRunner(normal, level, { x: 0, sprint: false, jump: false }, 0.1, false);
  advanceRunner(helped, level, { x: 0, sprint: false, jump: false }, 0.1, true);
  assert.equal(normal.grounded, -1);
  assert.equal(helped.grounded, 0);
});

test('authored routes remain reachable at 30 and 60 frames per second', () => {
  for (const fps of [30, 60]) {
    for (const id of [5, 9, 18, 20, 23])
      assert.equal(traverse(campaignPlatformLevel(id), fps).reached, true, `id ${id}, ${fps} fps`);
  }
});
