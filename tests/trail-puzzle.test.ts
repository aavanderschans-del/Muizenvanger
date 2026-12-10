import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TRAIL_SIZE,
  TRAIL_PAIRS,
  TRAIL_SOLUTION,
  freshTrail,
  moveTrail,
  trailWon,
  trailConnected,
  cloneTrail,
  applyTrailHelp,
  countTrailSolutions,
} from '../src/trail-puzzle.ts';

test('het spoorbord heeft precies één volledige oplossing', () => {
  assert.equal(countTrailSolutions(), 1);
  assert.equal(new Set(TRAIL_SOLUTION.flat()).size, TRAIL_SIZE ** 2);
});
test('alle vijf sporen kunnen met gewone vak-voor-vak invoer worden gelegd', () => {
  const state = freshTrail();
  for (const [pair, path] of TRAIL_SOLUTION.entries()) {
    assert.equal(moveTrail(state, path[0]), 'start');
    for (const cell of path.slice(1)) assert.notEqual(moveTrail(state, cell), 'blocked');
    assert.equal(trailConnected(state.paths[pair], pair), true);
  }
  assert.equal(trailWon(state), true);
});
test('rechte verbindingen zonder volledige bedekking winnen niet', () => {
  const state = freshTrail();
  state.paths = TRAIL_SOLUTION.map((path) => [...path]);
  state.paths[3] = [...TRAIL_PAIRS[3].ends];
  assert.equal(trailConnected(state.paths[3], 3), true);
  assert.equal(trailWon(state), false);
});
test('springen, kruisen en buiten het bord tekenen verandert geen geldig spoor', () => {
  const state = freshTrail();
  moveTrail(state, 4);
  moveTrail(state, 5);
  const before = cloneTrail(state);
  for (const cell of [-1, 36, 1.5, 20]) {
    assert.equal(moveTrail(state, cell), 'blocked');
    assert.deepEqual(state, before);
  }
  moveTrail(state, 9);
  moveTrail(state, 3);
  moveTrail(state, 2);
  moveTrail(state, 8);
  moveTrail(state, 4);
  assert.equal(moveTrail(state, 3), 'blocked');
});
test('een oud vak aantikken trekt het actieve spoor terug; een eindpunt begint opnieuw', () => {
  const state = freshTrail();
  moveTrail(state, 4);
  moveTrail(state, 5);
  moveTrail(state, 11);
  assert.equal(moveTrail(state, 5), 'trim');
  assert.deepEqual(state.paths[0], [4, 5]);
  assert.equal(moveTrail(state, 23), 'start');
  assert.deepEqual(state.paths[0], [23]);
});
test('betaalde hulp zet één goed spoor vast en laat vier beslissingen over', () => {
  const state = freshTrail(true);
  assert.deepEqual(state.paths[0], TRAIL_SOLUTION[0]);
  assert.equal(trailWon(state), false);
  assert.equal(moveTrail(state, 4, true), 'blocked');
  for (const path of TRAIL_SOLUTION.slice(1))
    for (const cell of path) assert.notEqual(moveTrail(state, cell, true), 'blocked');
  assert.equal(trailWon(state), true);
});
test('hulp verwijdert alleen conflicterende sporen en momentopnamen blijven onafhankelijk', () => {
  const state = freshTrail();
  moveTrail(state, 9);
  moveTrail(state, 10);
  moveTrail(state, 11);
  const before = cloneTrail(state);
  applyTrailHelp(state);
  assert.deepEqual(state.paths[3], []);
  assert.deepEqual(before.paths[3], [9, 10, 11]);
  assert.deepEqual(state.paths[0], TRAIL_SOLUTION[0]);
});

test('hulp kan het laatste ontbrekende spoor direct afmaken', () => {
  const state = freshTrail();
  state.paths = TRAIL_SOLUTION.map((path, index) => (index ? [...path] : []));
  assert.equal(trailWon(state), false);
  applyTrailHelp(state);
  assert.equal(trailWon(state), true);
});
