import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIRROR_BOARD,
  MIRROR_SOLUTION,
  freshMirrors,
  traceMirrors,
  WAREHOUSE_BOARD,
  WAREHOUSE_SOLUTION,
  freshWarehouse,
  moveWarehouse,
  warehouseWon,
  warehouseDeadCorner,
  warehouseFloor,
  warehouseGoals,
  FACTORY_SOLUTION,
  freshFactorySettings,
  planFactory,
  freshFactoryCycle,
  startFactoryCycle,
  advanceFactoryCycle,
  activateFactory,
  factoryWindow,
  type MirrorOrientation,
} from '../src/interlude-puzzles.ts';

const vectors = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;

test('seven relevant mirrors must all agree; the two decoys cannot replace the route', () => {
  assert.equal(traceMirrors(freshMirrors()).won, false);
  const correct = traceMirrors(MIRROR_SOLUTION);
  assert.equal(correct.won, true);
  assert.deepEqual(correct.lit, [0, 1, 2]);
  assert.ok(correct.path.length > 30);
  let wins = 0;
  for (let mask = 0; mask < 2 ** MIRROR_BOARD.mirrors.length; mask++) {
    const orientations: MirrorOrientation[] = MIRROR_BOARD.mirrors.map((_, i) =>
      mask & (1 << i) ? '/' : '\\',
    );
    const result = traceMirrors(orientations);
    if (result.won) wins++;
    if (result.alarm) assert.equal(result.won, false);
  }
  assert.equal(wins, 4, 'only the two irrelevant mirrors may vary');
  for (let i = 0; i < 7; i++) {
    const wrong = [...MIRROR_SOLUTION];
    wrong[i] = wrong[i] === '/' ? '\\' : '/';
    assert.equal(traceMirrors(wrong).won, false);
  }
});

test('mirror help corrects two turns but still leaves five required decisions', () => {
  const helped = freshMirrors();
  helped.splice(0, 2, ...MIRROR_SOLUTION.slice(0, 2));
  assert.equal(traceMirrors(helped).won, false);
  assert.equal(traceMirrors([]).won, false);
});

test('four-crate warehouse has a complete baseline route through the divider', () => {
  const state = freshWarehouse();
  assert.equal(state.crates.length, 4);
  assert.equal(warehouseGoals.length, 4);
  assert.ok(WAREHOUSE_SOLUTION.length >= 35);
  assert.equal(warehouseWon(state), false);
  for (const step of WAREHOUSE_SOLUTION) {
    const [dx, dy] = vectors[step as keyof typeof vectors];
    assert.notEqual(moveWarehouse(state, dx, dy), 'wall', `illegal step ${state.moves + 1}`);
  }
  assert.equal(warehouseWon(state), true);
  assert.equal(state.pushes, 17);
  assert.equal(state.pullUsed, false, 'baseline proof cannot use paid help');
  assert.equal(state.moves, WAREHOUSE_SOLUTION.length);
});

test('warehouse rejects walls, invalid input and blocked double pushes without mutating state', () => {
  const state = freshWarehouse();
  state.player = WAREHOUSE_BOARD[0].length + 1;
  let before = structuredClone(state);
  assert.equal(moveWarehouse(state, -1, 0), 'wall');
  assert.deepEqual(state, before);
  assert.equal(moveWarehouse(state, 1, 1), 'wall');
  assert.deepEqual(state, before);
  state.player = 4 * 8 + 2;
  state.crates = [4 * 8 + 3, 4 * 8 + 4, 5 * 8 + 3, 5 * 8 + 4];
  before = structuredClone(state);
  assert.equal(moveWarehouse(state, 1, 0), 'wall');
  assert.deepEqual(state, before);
});

