/** Deterministic side-view movement shared by the forest, boats and tower. */
export interface Platform {
  x: number;
  y: number;
  width: number;
  moveX?: number;
  moveY?: number;
  period?: number;
  phase?: number;
  checkpoint?: boolean;
}
export interface PlatformHazard {
  x: number;
  y: number;
  radius: number;
  moveX?: number;
  moveY?: number;
  period?: number;
  phase?: number;
}
export interface PlatformLevel {
  platforms: Platform[];
  hazards: PlatformHazard[];
  start: { x: number; y: number };
  goal: { x: number; y: number };
  width: number;
  height: number;
  doubleJump: boolean;
  timeLimit: number;
}
export interface Runner {
  x: number;
  y: number;
  vx: number;
  vy: number;
  jumps: number;
  grounded: number;
  coyote: number;
  elapsed: number;
  checkpoint: number;
  falls: number;
  invulnerable: number;
  reached: boolean;
}
export interface PlatformInput {
  x: number;
  sprint: boolean;
  jump: boolean;
}
export const PLATFORM_PHYSICS = { gravity: 1760, jump: 650, walk: 255, sprint: 340 };
export function platformPosition(p: Platform | PlatformHazard, seconds: number) {
  const wave = Math.sin((seconds / (p.period || 4)) * Math.PI * 2 + (p.phase || 0));
  return { x: p.x + (p.moveX || 0) * wave, y: p.y + (p.moveY || 0) * wave };
}
export function createRunner(level: PlatformLevel): Runner {
  return {
    ...level.start,
    vx: 0,
    vy: 0,
    jumps: 0,
    grounded: 0,
    coyote: 0.1,
    elapsed: 0,
    checkpoint: 0,
    falls: 0,
    invulnerable: 0,
    reached: false,
  };
}
export function resetRunner(runner: Runner, level: PlatformLevel) {
  const base = level.platforms[runner.checkpoint];
  const p = platformPosition(base, runner.elapsed);
  runner.x = p.x;
  runner.y = p.y;
  runner.vx = 0;
  runner.vy = 0;
  runner.jumps = 0;
  runner.grounded = runner.checkpoint;
  runner.coyote = 0.1;
  runner.invulnerable = 1.2;
  runner.falls++;
}
export function advanceRunner(
  runner: Runner,
  level: PlatformLevel,
  input: PlatformInput,
  delta: number,
  assisted = false,
) {
  let remaining = Math.min(0.1, Math.max(0, delta));
  let jump = input.jump;
  while (remaining > 0) {
    const dt = Math.min(1 / 120, remaining);
    remaining -= dt;
    runner.elapsed += dt;
    runner.invulnerable = Math.max(0, runner.invulnerable - dt);
    const grounded = runner.grounded;
    if (grounded >= 0) {
      const p = level.platforms[grounded];
      const before = platformPosition(p, runner.elapsed - dt);
      const now = platformPosition(p, runner.elapsed);
      runner.x += now.x - before.x;
      runner.y += now.y - before.y;
      runner.coyote = 0.1;
    } else runner.coyote = Math.max(0, runner.coyote - dt);
    const maxSpeed = input.sprint ? PLATFORM_PHYSICS.sprint : PLATFORM_PHYSICS.walk;
    const desired = input.x * maxSpeed;
    const acceleration = 2100 * dt;
    runner.vx += Math.max(-acceleration, Math.min(acceleration, desired - runner.vx));
    if (jump && (runner.coyote > 0 || (level.doubleJump && runner.jumps < 2))) {
      runner.vy = -PLATFORM_PHYSICS.jump * (assisted ? 1.08 : 1);
      runner.jumps = runner.coyote > 0 ? 1 : runner.jumps + 1;
      runner.grounded = -1;
      runner.coyote = 0;
    }
    jump = false;
    const oldY = runner.y;
    runner.x = Math.min(level.width - 25, Math.max(25, runner.x + runner.vx * dt));
    runner.vy += PLATFORM_PHYSICS.gravity * dt;
    runner.y += runner.vy * dt;
    runner.grounded = -1;
    if (runner.vy >= 0) {
      for (let i = 0; i < level.platforms.length; i++) {
        const p = level.platforms[i];
        const at = platformPosition(p, runner.elapsed);
        const padding = assisted ? 20 : 0;
        if (
          oldY <= at.y + 8 &&
          runner.y >= at.y &&
          Math.abs(runner.x - at.x) < p.width / 2 + padding + 14
        ) {
          runner.y = at.y;
          runner.vy = 0;
          runner.jumps = 0;
          runner.grounded = i;
          if (p.checkpoint) runner.checkpoint = i;
          break;
        }
      }
    }
    const collision =
      runner.invulnerable === 0 &&
      level.hazards.some((h) => {
        const at = platformPosition(h, runner.elapsed * (assisted ? 0.7 : 1));
        return Math.hypot(runner.x - at.x, runner.y - 28 - at.y) < h.radius + 20;
      });
    if (runner.y > level.height + 130 || collision) resetRunner(runner, level);
    runner.reached =
      Math.abs(runner.x - level.goal.x) < 70 && Math.abs(runner.y - level.goal.y) < 80;
  }
  return runner;
}

