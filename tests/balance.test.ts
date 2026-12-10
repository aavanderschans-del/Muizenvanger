import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceBalance,
  createBalanceState,
  balanceWeather,
  balanceTimeLimit,
  isLooseRope,
  BALANCE,
  type BalanceState,
} from '../src/balance.ts';

const step = 1 / 120;
function steering(state: BalanceState) {
  const walking = Math.abs(state.speed) / BALANCE.walkSpeed;
  const loose = isLooseRope(state.progress) ? 1.55 : 1;
  const steps =
    (Math.sin((state.progress * 850) / 16) * 0.5 +
      Math.sin((state.progress * 850) / 9 + 0.8) * 0.16) *
    walking;
  const force = balanceWeather(state.phase).force;
  const correction =
    (-state.tilt * 9 -
      state.velocity * 3 -
      force * (0.35 + walking * 0.95) * loose -
      steps * loose) /
    4.5;
  const steer = correction > 0.12 ? 1 : correction < -0.12 ? -1 : 0;
  const forward =
    Math.abs(state.tilt) > 0.25 || balanceWeather(state.phase).stage === 'gust' ? 0 : 1;
  const length = Math.hypot(forward, steer) || 1;
  return { forward: forward / length, steer: steer / length, sprint: false };
}
test('zonder vooruit te lopen kun je de waslijn niet winnen', () => {
  const state = createBalanceState();
  for (let i = 0; i < 120 * 60; i++)
    advanceBalance(state, { forward: 0, steer: 0, sprint: false }, step);
  assert.equal(state.progress, 0);
  assert.equal(state.finished, false);
});
test('alleen vooruit blijven lopen leidt tot vallen', () => {
  const state = createBalanceState();
  for (let i = 0; i < 120 * 8; i++)
    advanceBalance(state, { forward: 1, steer: 0, sprint: false }, step);
  assert.ok(state.falls > 0);
  assert.equal(state.finished, false);
});
test('lopen, remmen en bijsturen maakt beide helften zonder hulp haalbaar', () => {
  const state = createBalanceState();
  const events: string[] = [];
  for (let i = 0; i < 120 * 50 && !state.finished; i++) {
    const event = advanceBalance(state, steering(state), step);
    if (event) events.push(event);
  }
  assert.equal(state.finished, true);
  assert.equal(state.falls, 0);
  assert.deepEqual(events, ['checkpoint', 'complete']);
  assert.ok(state.elapsed >= BALANCE.distance / BALANCE.walkSpeed && state.elapsed < 40);
});
test('een val na het rustpunt behoudt de eerste helft', () => {
  const state = createBalanceState();
  Object.assign(state, {
    checkpoint: 0.5,
    progress: 0.75,
    tilt: 0.8,
    started: true,
    everStarted: true,
  });
  assert.equal(advanceBalance(state, { forward: 1, steer: 0, sprint: false }, step), 'fall');
  assert.equal(state.progress, 0.5);
  assert.equal(state.falls, 1);
  assert.equal(state.velocity, 0);
});
test('wachten na de eerste stap kost sectietijd en geeft een nieuwe poging', () => {
  const state = createBalanceState();
  Object.assign(state, { started: true, everStarted: true, progress: 0.001 });
  let timedOut = false;
  for (let i = 0; i < 120 * 21; i++)
    if (advanceBalance(state, { forward: 0, steer: 0, sprint: false }, step) === 'timeout')
      timedOut = true;
  assert.equal(timedOut, true);
  assert.equal(state.finished, false);
});
test('windstoten worden aangekondigd vóór de krachtige wind', () => {
  assert.equal(balanceWeather(5.2).stage, 'warning');
  assert.equal(balanceWeather(6.7).stage, 'gust');
  assert.equal(balanceWeather(5.2).direction, 'rechts');
  assert.equal(balanceWeather(15.2).direction, 'links');
});
test('dezelfde invoer geeft dezelfde uitkomst op verschillende framerates', () => {
  const states = [30, 60, 120].map((fps) => {
    const state = createBalanceState();
    for (let i = 0; i < fps; i++)
      advanceBalance(state, { forward: 1, steer: 0.1, sprint: false }, 1 / fps);
    return state;
  });
  for (const state of states.slice(1)) {
    assert.ok(Math.abs(state.progress - states[0].progress) < 0.00001);
    assert.ok(Math.abs(state.tilt - states[0].tilt) < 0.00001);
  }
});

