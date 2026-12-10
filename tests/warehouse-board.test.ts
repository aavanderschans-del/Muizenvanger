import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WAREHOUSE_BOARD, WAREHOUSE_SOLUTION } from '../src/warehouse-board.ts';

const width = WAREHOUSE_BOARD[0].length;
function coordinates(symbol: string) {
  return WAREHOUSE_BOARD.flatMap((row, y) =>
    [...row].flatMap((cell, x) => (cell === symbol ? [[x, y]] : [])),
  );
}

test('the reference keeps every wall, goal, crate and player tile in its exact place', () => {
  assert.equal(WAREHOUSE_BOARD.length, 9);
  assert.ok(WAREHOUSE_BOARD.every((row) => row.length === 8));
  assert.deepEqual(coordinates('@'), [[2, 2]]);
  assert.deepEqual(coordinates('$'), [
    [3, 2],
    [4, 3],
    [4, 4],
    [1, 6],
    [3, 6],
    [4, 6],
    [5, 6],
  ]);
  assert.deepEqual(coordinates('.'), [
    [1, 2],
    [5, 3],
    [1, 4],
    [4, 5],
    [6, 6],
    [1, 7],
    [4, 7],
  ]);
  assert.deepEqual(coordinates('_'), [
    [0, 0],
    [1, 0],
    [7, 0],
    [7, 1],
    [7, 2],
    [7, 3],
    [7, 4],
  ]);
  assert.deepEqual(
    WAREHOUSE_BOARD.map((row) => row.replace(/[.@$]/g, ' ')),
    [
      '__#####_',
      '###   #_',
      '#     #_',
      '###   #_',
      '# ##  #_',
      '# #   ##',
      '#      #',
      '#      #',
      '########',
    ],
  );
});

test('the exact reference has a complete ordinary-push solution without help', () => {
  const cells = WAREHOUSE_BOARD.join('');
  let player = cells.indexOf('@');
  const crates = new Set([...cells].flatMap((c, i) => (c === '$' ? [i] : [])));
  const goals = new Set([...cells].flatMap((c, i) => (c === '.' ? [i] : [])));
  const vectors: Record<string, number> = { U: -width, R: 1, D: width, L: -1 };
  const floor = (position: number) => {
    const tile = cells[position];
    return tile !== undefined && tile !== '#' && tile !== '_';
  };
  let pushes = 0;
  for (const [index, letter] of [...WAREHOUSE_SOLUTION].entries()) {
    const delta = vectors[letter];
    assert.ok(delta !== undefined, `unknown move ${letter}`);
    const target = player + delta;
    assert.ok(floor(target), `wall/void at step ${index + 1}`);
    if (crates.has(target)) {
      const beyond = target + delta;
      assert.ok(floor(beyond) && !crates.has(beyond), `blocked push at step ${index + 1}`);
      crates.delete(target);
      crates.add(beyond);
      pushes++;
    }
    player = target;
  }
  assert.equal(crates.size, 7);
  assert.equal(goals.size, 7);
  assert.ok([...crates].every((position) => goals.has(position)));
  assert.equal(WAREHOUSE_SOLUTION.length, 65);
  assert.equal(pushes, 17);
});
