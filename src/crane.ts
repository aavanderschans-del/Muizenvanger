export const CRANE = {
  anchorY: 105,
  cargoHalf: 28,
  source: { x: 235, y: 680, width: 150 },
  obstacles: [
    { x: 535, y: 495, width: 145, height: 245 },
    { x: 910, y: 440, width: 135, height: 300 },
  ],
  docks: [
    { x: 1190, y: 680, width: 104, amplitude: 0, period: 9 },
    { x: 420, y: 620, width: 98, amplitude: 0, period: 9 },
    { x: 1170, y: 650, width: 102, amplitude: 48, period: 8.5 },
    { x: 790, y: 665, width: 100, amplitude: 62, period: 10 },
  ],
} as const;

export interface CraneState {
  trolley: number;
  velocity: number;
  length: number;
  hoistVelocity: number;
  angle: number;
  angularVelocity: number;
  elapsed: number;
  delivered: number;
  attached: boolean;
  health: number;
  failures: number;
  recovery: number;
  finished: boolean;
}
export interface CraneInput {
  horizontal: number;
  vertical: number;
  interact: boolean;
}
export type CraneEvent = 'pickup' | 'delivery' | 'complete' | 'broken' | 'retry' | 'miss' | null;

export function createCraneState(): CraneState {
  return {
    trolley: CRANE.source.x,
    velocity: 0,
    length: 155,
    hoistVelocity: 0,
    angle: 0,
    angularVelocity: 0,
    elapsed: 0,
    delivered: 0,
    attached: false,
    health: 3,
    failures: 0,
    recovery: 0,
    finished: false,
  };
}
export function craneWeather(seconds: number) {
  const phase = seconds % 10;
  const direction = Math.floor(seconds / 10) % 2 ? -1 : 1;
  const stage = phase >= 4.8 && phase < 6 ? 'warning' : phase >= 6 && phase < 7.5 ? 'gust' : 'calm';
  return {
    stage,
    direction: direction > 0 ? 'rechts' : 'links',
    force:
      Math.sin(seconds * 1.15) * 0.035 +
      (stage === 'gust' ? Math.sin(((phase - 6) / 1.5) * Math.PI) * 0.17 * direction : 0),
  };
}
export function craneDock(state: CraneState) {
  const dock = CRANE.docks[Math.min(state.delivered, CRANE.docks.length - 1)];
  const phase = (state.elapsed / dock.period) * Math.PI * 2;
  return {
    x: dock.x + Math.sin(phase) * dock.amplitude,
    y: dock.y,
    width: dock.width,
    velocity: (Math.cos(phase) * dock.amplitude * Math.PI * 2) / dock.period,
  };
}
export function craneHook(state: CraneState) {
  const sin = Math.sin(state.angle),
    cos = Math.cos(state.angle);
  return {
    x: state.trolley + sin * state.length,
    y: CRANE.anchorY + cos * state.length,
    vx: state.velocity + sin * state.hoistVelocity + cos * state.length * state.angularVelocity,
    vy: cos * state.hoistVelocity - sin * state.length * state.angularVelocity,
  };
}
function breakCargo(state: CraneState): CraneEvent {
  state.failures++;
  state.health--;
  const retry = state.health <= 0;
  if (retry) state.health = 3;
  state.trolley = CRANE.source.x;
  state.length = 155;
  state.velocity = state.hoistVelocity = state.angle = state.angularVelocity = 0;
  state.attached = false;
  state.recovery = 0.8;
  return retry ? 'retry' : 'broken';
}

