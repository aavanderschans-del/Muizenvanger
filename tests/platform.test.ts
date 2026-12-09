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
  platformRuntime,
  platformChaseGap,
  platformChaseCatchOffset,
  platformChaseCaught,
  type PlatformLevel,
} from '../src/platform.ts';

// A reactive player uses the visible platform edge and one extra jump at the apex.
// This also exercises real hazards, failed attempts and checkpoint recovery.
function traverse(
  level: PlatformLevel,
  fps = 120,
  assisted = false,
  chaseId?: number,
  sprint = true,
) {
  const runner = createRunner(level);
  const visited = new Set([0]);
  let next = 1;
  let falls = 0;
  let landingTarget = -1;
  let landingOffset = 0;
  let ghost = level.start.x - platformChaseGap(chaseId || 8);
  let takeoffY = runner.y;
  let chaseActive = chaseId !== 24;
  const lateTrial = level.platforms.some((p) => p.crumbleAfter);
  for (let frame = 0; frame < fps * 220 && !runner.reached; frame++) {
    if (runner.falls > falls) {
      next = runner.checkpoint + 1;
      falls = runner.falls;
      ghost = runner.x - platformChaseGap(chaseId || 8, true);
      chaseActive = chaseId !== 24;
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
    } else if (level.doubleJump && runner.jumps === 1) {
      if (lateTrial) {
        const rise = takeoffY - target.y;
        const flight =
          (-runner.vy +
            Math.sqrt(
              Math.max(0, runner.vy ** 2 + 2 * PLATFORM_PHYSICS.gravity * (target.y - runner.y)),
            )) /
          PLATFORM_PHYSICS.gravity;
        const distanceToDeck = Math.max(
          0,
          Math.abs(dx) - platform.width / 2 - (assisted ? 34 : 14),
        );
        // Low decks call for a short, early double jump only when one jump is short.
        jump =
          rise > 150
            ? runner.vy > -50
            : runner.vy > -520 &&
              distanceToDeck > 10 &&
              distanceToDeck / PLATFORM_PHYSICS.sprint > flight - 0.04;
      } else jump = runner.vy > -50 && (Math.abs(dx) > 65 || runner.y > target.y - 15);
    }
    if (jump && runner.grounded >= 0) takeoffY = runner.y;
    if (runner.falls > 0 && runner.invulnerable > 0.9) {
      jump = false;
    }
    const moving = !(runner.falls > 0 && runner.invulnerable > 0.9) && Math.abs(dx) >= 18;
    if (moving) chaseActive = true;
    const priorFalls = runner.falls;
    advanceRunner(
      runner,
      level,
      {
        x: runner.falls > 0 && runner.invulnerable > 0.9 ? 0 : Math.abs(dx) < 18 ? 0 : direction,
        sprint,
        jump,
      },
      1 / fps,
      assisted,
    );
    if (runner.grounded >= 0) visited.add(runner.grounded);
    if (runner.falls > priorFalls) {
      ghost = runner.x - platformChaseGap(chaseId || 8, true);
      chaseActive = chaseId !== 24;
    }
    if (chaseId && chaseActive) {
      ghost += platformChaseSpeed(chaseId, assisted) / fps;
      if (platformChaseCaught(chaseId, runner.x, ghost)) {
        resetRunner(runner, level);
        ghost = runner.x - platformChaseGap(chaseId || 8, true);
        chaseActive = chaseId !== 24;
      }
    }
  }
  return Object.assign(runner, { visited: [...visited] });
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

for (const id of [18, 20, 23, 24])
  for (const fps of [30, 60])
    for (const assisted of [false, true]) {
      test(`late route ${id}, ${fps} fps, ${assisted ? 'paid help' : 'baseline'} finishes with runtime platforms`, () => {
        const level = campaignPlatformLevel(id),
          runner = traverse(level, fps, assisted, id === 24 ? 24 : undefined);
        assert.equal(runner.reached, true);
        if (id === 18 || id === 23) {
          assert.equal(runner.grounded, level.platforms.length - 1);
          assert.deepEqual(
            [...runner.visited].sort((a, b) => a - b),
            level.platforms.map((_, i) => i),
          );
        }
        assert.ok(runner.elapsed < level.timeLimit * (assisted ? 1.5 : 1));
      });
    }

function fragileFixture(): PlatformLevel {
  return {
    platforms: [
      { x: 100, y: 500, width: 160, checkpoint: true },
      { x: 340, y: 500, width: 110, crumbleAfter: 1 },
      { x: 580, y: 500, width: 130, checkpoint: true },
    ],
    hazards: [],
    start: { x: 100, y: 500 },
    goal: { x: 700, y: 500 },
    width: 900,
    height: 900,
    doubleJump: true,
    timeLimit: 60,
  };
}
function contactFragile(assisted = false) {
  const level = fragileFixture(),
    runner = createRunner(level);
  runner.x = 340;
  runner.y = 490;
  runner.vy = 160;
  runner.grounded = -1;
  advanceRunner(runner, level, { x: 0, sprint: false, jump: false }, 0.1, assisted);
  return { level, runner };
}
test('fragile decks start once on first landing, expire at one second and never refresh', () => {
  const { level, runner } = contactFragile();
  const started = runner.crumbleStarted[1];
  assert.ok(started >= 0);
  for (let i = 0; i < 60; i++)
    advanceRunner(runner, level, { x: 0, sprint: false, jump: false }, 1 / 60);
  assert.equal(runner.crumbleStarted[1], started);
  assert.equal(platformRuntime(level.platforms[1], 1, runner).falling, true);
  assert.equal(runner.grounded, -1);
  assert.ok(runner.y > 500);
});
test('unvisited decks stay whole and leaving a deck does not stop its countdown', () => {
  const level = fragileFixture(),
    idle = createRunner(level);
  for (let i = 0; i < 150; i++)
    advanceRunner(idle, level, { x: 0, sprint: false, jump: false }, 1 / 60);
  assert.equal(idle.crumbleStarted[1], -1);
  assert.equal(platformRuntime(level.platforms[1], 1, idle).remaining, null);
  const { runner } = contactFragile();
  advanceRunner(runner, level, { x: 1, sprint: true, jump: true }, 0.1);
  for (let i = 0; i < 60; i++)
    advanceRunner(runner, level, { x: 1, sprint: true, jump: false }, 1 / 60);
  assert.equal(platformRuntime(level.platforms[1], 1, runner).falling, true);
});
test('paid help gives fragile decks 1.5 seconds and respawning restores all of them', () => {
  const { level, runner } = contactFragile(true);
  runner.elapsed = runner.crumbleStarted[1] + 1.2;
  assert.equal(platformRuntime(level.platforms[1], 1, runner, true).falling, false);
  assert.ok(Math.abs(platformRuntime(level.platforms[1], 1, runner, true).remaining! - 0.3) < 1e-8);
  runner.elapsed += 0.31;
  assert.equal(platformRuntime(level.platforms[1], 1, runner, true).falling, true);
  const oldY = platformPosition(level.platforms[1], runner.elapsed).y;
  assert.ok(platformRuntime(level.platforms[1], 1, runner, true).y > oldY);
  resetRunner(runner, level);
  assert.deepEqual(runner.crumbleStarted, [-1, -1, -1]);
  assert.equal(platformRuntime(level.platforms[1], 1, runner, true).falling, false);
});
test('checkpoints cannot crumble even if given fragile metadata', () => {
  const level = fragileFixture();
  level.platforms[0].crumbleAfter = 1;
  const runner = createRunner(level);
  for (let i = 0; i < 180; i++)
    advanceRunner(runner, level, { x: 0, sprint: false, jump: false }, 1 / 60);
  assert.equal(runner.falls, 0);
  assert.equal(runner.grounded, 0);
  assert.equal(runner.crumbleStarted[0], -1);
  assert.equal(platformRuntime(level.platforms[0], 0, runner).falling, false);
});
test('prison and tower cannot skip a layer with even three assisted jumps', () => {
  const threeJumpCeiling =
    (3 * (PLATFORM_PHYSICS.jump * 1.08) ** 2) / (2 * PLATFORM_PHYSICS.gravity) + 8;
  for (const id of [18, 23]) {
    const level = campaignPlatformLevel(id);
    for (let i = 0; i < level.platforms.length - 2; i++) {
      assert.equal(level.platforms[i].y - level.platforms[i + 1].y, 220);
      assert.ok(level.platforms[i].y - level.platforms[i + 2].y > threeJumpCeiling);
      assert.equal(level.platforms[i].moveY || 0, 0);
    }
  }
});
test('the final pursuit requires sprinting even before reaching its first checkpoint', () => {
  const level = campaignPlatformLevel(24);
  for (const assisted of [false, true]) {
    const walk = PLATFORM_PHYSICS.walk,
      speed = platformChaseSpeed(24, assisted);
    assert.ok(speed > walk && speed < PLATFORM_PHYSICS.sprint);
    const maxDistance =
      ((platformChaseGap(24) + platformChaseCatchOffset(24)) / (speed - walk)) * walk;
    const firstFlag = level.platforms.find((p, i) => i > 0 && p.checkpoint)!;
    const earliestLanding =
      firstFlag.x - firstFlag.width / 2 - (assisted ? 34 : 14) - level.start.x;
    assert.ok(
      earliestLanding > maxDistance,
      `walking could reach the flag with ${assisted ? 'paid' : 'normal'} pursuit`,
    );
  }
});

test('walking the final chase cannot bank even the first checkpoint', () => {
  for (const assisted of [false, true]) {
    const result = traverse(campaignPlatformLevel(24), 60, assisted, 24, false);
    assert.equal(result.reached, false);
    assert.equal(result.checkpoint, 0);
    assert.ok(result.falls > 0);
  }
});
test('the last vertical layer must actually be landed on before completion', () => {
  for (const id of [18, 23]) {
    const level = campaignPlatformLevel(id),
      runner = createRunner(level),
      last = level.platforms.length - 1;
    runner.x = level.goal.x;
    runner.y = level.goal.y + 40;
    runner.grounded = -1;
    runner.vy = -50;
    advanceRunner(runner, level, { x: 0, sprint: false, jump: false }, 1 / 60);
    assert.equal(runner.reached, false);
    runner.x = level.platforms[last].x;
    runner.y = level.platforms[last].y - 2;
    runner.vy = 30;
    advanceRunner(runner, level, { x: 0, sprint: false, jump: false }, 0.1);
    assert.equal(runner.grounded, last);
    assert.equal(runner.reached, true);
  }
});
