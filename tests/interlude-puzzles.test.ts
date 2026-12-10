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

test('the reference warehouse has a complete seven-crate baseline route', () => {
  const state = freshWarehouse();
  assert.equal(state.crates.length, 7);
  assert.equal(warehouseGoals.length, 7);
  assert.ok(WAREHOUSE_SOLUTION.length === 65);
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
  state.player = 2 * WAREHOUSE_BOARD[0].length + 1;
  let before = structuredClone(state);
  assert.equal(moveWarehouse(state, -1, 0), 'wall');
  assert.deepEqual(state, before);
  assert.equal(moveWarehouse(state, 1, 1), 'wall');
  assert.deepEqual(state, before);
  state.player = 6 * 8 + 2;
  state.crates = [...freshWarehouse().crates];
  before = structuredClone(state);
  assert.equal(moveWarehouse(state, 1, 0), 'wall');
  assert.deepEqual(state, before);
});

test('warehouse rescue pull is one-use and ordinary undo can restore its snapshot', () => {
  const state = freshWarehouse();
  state.player = 7 * 8 + 3;
  state.crates = [7 * 8 + 2, ...freshWarehouse().crates.slice(1)];
  const before = structuredClone(state);
  assert.equal(moveWarehouse(state, 1, 0, true), 'pull');
  assert.equal(state.crates.includes(7 * 8 + 3), true);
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
  assert.equal(warehouseDeadCorner(1 * 8 + 5), true);
  for (const goal of warehouseGoals) assert.equal(warehouseDeadCorner(goal), false);
});
