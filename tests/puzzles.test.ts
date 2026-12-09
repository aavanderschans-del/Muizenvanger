import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PUZZLES,
  MAZE,
  freshMaze,
  mazePatrols,
  mazeGateOpen,
  mazeStateKey,
  solveMaze,
  MAZE_PERIOD,
  moveMaze,
  matchesPuzzle,
} from '../src/puzzles.ts';

const permutations = (items: string[]): string[][] =>
  items.length
    ? items.flatMap((item, index) =>
        permutations(items.filter((_, other) => other !== index)).map((rest) => [item, ...rest]),
      )
    : [[]];

test('de laadlijst heeft precies één oplossing volgens alle vier geschreven aanwijzingen', () => {
  const answers = permutations(PUZZLES[11].choices).filter((order) => {
    const rope = order.indexOf('Touw');
    return (
      (rope === 0 || rope === order.length - 1) &&
      order.indexOf('Citroenen') === order.indexOf('Vis') + 1 &&
      Math.abs(rope - order.indexOf('Citroenen')) === 2 &&
      order.at(-1) === 'Lampen'
    );
  });
  assert.deepEqual(answers, [PUZZLES[11].answer]);
});

test('het muizenalfabet vertaalt de poorttekst inclusief de herhaalde letter', () => {
  const alphabet: Record<string, string> = { '▲': 'P', '●': 'O', '■': 'R', '◆': 'T' };
  const decoded = ['▲', '●', '●', '■', '◆'].map((symbol) => alphabet[symbol]);
  assert.deepEqual(decoded, PUZZLES[15].answer);
  assert.equal(matchesPuzzle(15, decoded), true);
  assert.equal(matchesPuzzle(15, ['P', 'O', 'R', 'T']), false);
});

test('precies één ware uitspraak wijst uitsluitend Dorus aan als Sjors', () => {
  const answers = PUZZLES[17].choices.filter((suspect) => {
    const statements = [suspect !== 'Bram', suspect === 'Bram', suspect !== 'Dorus'];
    return statements.filter(Boolean).length === 1;
  });
  assert.deepEqual(answers, PUZZLES[17].answer);
});

test('de vijf schakelaarregels bepalen precies één volledige volgorde', () => {
  const answers = permutations(PUZZLES[21].choices).filter((order) => {
    const paw = order.indexOf('Poot');
    const star = order.indexOf('Ster');
    const anchor = order.indexOf('Anker');
    return (
      order[0] === 'Blad' &&
      paw === order.indexOf('Blad') + 1 &&
      order.indexOf('Sleutel') === anchor + 1 &&
      order.at(-1) === 'Sleutel' &&
      star > paw &&
      star < anchor
    );
  });
  assert.deepEqual(answers, [PUZZLES[21].answer]);
});

test('de zes finaleaanwijzingen laten precies één medaillonvolgorde toe', () => {
  const answers = permutations(PUZZLES[25].choices).filter((order) => {
    const harbour = order.indexOf('Haven');
    const woods = order.indexOf('Woud');
    const maze = order.indexOf('Labyrint');
    return (
      order[0] === 'Daken' &&
      order.at(-1) === 'Klok' &&
      woods === order.indexOf('Daken') + 1 &&
      maze === harbour + 1 &&
      order.indexOf('Vesting') === maze + 1 &&
      harbour > woods
    );
  });
  assert.deepEqual(answers, [PUZZLES[25].answer]);
});

test('elke puzzel weigert verkeerde, onvolledige, te lange en onbekende antwoorden', () => {
  for (const [idText, puzzle] of Object.entries(PUZZLES)) {
    const id = Number(idText);
    assert.equal(matchesPuzzle(id, puzzle.answer), true);
    assert.equal(matchesPuzzle(id, puzzle.answer.slice(1)), false);
    assert.equal(matchesPuzzle(id, [...puzzle.answer, puzzle.answer[0]]), false);
    assert.equal(
      matchesPuzzle(
        id,
        puzzle.answer.map(() => 'onbekend'),
      ),
      false,
    );
    const incorrect = [...puzzle.answer];
    incorrect[0] = puzzle.choices.find((choice) => choice !== incorrect[0])!;
    assert.equal(matchesPuzzle(id, incorrect), false);
  }
  assert.equal(matchesPuzzle(999, []), false);
  assert.equal(matchesPuzzle(NaN, []), false);
});

