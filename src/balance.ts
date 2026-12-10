export const BALANCE = {
  distance: 850,
  finishProgress: 0.935,
  walkSpeed: 48,
  sprintSpeed: 70,
  secondsPerSection: 18,
  assistedSecondsPerSection: 28,
  limit: 0.66,
  assistedLimit: 0.94,
} as const;

export interface BalanceState {
  progress: number;
  checkpoint: number;
  tilt: number;
  velocity: number;
  speed: number;
  phase: number;
  sectionTime: number;
  elapsed: number;
  falls: number;
  recovery: number;
  started: boolean;
  everStarted: boolean;
  finished: boolean;
}
export interface BalanceInput {
  forward: number;
  steer: number;
  sprint: boolean;
}
export type BalanceEvent = 'fall' | 'timeout' | 'checkpoint' | 'complete' | null;

export function createBalanceState(): BalanceState {
  return {
    progress: 0,
    checkpoint: 0,
    tilt: 0,
    velocity: 0,
    speed: 0,
    phase: 0,
    sectionTime: 0,
    elapsed: 0,
    falls: 0,
    recovery: 0,
    started: false,
    everStarted: false,
    finished: false,
  };
}
export function isLooseRope(progress: number) {
  return (progress > 0.26 && progress < 0.38) || (progress > 0.69 && progress < 0.81);
}
export function balanceWeather(phase: number) {
  const cycle = Math.floor(phase / 10),
    t = phase % 10,
    direction = cycle % 2 === 0 ? 1 : -1;
  const gust = t >= 6 && t < 7.6 ? Math.sin(((t - 6) / 1.6) * Math.PI) * 1.65 * direction : 0;
  return {
    force: Math.sin(phase * 1.1) * 0.76 + Math.sin(phase * 2.7 + 0.3) * 0.27 + gust,
    stage: t >= 4.7 && t < 6 ? 'warning' : t >= 6 && t < 7.6 ? 'gust' : 'calm',
    direction: direction > 0 ? 'rechts' : 'links',
    until: Math.max(0, 6 - t),
  };
}
export function balanceLimit(assistance: boolean) {
  return assistance ? BALANCE.assistedLimit : BALANCE.limit;
}
export function balanceTimeLimit(assistance: boolean) {
  return assistance ? BALANCE.assistedSecondsPerSection : BALANCE.secondsPerSection;
}

function respawn(state: BalanceState) {
  state.progress = state.checkpoint;
  state.tilt = state.velocity = state.speed = state.phase = state.sectionTime = 0;
  state.started = false;
  state.recovery = 0.9;
}

// Small fixed substeps keep the same rope behaviour at 30, 60 and 120 fps.
export function advanceBalance(
  state: BalanceState,
  input: BalanceInput,
  delta: number,
  assistance = false,
): BalanceEvent {
  if (state.finished || delta <= 0) return null;
  const frames = Math.max(1, Math.ceil(delta * 120)),
    dt = delta / frames;
  const forward = Math.max(-1, Math.min(1, input.forward));
  const steer = Math.max(-1, Math.min(1, input.steer));
  for (let frame = 0; frame < frames; frame++) {
    if (state.everStarted) state.elapsed += dt;
    if (state.recovery > 0) {
      state.recovery = Math.max(0, state.recovery - dt);
      continue;
    }
    if (!state.started) {
      if (forward <= 0.08) continue;
      state.started = state.everStarted = true;
    }
    state.phase += dt;
    state.sectionTime += dt;
    const targetSpeed =
      forward >= 0
        ? forward * (input.sprint ? BALANCE.sprintSpeed : BALANCE.walkSpeed)
        : forward * 22;
    const change = targetSpeed - state.speed;
    state.speed +=
      Math.sign(change) *
      Math.min(Math.abs(change), (Math.abs(targetSpeed) > Math.abs(state.speed) ? 80 : 130) * dt);
    state.progress = Math.max(
      state.checkpoint,
      Math.min(1, state.progress + (state.speed / BALANCE.distance) * dt),
    );
    // These safe areas match the visible start, middle and finish platforms.
    const onPlatform =
      state.progress < 0.055 ||
      Math.abs(state.progress - 0.5) < 0.055 ||
      state.progress >= BALANCE.finishProgress;
    if (onPlatform) {
      state.tilt = state.velocity = 0;
    } else {
      const walking = Math.abs(state.speed) / BALANCE.walkSpeed;
      const loose = isLooseRope(state.progress) ? 1.7 : 1;
      const weather = balanceWeather(state.phase).force * (assistance ? 0.62 : 1);
      const steps =
        (Math.sin((state.progress * BALANCE.distance) / 16) * 0.5 +
          Math.sin((state.progress * BALANCE.distance) / 9 + 0.8) * 0.16) *
        walking;
      const acceleration =
        steer * 4.5 + state.tilt * 2.8 + (weather * (0.35 + walking * 0.95) + steps) * loose;
      state.velocity = (state.velocity + acceleration * dt) * Math.exp(-1.6 * dt);
      state.tilt += state.velocity * dt;
    }
    if (Math.abs(state.tilt) > balanceLimit(assistance)) {
      state.falls++;
      respawn(state);
      return 'fall';
    }
    if (state.checkpoint === 0 && state.progress >= 0.5) {
      state.checkpoint = 0.5;
      respawn(state);
      state.recovery = 0.5;
      return 'checkpoint';
    }
    // Arrival on the visible landing deck wins before the section timer can respawn us.
    if (state.progress >= BALANCE.finishProgress) {
      state.progress = 1;
      state.finished = true;
      return 'complete';
    }
    if (state.sectionTime >= balanceTimeLimit(assistance)) {
      state.falls++;
      respawn(state);
      return 'timeout';
    }
  }
  return null;
}
