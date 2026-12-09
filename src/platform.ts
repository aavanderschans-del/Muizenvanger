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
export interface PlatformWalker {
  platform: number;
  speed: number;
  radius: number;
  phase?: number;
}
export interface PlatformLevel {
  platforms: Platform[];
  hazards: PlatformHazard[];
  walkers?: PlatformWalker[];
  bats?: PlatformHazard[];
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
/** Patrol feet follow their log exactly; paid help slows only the patrol. */
export function platformWalkerPosition(
  walker: PlatformWalker,
  level: PlatformLevel,
  seconds: number,
  assisted = false,
) {
  const platform = level.platforms[walker.platform];
  const base = platformPosition(platform, seconds);
  const span = Math.max(12, platform.width / 2 - walker.radius - 8);
  const distance = seconds * walker.speed * (assisted ? 0.65 : 1) + (walker.phase || 0) * span;
  const cycle = ((distance % (span * 4)) + span * 4) % (span * 4);
  const offset = cycle < span * 2 ? cycle - span : span * 3 - cycle;
  return { x: base.x + offset, y: base.y - 24 };
}
export function platformChaseSpeed(id: number, assisted = false) {
  if (id === 8) return assisted ? 145 : 190;
  return assisted ? 138 : 184;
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
      ([...level.hazards, ...(level.bats || [])].some((h) => {
        const at = platformPosition(h, runner.elapsed * (assisted ? 0.7 : 1));
        return Math.hypot(runner.x - at.x, runner.y - 28 - at.y) < h.radius + 20;
      }) ||
        (level.walkers || []).some((walker) => {
          const at = platformWalkerPosition(walker, level, runner.elapsed, assisted);
          return Math.hypot(runner.x - at.x, runner.y - 28 - at.y) < walker.radius + 20;
        }));
    if (runner.y > level.height + 130 || collision) resetRunner(runner, level);
    runner.reached =
      Math.abs(runner.x - level.goal.x) < 70 && Math.abs(runner.y - level.goal.y) < 80;
  }
  return runner;
}

/** Authored jump distances stay inside the single/double-jump envelope. */
export function campaignPlatformLevel(id: number): PlatformLevel {
  if (id === 8 || id === 9) return forestAndHarborLevel(id);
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

/** Safe docks divide each route into demanding, repeatable three-jump sections. */
function forestAndHarborLevel(id: number): PlatformLevel {
  const forest = id === 8;
  const positions = forest
    ? [
        [170, 740],
        [405, 550],
        [660, 575],
        [925, 650],
        [1170, 475],
        [1430, 490],
        [1690, 620],
        [1935, 435],
        [2200, 455],
        [2460, 600],
        [2710, 420],
        [2975, 435],
        [3240, 585],
        [3485, 410],
        [3770, 455],
      ]
    : [
        [170, 730],
        [415, 630],
        [675, 545],
        [940, 645],
        [1200, 515],
        [1470, 570],
        [1740, 680],
        [2005, 560],
        [2280, 445],
        [2550, 620],
        [2820, 490],
        [3090, 545],
        [3360, 685],
        [3620, 570],
        [3900, 520],
      ];
  const platforms = positions.map(([x, y], i): Platform => {
    const checkpoint = i % 3 === 0;
    return {
      x,
      y,
      width: checkpoint || i === 14 ? 220 : forest ? 145 : 155,
      checkpoint,
      moveX: checkpoint || i === 14 ? 0 : [45, 55, 65, 40][i % 4],
      moveY: !forest && !checkpoint && i % 2 === 0 ? 18 : 0,
      period: 3.3 + (i % 3) * 0.35,
      phase: i * 0.75,
    };
  });
  const hazards: PlatformHazard[] = forest
    ? [
        { x: 1495, y: 420, radius: 20, moveY: 85, period: 3.8, phase: 1.2 },
        { x: 2910, y: 365, radius: 20, moveY: 90, period: 3.2, phase: 0.4 },
      ]
    : [];
  const walkers: PlatformWalker[] = forest
    ? []
    : [2, 5, 11, 13].map((platform, i) => ({
        platform,
        speed: 55 + i * 7,
        radius: 16,
        phase: i * 0.8,
      }));
  const bats: PlatformHazard[] = forest
    ? []
    : [4, 7, 10].map((index, i) => ({
        x: platforms[index].x + 15,
        y: platforms[index].y - 110,
        radius: 18,
        moveX: 80,
        moveY: 50,
        period: 3.2 + i * 0.4,
        phase: i * 1.1,
      }));
  const first = platforms[0],
    last = platforms[platforms.length - 1];
  return {
    platforms,
    hazards,
    walkers,
    bats,
    start: { x: first.x, y: first.y },
    goal: { x: last.x + 30, y: last.y },
    width: last.x + 240,
    height: 900,
    doubleJump: true,
    timeLimit: 150,
  };
}
