import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceRunner,
  campaignPlatformLevel,
  createRunner,
  platformPosition,
  resetRunner,
  platformWalkerPosition,
  platformChaseSpeed,
  PLATFORM_PHYSICS,
  type PlatformLevel,
} from '../src/platform.ts';

// A reactive player uses the visible platform edge and one extra jump at the apex.
// This also exercises real hazards, failed attempts and checkpoint recovery.
function traverse(level: PlatformLevel, fps = 120, assisted = false, chaseId?: number) {
  const runner = createRunner(level);
  let next = 1;
  let falls = 0;
  let landingTarget = -1;
  let landingOffset = 0;
  let ghost = level.start.x - 420;
  for (let frame = 0; frame < fps * 220 && !runner.reached; frame++) {
    if (runner.falls > falls) {
      next = runner.checkpoint + 1;
      falls = runner.falls;
      ghost = runner.x - 450;
    }
    if (runner.grounded >= next) next = runner.grounded + 1;
    next = Math.min(level.platforms.length - 1, Math.max(next, runner.checkpoint + 1));
    const platform = level.platforms[next];
    const target = platformPosition(platform, runner.elapsed);
    if (landingTarget !== next) {
      landingTarget = next;
      const walker = level.walkers?.find((w) => w.platform === next);
      if (walker) {
        const at = platformPosition(platform, runner.elapsed + 0.9);
        const enemy = platformWalkerPosition(walker, level, runner.elapsed + 0.9, assisted);
        landingOffset = (enemy.x >= at.x ? -1 : 1) * (platform.width / 2 - 25);
      } else landingOffset = 0;
    }
    target.x += landingOffset;
    const dx = target.x - runner.x;
    const direction = Math.sign(dx);
    let jump = false;
    if (runner.grounded >= 0) {
      const p = level.platforms[runner.grounded];
      const at = platformPosition(p, runner.elapsed);
      const edge = at.x + direction * (p.width / 2 - 28);
      jump =
        !!level.walkers?.some((w) => w.platform === runner.grounded) ||
        Math.abs(runner.x - edge) < 12 ||
        Math.sign(edge - runner.x) !== direction;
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
    if (chaseId) {
      ghost += platformChaseSpeed(chaseId, assisted) / fps;
      if (ghost > runner.x + 50) {
        resetRunner(runner, level);
        ghost = runner.x - 450;
      }
    }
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

for (const id of [8, 9]) {
  for (const fps of [30, 60]) {
    for (const assisted of [false, true]) {
      test(`new route ${id} with ${assisted ? 'paid help' : 'baseline'} at ${fps} fps is playable`, () => {
        const level = campaignPlatformLevel(id);
        const result = traverse(level, fps, assisted, id === 8 ? id : undefined);
        assert.equal(result.reached, true);
        assert.ok(
          result.elapsed < level.timeLimit * (assisted ? 1.5 : 1),
          `${result.elapsed} seconds`,
        );
        assert.ok(result.checkpoint >= 12);
      });
    }
  }
}

test('Victor requires double jumping even with paid help and no enemies', () => {
  for (const assisted of [false, true]) {
    const level = campaignPlatformLevel(8);
    level.doubleJump = false;
    level.hazards = [];
    const result = traverse(level, 60, assisted);
    assert.equal(result.reached, false);
    assert.equal(result.checkpoint, 0, 'single jumping cannot reach the first safe dock');
  }
});

test('world walkers remain attached to moving logs and reverse before their edges', () => {
  const level = campaignPlatformLevel(9);
  assert.ok(level.walkers!.length >= 3);
  for (const walker of level.walkers!) {
    const platform = level.platforms[walker.platform];
    assert.equal(platform.checkpoint, false);
    for (const assisted of [false, true])
      for (let time = 0; time < 12; time += 0.1) {
        const log = platformPosition(platform, time),
          enemy = platformWalkerPosition(walker, level, time, assisted);
        assert.equal(enemy.y, log.y - 24);
        assert.ok(Math.abs(enemy.x - log.x) <= platform.width / 2 - walker.radius - 8 + 1e-8);
      }
  }
});

test('walkers and bats cause actual collisions, while jumping clears a walker', () => {
  const level = campaignPlatformLevel(9),
    walker = level.walkers![0];
  const time = 1.25,
    position = platformWalkerPosition(walker, level, time);
  const grounded = createRunner(level),
    jumping = createRunner(level);
  for (const runner of [grounded, jumping]) {
    runner.elapsed = time;
    runner.x = position.x;
    runner.y = position.y + 28;
    runner.grounded = -1;
    runner.invulnerable = 0;
  }
  jumping.y -= 90;
  advanceRunner(grounded, level, { x: 0, sprint: false, jump: false }, 1 / 120);
  advanceRunner(jumping, level, { x: 0, sprint: false, jump: false }, 1 / 120);
  assert.equal(grounded.falls, 1);
  assert.equal(jumping.falls, 0);
  const bat = level.bats![0],
    air = createRunner(level),
    at = platformPosition(bat, time);
  air.elapsed = time;
  air.x = at.x;
  air.y = at.y + 28;
  air.grounded = -1;
  advanceRunner(air, level, { x: 0, sprint: false, jump: false }, 1 / 120);
  assert.equal(air.falls, 1);
});

test('paid help slows patrols and pursuit, and checkpoints stay clear', () => {
  const level = campaignPlatformLevel(9),
    walker = level.walkers![0];
  const t = 0.1,
    p0 = platformWalkerPosition(walker, level, 0),
    normal = platformWalkerPosition(walker, level, t),
    helped = platformWalkerPosition(walker, level, t, true);
  const log0 = platformPosition(level.platforms[walker.platform], 0),
    log1 = platformPosition(level.platforms[walker.platform], t);
  assert.ok(
    Math.abs(helped.x - p0.x - (log1.x - log0.x)) < Math.abs(normal.x - p0.x - (log1.x - log0.x)),
  );
  assert.equal(platformChaseSpeed(8), 190);
  assert.equal(platformChaseSpeed(8, true), 145);
  for (const platform of level.platforms.filter((p) => p.checkpoint)) {
    assert.equal(platform.moveX, 0);
    assert.equal(platform.moveY, 0);
    for (let t = 0; t < 12; t += 0.1) {
      for (const bat of level.bats!) {
        const at = platformPosition(bat, t);
        assert.ok(Math.hypot(platform.x - at.x, platform.y - 28 - at.y) > bat.radius + 20);
      }
    }
  }
});

test('both high logs after each Victor checkpoint exceed even the assisted single-jump ceiling', () => {
  const level = campaignPlatformLevel(8);
  const jumpHeight = (PLATFORM_PHYSICS.jump * 1.08) ** 2 / (2 * PLATFORM_PHYSICS.gravity);
  for (const index of [0, 3, 6, 9]) {
    const base = level.platforms[index];
    for (const target of level.platforms.slice(index + 1, index + 3)) {
      assert.ok(base.y - target.y > jumpHeight + 8, `checkpoint ${index} has a single-jump bypass`);
      assert.equal(target.moveY, 0);
    }
  }
});