test('lopen vergroot het gewiebel en sprinten vergroot het nog meer', () => {
  const states = [0, 48, 70].map((speed) => {
    const state = createBalanceState();
    Object.assign(state, { started: true, everStarted: true, progress: 0.3, phase: 0.7, speed });
    advanceBalance(state, { forward: speed ? 1 : 0, steer: 0, sprint: speed === 70 }, 0.1);
    return state;
  });
  assert.ok(Math.abs(states[1].tilt) > Math.abs(states[0].tilt));
  assert.ok(Math.abs(states[2].tilt) > Math.abs(states[1].tilt));
});

test('hulp geeft extra sectietijd zonder de normale tijdslimiet te versoepelen', () => {
  const normal = createBalanceState();
  const assisted = createBalanceState();
  for (const state of [normal, assisted])
    Object.assign(state, { started: true, everStarted: true, progress: 0.02 });
  let normalTimeout = false;
  for (let frame = 0; frame < 120 * (balanceTimeLimit(false) + 1); frame++) {
    if (advanceBalance(normal, { forward: 0, steer: 0, sprint: false }, step) === 'timeout')
      normalTimeout = true;
    advanceBalance(assisted, { forward: 0, steer: 0, sprint: false }, step, true);
  }
  assert.equal(normalTimeout, true);
  assert.equal(normal.falls, 1);
  assert.equal(assisted.falls, 0);
  assert.ok(assisted.sectionTime < balanceTimeLimit(true));
});

test('een verdiend rustpunt blijft behouden na een nieuwe fout en veilig wachten', () => {
  const state = createBalanceState();
  for (let frame = 0; frame < 120 * 30 && !state.checkpoint; frame++)
    advanceBalance(state, steering(state), step);
  assert.equal(state.checkpoint, 0.5);
  for (let frame = 0; frame < 120 * 3; frame++)
    advanceBalance(state, { forward: 0, steer: 0, sprint: false }, step);
  assert.equal(state.progress, 0.5);
  assert.equal(state.sectionTime, 0);
  for (let frame = 0; frame < 120 * 8 && !state.falls; frame++)
    advanceBalance(state, { forward: 1, steer: 1, sprint: true }, step);
  assert.equal(state.falls, 1);
  assert.equal(state.progress, 0.5);
  assert.equal(state.started, false);
});

for (const helped of [false, true]) {
  test(`de zichtbare eindsteiger wint voor de klok, ${helped ? 'met hulp' : 'zonder hulp'}`, () => {
    const state = createBalanceState();
    Object.assign(state, {
      checkpoint: 0.5,
      progress: BALANCE.finishProgress - 0.0001,
      speed: BALANCE.walkSpeed,
      sectionTime: balanceTimeLimit(helped) - 0.001,
      started: true,
      everStarted: true,
    });
    assert.equal(
      advanceBalance(state, { forward: 1, steer: 0, sprint: false }, step, helped),
      'complete',
    );
    assert.equal(state.finished, true);
    assert.equal(state.progress, 1);
    assert.equal(state.falls, 0);
    for (let frame = 0; frame < 3000; frame++)
      assert.equal(
        advanceBalance(state, { forward: 0, steer: 0, sprint: false }, step, helped),
        null,
      );
    assert.equal(state.progress, 1, 'a completed crossing can never respawn at the checkpoint');
  });
}

test('na een echte val vanaf het checkpoint blijft de tweede helft uit te spelen', () => {
  const state = createBalanceState();
  for (let i = 0; i < 120 * 40 && !state.checkpoint; i++)
    advanceBalance(state, steering(state), step);
  assert.equal(state.checkpoint, 0.5);
  Object.assign(state, { progress: 0.75, tilt: 1, started: true, recovery: 0 });
  assert.equal(advanceBalance(state, { forward: 0, steer: 0, sprint: false }, step), 'fall');
  const events: string[] = [];
  for (let i = 0; i < 120 * 40 && !state.finished; i++) {
    const event = advanceBalance(state, steering(state), step);
    if (event) events.push(event);
  }
  assert.equal(state.finished, true);
  assert.deepEqual(events, ['complete']);
});