/** Authored jump distances stay inside the single/double-jump envelope. */
export function campaignPlatformLevel(id: number): PlatformLevel {
  const vertical = id === 18 || id === 23;
  const hard = id >= 19;
  const count = id === 19 ? 28 : id === 20 ? 23 : vertical ? 18 : id === 24 ? 22 : 15;
  const platforms: Platform[] = [];
  if (vertical) {
    for (let i = 0; i < count; i++) {
      const towerX = [350, 590, 830, 590][i % 4];
      platforms.push({
        x: id === 23 ? towerX : i % 2 === 0 ? 400 : 620,
        y: 2420 - i * 112,
        width: i === 0 ? 270 : id === 23 ? 125 : 145,
        checkpoint: i % 4 === 0,
        moveX: i % 5 === 3 ? 36 : 0,
        period: 3.8,
        phase: i,
      });
    }
  } else {
    let x = 170;
    for (let i = 0; i < count; i++) {
      const section = Math.floor(i / 3),
        step = i % 3;
      if (i > 0)
        x +=
          id === 19
            ? [205, 230, 215, 225, 238, 220, 270, 245, 235][Math.min(8, section)]
            : id === 5
              ? 216
              : id === 24
                ? 252
                : 238;
      let y = 680 - (step === 1 ? 65 : step === 2 ? 20 : 0);
      let width = i === 0 || i === count - 1 ? 240 : hard ? 125 : 150;
      let moveX = 0,
        moveY = 0;
      if (id === 5) {
        y = 700 - [0, 55, 105, 50, 0][i % 5];
        width = i % 3 === 0 ? 200 : 150;
      }
      if (id === 8) {
        y = 690 - [0, 95, 190, 100, 25][i % 5];
        width = i % 3 === 0 ? 185 : 135;
      }
      if (id === 9) {
        y = 700 - (i % 2) * 35;
        moveX = i % 3 ? 44 : 0;
        moveY = i % 3 ? 24 : 0;
      }
      if (id === 19) {
        y = 690 - (section === 3 ? step * 88 : section === 6 ? step * 55 : step === 1 ? 48 : 0);
        width = section === 2 || section === 8 ? 110 : section === 0 ? 190 : 140;
        moveX = section === 1 && step === 1 ? 42 : 0;
        moveY = (section === 5 || section === 7) && step === 1 ? 48 : 0;
      }
      if (id === 20) {
        y = 700 - [0, 85, 170, 255, 170, 80][i % 6];
        width = i % 3 === 0 ? 180 : 108;
        moveY = i % 4 === 2 ? 30 : 0;
      }
      if (id === 24) {
        y = 720 - [0, 65, 130, 195, 110, 30][i % 6];
        width = i % 3 === 0 ? 180 : 135;
      }
      platforms.push({
        x,
        y,
        width,
        checkpoint: i % 3 === 0,
        moveX,
        moveY,
        period: 3.5 + (i % 3) * 0.6,
        phase: i * 0.7,
      });
    }
  }
  const hazards: PlatformHazard[] = [];
  for (let i = hard ? 2 : 4; i < platforms.length - 1; i += hard ? 3 : 4) {
    const p = platforms[i];
    hazards.push({
      x: p.x + (vertical ? 100 : 105),
      y: p.y - (vertical ? 60 : 90),
      radius: hard ? 23 : 21,
      moveX: vertical ? 70 : 0,
      moveY: vertical ? 0 : 90,
      period: hard ? 2.4 : 3.4,
      phase: i,
    });
  }
  const first = platforms[0];
  const last = platforms[platforms.length - 1];
  return {
    platforms,
    hazards,
    start: { x: first.x, y: first.y },
    goal: { x: last.x + 30, y: last.y },
    width: vertical ? 1100 : last.x + 240,
    height: vertical ? 2580 : 870,
    doubleJump: id !== 5,
    timeLimit: id === 19 ? 180 : id === 20 ? 150 : vertical ? 180 : 120,
  };
}
