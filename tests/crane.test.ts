import test from 'node:test';
import assert from 'node:assert/strict';
import { CRANE, createCraneState, advanceCrane, craneHook, craneDock } from '../src/crane.ts';

/** A reactive hoist operator raises the load, crosses above the stacks, then brakes to dock. */
function operate(helped: boolean, fps = 60, keyboard = false) {
  const state = createCraneState();
  let stage = 'source',
    delivered = 0;
  const events: string[] = [];
  for (let frame = 0; frame < fps * 220 && !state.finished; frame++) {
    const hook = craneHook(state),
      dock = craneDock(state);
    if (!state.attached) stage = 'source';
    else if (stage === 'source') stage = 'raise';
    if (stage === 'raise' && hook.y < 315) stage = 'cross';
    if (
      stage === 'cross' &&
      Math.abs(hook.x - dock.x) < 20 &&
      Math.abs(hook.vx - dock.velocity) < 28
    )
      stage = 'lower';
    const x = stage === 'source' ? CRANE.source.x : stage === 'raise' ? state.trolley : dock.x;
    const y =
      stage === 'source'
        ? CRANE.source.y - CRANE.cargoHalf
        : stage === 'lower'
          ? dock.y - CRANE.cargoHalf - 3
          : 285;
    const vx = stage === 'lower' || stage === 'cross' ? dock.velocity : 0;
    let horizontal = Math.max(-1, Math.min(1, (vx + (x - hook.x) * 1.6 - hook.vx * 0.6) / 180));
    let vertical = Math.max(-1, Math.min(1, ((y - hook.y) * 1.5 - hook.vy * 0.5) / 120));
    if (keyboard) {
      horizontal = Math.abs(horizontal) > 0.1 ? Math.sign(horizontal) : 0;
      vertical = Math.abs(vertical) > 0.1 ? Math.sign(vertical) : 0;
    }
    const length = Math.max(1, Math.hypot(horizontal, vertical));
    const interact = !state.attached
      ? Math.hypot(hook.x - x, hook.y - y) < 20 && Math.hypot(hook.vx, hook.vy) < 30
      : stage === 'lower' &&
        Math.abs(hook.x - dock.x) < 14 &&
        Math.abs(hook.y - y) < 9 &&
        Math.hypot(hook.vx - dock.velocity, hook.vy) < 32;
    const event = advanceCrane(
      state,
      { horizontal: horizontal / length, vertical: vertical / length, interact },
      1 / fps,
      helped,
    );
    if (event) events.push(event);
    if (state.delivered !== delivered) {
      delivered = state.delivered;
      stage = 'source';
    }
  }
  return { state, events };
}

test('idle cannot pick up cargo or complete the crane', () => {
  const state = createCraneState();
  for (let i = 0; i < 60 * 90; i++)
    advanceCrane(state, { horizontal: 0, vertical: 0, interact: false }, 1 / 60);
  assert.equal(state.attached, false);
  assert.equal(state.delivered, 0);
  assert.equal(state.finished, false);
});

test('discrete WASD inputs can deliver all cargo at 30 fps without paid help', () => {
  const { state } = operate(false, 30, true);
  assert.equal(state.finished, true, JSON.stringify(state));
  assert.equal(state.failures, 0);
});

for (const helped of [false, true])
  test(`four deliveries are possible using ordinary hoist inputs ${helped ? 'with paid help' : 'without help'}`, () => {
    const { state, events } = operate(helped);
    assert.equal(state.finished, true, JSON.stringify(state));
    assert.equal(state.failures, 0);
    assert.equal(events.filter((event) => event === 'pickup').length, 4);
    assert.equal(events.filter((event) => event === 'delivery').length, 3);
    assert.equal(events.at(-1), 'complete');
  });

test('unsafe release loses a life and three mistakes restart only the current cargo', () => {
  const state = createCraneState();
  state.delivered = 2;
  for (let mistake = 0; mistake < 3; mistake++) {
    state.attached = true;
    state.recovery = 0;
    const event = advanceCrane(state, { horizontal: 0, vertical: 0, interact: true }, 1 / 60);
    assert.equal(event, mistake === 2 ? 'retry' : 'broken');
    assert.equal(state.attached, false);
    assert.equal(state.delivered, 2);
  }
  assert.equal(state.health, 3);
  assert.equal(state.failures, 3);
});

test('an attached load physically collides with stacks before a release', () => {
  const state = createCraneState();
  Object.assign(state, { attached: true, trolley: 600, length: 460 });
  assert.equal(
    advanceCrane(state, { horizontal: 0, vertical: 0, interact: false }, 1 / 60),
    'broken',
  );
  assert.equal(state.delivered, 0);
});

test('a fast downward impact shatters cargo, even above the correct dock', () => {
  const state = createCraneState(),
    dock = craneDock(state);
  Object.assign(state, {
    attached: true,
    trolley: dock.x,
    length: dock.y - CRANE.cargoHalf - CRANE.anchorY - 0.1,
    hoistVelocity: 120,
  });
  assert.equal(
    advanceCrane(state, { horizontal: 0, vertical: 1, interact: false }, 1 / 60),
    'broken',
  );
});

test('paid help expands the delivery margin and reduces swing under the same controls', () => {
  const normal = createCraneState(),
    helped = createCraneState();
  const dock = craneDock(normal);
  for (const state of [normal, helped])
    Object.assign(state, {
      attached: true,
      trolley: dock.x + 37,
      length: dock.y - CRANE.cargoHalf - CRANE.anchorY,
    });
  assert.equal(
    advanceCrane(normal, { horizontal: 0, vertical: 0, interact: true }, 1 / 120),
    'broken',
  );
  assert.equal(
    advanceCrane(helped, { horizontal: 0, vertical: 0, interact: true }, 1 / 120, true),
    'delivery',
  );
  const states = [createCraneState(), createCraneState()];
  for (let frame = 0; frame < 120 * 2; frame++)
    for (const [index, state] of states.entries())
      advanceCrane(
        state,
        { horizontal: 0.6, vertical: 0.3, interact: false },
        1 / 120,
        index === 1,
      );
  assert.ok(Math.abs(states[1].angle) < Math.abs(states[0].angle));
});

test('fixed substeps give the same hoist motion at 30, 60 and 120 fps', () => {
  const states = [30, 60, 120].map((fps) => {
    const state = createCraneState();
    for (let i = 0; i < fps * 3; i++)
      advanceCrane(state, { horizontal: 0.6, vertical: 0.4, interact: false }, 1 / fps);
    return state;
  });
  for (const state of states.slice(1))
    for (const key of ['trolley', 'length', 'angle', 'angularVelocity'] as const)
      assert.ok(Math.abs(state[key] - states[0][key]) < 0.00001, key);
});