/** Fixed substeps keep hoisting, collisions and pendulum motion independent of display FPS. */
export function advanceCrane(
  state: CraneState,
  input: CraneInput,
  delta: number,
  helped = false,
): CraneEvent {
  if (state.finished || delta <= 0) return null;
  let remaining = Math.min(0.1, delta);
  let interact = input.interact;
  let event: CraneEvent = null;
  while (remaining > 0.0000001) {
    const dt = Math.min(1 / 120, remaining);
    remaining -= dt;
    state.elapsed += dt;
    if (state.recovery > 0) {
      state.recovery = Math.max(0, state.recovery - dt);
      interact = false;
      continue;
    }
    const oldHook = craneHook(state);
    const oldVelocity = state.velocity;
    const desired = Math.max(-1, Math.min(1, input.horizontal)) * 180;
    state.velocity += Math.max(-300 * dt, Math.min(300 * dt, desired - state.velocity));
    state.trolley = Math.max(150, Math.min(1360, state.trolley + state.velocity * dt));
    if (
      (state.trolley === 150 && state.velocity < 0) ||
      (state.trolley === 1360 && state.velocity > 0)
    )
      state.velocity = 0;
    const desiredHoist = Math.max(-1, Math.min(1, input.vertical)) * 120;
    state.hoistVelocity += Math.max(
      -300 * dt,
      Math.min(300 * dt, desiredHoist - state.hoistVelocity),
    );
    state.length = Math.max(105, Math.min(600, state.length + state.hoistVelocity * dt));
    if (
      (state.length === 105 && state.hoistVelocity < 0) ||
      (state.length === 600 && state.hoistVelocity > 0)
    )
      state.hoistVelocity = 0;
    const acceleration = (state.velocity - oldVelocity) / dt;
    const swing = helped ? 0.2 : 0.35;
    const wind = craneWeather(state.elapsed).force * (helped ? 0.38 : 1);
    state.angularVelocity +=
      ((-980 / state.length) * Math.sin(state.angle) -
        (acceleration / state.length) * Math.cos(state.angle) * swing +
        wind) *
      dt;
    state.angularVelocity *= Math.exp(-(helped ? 1.5 : 0.85) * dt);
    state.angle = Math.max(-0.65, Math.min(0.65, state.angle + state.angularVelocity * dt));
    const hook = craneHook(state),
      dock = craneDock(state);
    if (state.attached) {
      const obstacle = CRANE.obstacles.some(
        (box) =>
          hook.x + CRANE.cargoHalf > box.x &&
          hook.x - CRANE.cargoHalf < box.x + box.width &&
          hook.y + CRANE.cargoHalf > box.y &&
          hook.y - CRANE.cargoHalf < box.y + box.height,
      );
      if (obstacle) return breakCargo(state);
      const deckContact =
        oldHook.y + CRANE.cargoHalf <= dock.y + 2 &&
        hook.y + CRANE.cargoHalf >= dock.y &&
        Math.abs(hook.x - dock.x) < dock.width / 2 + CRANE.cargoHalf;
      if (deckContact) {
        if (hook.vy > (helped ? 90 : 62)) return breakCargo(state);
        state.length = (dock.y - CRANE.cargoHalf - CRANE.anchorY) / Math.cos(state.angle);
        state.hoistVelocity = 0;
      }
    }
    if (!interact) continue;
    interact = false;
    if (!state.attached) {
      if (
        Math.hypot(hook.x - CRANE.source.x, hook.y - (CRANE.source.y - CRANE.cargoHalf)) < 32 &&
        Math.hypot(hook.vx, hook.vy) < 46
      ) {
        state.attached = true;
        event = 'pickup';
      } else event = 'miss';
    } else {
      const tolerance = (dock.width - CRANE.cargoHalf * 2) / 2 + (helped ? 18 : 0);
      const stable = Math.hypot(hook.vx - dock.velocity, hook.vy) < (helped ? 70 : 43);
      if (
        Math.abs(hook.x - dock.x) > tolerance ||
        Math.abs(hook.y - (dock.y - CRANE.cargoHalf)) > (helped ? 25 : 16) ||
        !stable
      )
        return breakCargo(state);
      state.attached = false;
      state.delivered++;
      if (state.delivered === CRANE.docks.length) {
        state.finished = true;
        return 'complete';
      }
      event = 'delivery';
    }
  }
  return event;
}
