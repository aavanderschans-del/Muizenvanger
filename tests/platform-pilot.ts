import {
  advanceRunner,
  platformPosition,
  type Runner,
  type PlatformLevel,
} from '../src/platform.ts';
function steer(r: Runner, level: PlatformLevel, next: number, offset = 0) {
  const target = platformPosition(level.platforms[next], r.elapsed + 0.2);
  const dx = target.x + offset - r.x;
  // A short lead follows the moving landing surface, while braking before its centre.
  return Math.abs(dx) < 11 ? 0 : Math.sign(dx);
}
function flight(
  runner: Runner,
  level: PlatformLevel,
  next: number,
  second: number,
  helped: boolean,
  offset: number,
) {
  const r = { ...runner, crumbleStarted: [...runner.crumbleStarted] },
    prior = runner.falls;
  for (let tick = 0; tick < 150; tick++) {
    const jump =
      tick === 0 || (second > 0 && tick / 60 >= second && r.jumps === 1 && r.grounded < 0);
    advanceRunner(
      r,
      level,
      { x: steer(r, level, next, offset), jump, sprint: true },
      1 / 60,
      helped,
    );
    if (r.falls > prior) return Infinity;
    if (tick > 2 && r.grounded >= 0) return r.grounded === next ? tick / 60 : Infinity;
  }
  return Infinity;
}
/** Test operator: forecast ordinary jumps, then send only movement/jump button inputs. */
export function createPlatformPilot(helped = false) {
  let next = 1,
    takeoff = 0,
    second = 0,
    fallCount = 0,
    lastPlan = -1,
    offset = 0;
  return (r: Runner, level: PlatformLevel) => {
    if (r.falls !== fallCount) {
      fallCount = r.falls;
      next = r.checkpoint + 1;
      second = 0;
      lastPlan = -1;
    }
    if (r.grounded >= 0) next = Math.min(level.platforms.length - 1, r.grounded + 1);
    if (r.falls > 0 && r.invulnerable > 0.9) return { x: 0, jump: false, sprint: true };
    const x = steer(r, level, next, r.grounded < 0 ? offset : 0);
    if (r.grounded < 0)
      return {
        x,
        jump: r.jumps === 1 && second > 0 && r.elapsed - takeoff >= second,
        sprint: true,
      };
    const current = level.platforms[r.grounded],
      at = platformPosition(current, r.elapsed),
      target = platformPosition(level.platforms[next], r.elapsed + 0.2),
      dir = Math.sign(target.x - r.x),
      edge = at.x + dir * (current.width / 2 - 24);
    if (
      !level.walkers?.some((w) => w.platform === r.grounded) &&
      Math.abs(r.x - edge) > 10 &&
      Math.sign(edge - r.x) === dir
    )
      return { x: dir, jump: false, sprint: true };
    if (r.elapsed - lastPlan < 0.05) return { x: 0, jump: false, sprint: true };
    lastPlan = r.elapsed;
    const candidates = level.doubleJump ? [0, 0.12, 0.18, 0.24, 0.3, 0.36, 0.42, 0.48] : [0];
    let best = Infinity,
      choice = 0,
      landing = 0;
    const margin = level.platforms[next].width / 2 - 25;
    const offsets = level.walkers?.some((w) => w.platform === next) ? [-margin, margin, 0] : [0];
    for (const position of offsets)
      for (const time of candidates) {
        const duration = flight(r, level, next, time, helped, position);
        if (duration < best) {
          best = duration;
          choice = time;
          landing = position;
        }
      }
    if (best === Infinity) return { x: 0, jump: false, sprint: true };
    second = choice;
    offset = landing;
    takeoff = r.elapsed;
    return { x, jump: true, sprint: true };
  };
}