test('warehouse rescue pull is one-use and ordinary undo can restore its snapshot', () => {
  const state = freshWarehouse();
  state.player = 5 * 8 + 3;
  state.crates = [5 * 8 + 2, 2 * 8 + 5, 3 * 8 + 4, 4 * 8 + 5];
  const before = structuredClone(state);
  assert.equal(moveWarehouse(state, 1, 0, true), 'pull');
  assert.equal(state.crates.includes(5 * 8 + 3), true);
  assert.equal(state.pullUsed, true);
  const after = structuredClone(state);
  assert.equal(moveWarehouse(state, 1, 0, true), 'wall');
  assert.deepEqual(state, after);
  Object.assign(state, before);
  assert.equal(state.pullUsed, false);
});

test('warehouse warns about actual floor corners, never goals or walls', () => {
  assert.equal(warehouseFloor(-1), false);
  assert.equal(warehouseFloor(0), false);
  assert.equal(warehouseDeadCorner(0), false);
  assert.equal(warehouseDeadCorner(9), true);
  for (const goal of warehouseGoals) assert.equal(warehouseDeadCorner(goal), false);
});

test('factory has exactly one route and clock plan among all 4096 settings', () => {
  assert.equal(planFactory(freshFactorySettings()).valid, false);
  const solution = planFactory(FACTORY_SOLUTION);
  assert.equal(solution.valid, true);
  assert.equal(solution.ticks, 18);
  let winners = 0;
  const directions = ['N', 'E', 'S', 'W'] as const;
  for (let code = 0; code < 4096; code++) {
    let n = code;
    const next = () => {
      const digit = n % 4;
      n = Math.floor(n / 4);
      return digit;
    };
    const settings = {
      directions: [directions[next()], directions[next()], directions[next()]],
      delays: [next(), next(), next()],
    };
    if (planFactory(settings).valid) winners++;
  }
  assert.equal(winners, 1);
  const malformed = structuredClone(FACTORY_SOLUTION);
  malformed.delays[0] = NaN;
  assert.equal(planFactory(malformed).valid, false);
});

test('factory early, late and missed inputs fail the current cycle without losing earlier successes', () => {
  const state = freshFactoryCycle();
  assert.equal(startFactoryCycle(state, freshFactorySettings()), false);
  assert.equal(startFactoryCycle(state, FACTORY_SOLUTION), true);
  assert.equal(startFactoryCycle(state, FACTORY_SOLUTION), false, 'cannot reset a running timer');
  advanceFactoryCycle(state, 1);
  assert.equal(activateFactory(state), false);
  assert.equal(state.status, 'miss');
  assert.equal(startFactoryCycle(state, FACTORY_SOLUTION), true);
  advanceFactoryCycle(state, factoryWindow(state).center);
  assert.equal(activateFactory(state), true);
  assert.equal(state.successes, 1);
  assert.equal(startFactoryCycle(state, FACTORY_SOLUTION), true);
  advanceFactoryCycle(state, 4);
  assert.equal(state.status, 'miss');
  assert.equal(state.successes, 1);
  for (let i = 1; i < 3; i++) {
    assert.equal(startFactoryCycle(state, FACTORY_SOLUTION), true);
    advanceFactoryCycle(state, factoryWindow(state).center);
    assert.equal(activateFactory(state), true);
  }
  assert.equal(state.status, 'won');
  assert.equal(state.successes, 3);
  assert.equal(startFactoryCycle(state, FACTORY_SOLUTION), false);
  assert.equal(activateFactory(state), false);
});

test('factory help widens a 180 ms window to 480 ms but keeps its timing requirement', () => {
  const state = freshFactoryCycle();
  assert.equal(factoryWindow(state).radius, 0.09);
  assert.equal(factoryWindow(state, true).radius, 0.24);
  startFactoryCycle(state, FACTORY_SOLUTION);
  advanceFactoryCycle(state, factoryWindow(state).center + 0.15, true);
  assert.equal(activateFactory(state, true), true);
  startFactoryCycle(state, FACTORY_SOLUTION);
  advanceFactoryCycle(state, NaN, true);
  advanceFactoryCycle(state, -2, true);
  assert.equal(state.elapsed, 0);
  advanceFactoryCycle(state, factoryWindow(state, true).center + 0.3, true);
  assert.equal(activateFactory(state, true), false);
});