test('het uitgebreide doolhof vereist drie zegels, meerdere asstanden en minstens 90 beurten', () => {
  for (const helped of [false, true]) {
    const route = solveMaze(helped);
    assert.ok(route);
    assert.ok(route.length >= (helped ? 70 : 90));
    const state = freshMaze(),
      gears = new Set([state.gear]),
      seals = new Set<number>();
    for (const [index, [dx, dy]] of route.entries()) {
      const oldMice = mazePatrols(state.moves, helped);
      assert.equal(moveMaze(state, dx, dy, helped), index === route.length - 1 ? 'win' : 'move');
      assert.ok(
        ![...oldMice, ...mazePatrols(state.moves, helped)].some(
          ([x, y]) => x === state.x && y === state.y,
        ),
      );
      gears.add(state.gear);
      seals.add(state.seals);
    }
    assert.equal(state.seals, 7);
    assert.equal(MAZE[state.y][state.x], 'G');
    assert.ok(gears.size >= 3);
    assert.ok(seals.size >= 3);
  }
});
test('muren en ongeldige bewegingen verbruiken geen beurt, wachten wel', () => {
  const state = freshMaze();
  for (const [dx, dy] of [
    [-1, 0],
    [0, -1],
    [1, 1],
    [2, 0],
    [NaN, 0],
  ]) {
    assert.equal(moveMaze(state, dx, dy), 'wall');
    assert.deepEqual(state, freshMaze());
  }
  assert.equal(moveMaze(state, 0, 0), 'move');
  assert.equal(state.moves, 1);
  assert.equal(state.gear, 0);
});
test('alle tandwielen draaien dezelfde vier standen, hulp opent twee poorten maar houdt een muis', () => {
  const state = { ...freshMaze(), x: 6, y: 6 };
  for (let turn = 1; turn <= 4; turn++) {
    // Isolate axle mechanics away from the deliberately dangerous main corridor.
    state.x = 5;
    state.y = 1;
    assert.equal(moveMaze(state, 0, 1), 'move');
    assert.equal(state.gear, turn % 4);
    assert.equal(moveMaze(state, 0, 0), 'move');
    assert.equal(state.gear, turn % 4);
  }
  for (let gear = 0; gear < 4; gear++) {
    assert.equal([...'ABCD'].filter((c) => mazeGateOpen(c, gear)).length, 1);
    assert.equal([...'ABCD'].filter((c) => mazeGateOpen(c, gear, true)).length, 2);
  }
  assert.equal(mazePatrols(0).length, 2);
  assert.equal(mazePatrols(0, true).length, 1);
});
test('de uitgang weigert ontbrekende zegels en beide patrouilles vangen op huidig en volgend vak', () => {
  const locked = { ...freshMaze(), x: 13, y: 10 };
  assert.equal(moveMaze(locked, 0, 1), 'locked');
  assert.equal(locked.moves, 0);
  assert.equal(moveMaze({ ...freshMaze(), x: 3, y: 6 }, 1, 0), 'caught');
  assert.equal(moveMaze({ ...freshMaze(), x: 5, y: 5 }, 0, 1), 'caught');
  assert.equal(moveMaze({ ...freshMaze(), x: 10, y: 3 }, 0, 1), 'caught');
  assert.deepEqual(mazePatrols(0), mazePatrols(MAZE_PERIOD));
  assert.notEqual(mazeStateKey(freshMaze()), mazeStateKey({ ...freshMaze(), seals: 1 }));
  assert.notEqual(mazeStateKey(freshMaze()), mazeStateKey({ ...freshMaze(), gear: 1 }));
});
