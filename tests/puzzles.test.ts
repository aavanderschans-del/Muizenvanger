import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PUZZLES,
  MAZE,
  freshMaze,
  mazePatrol,
  moveMaze,
  matchesPuzzle,
  type MazeState,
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

const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

function safeMazeRoute() {
  const queue: { state: MazeState; route: (readonly [number, number])[] }[] = [
    { state: freshMaze(), route: [] },
  ];
  const seen = new Set<string>();
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const { state, route } = queue[cursor];
    const key = `${state.x},${state.y},${state.lever},${state.moves % 8}`;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const [dx, dy] of directions) {
      const next = { ...state };
      const result = moveMaze(next, dx, dy);
      if (result === 'win') return [...route, [dx, dy] as const];
      if (result === 'move') queue.push({ state: next, route: [...route, [dx, dy] as const] });
    }
  }
  return undefined;
}

test('BFS vindt een veilige complete doolhofroute met hendel, poort en bewegende patrouille', () => {
  const route = safeMazeRoute();
  assert.ok(route, 'Geen veilige route naar de vlag gevonden');
  const state = freshMaze();
  const cells: string[] = [];
  for (const [index, [dx, dy]] of route.entries()) {
    const oldMouse = mazePatrol(state.moves);
    const result = moveMaze(state, dx, dy);
    assert.equal(result, index === route.length - 1 ? 'win' : 'move');
    assert.notDeepEqual([state.x, state.y], oldMouse);
    assert.notDeepEqual([state.x, state.y], mazePatrol(state.moves));
    cells.push(MAZE[state.y][state.x]);
  }
  assert.ok(cells.includes('L'));
  assert.ok(cells.includes('A'));
  assert.equal(cells.at(-1), 'G');
});

test('muren en ongeldige bewegingen verbruiken geen patrouillebeurt', () => {
  const state = freshMaze();
  for (const [dx, dy] of [
    [-1, 0],
    [0, -1],
    [1, 1],
    [2, 0],
    [0, 0],
  ]) {
    assert.equal(moveMaze(state, dx, dy), 'wall');
    assert.deepEqual(state, freshMaze());
  }
});

test('de hendel wisselt de poorten bij iedere nieuwe betreding', () => {
  const state: MazeState = { x: 1, y: 3, lever: false, moves: 0 };
  assert.equal(moveMaze(state, 0, 1), 'move');
  assert.equal(state.lever, true);
  assert.equal(moveMaze(state, 0, -1), 'move');
  assert.equal(moveMaze(state, 0, 1), 'move');
  assert.equal(state.lever, false);
  assert.equal(moveMaze({ x: 3, y: 2, lever: false, moves: 0 }, 0, 1), 'wall');
  assert.equal(moveMaze({ x: 3, y: 2, lever: true, moves: 0 }, 0, 1), 'move');
  assert.equal(moveMaze({ x: 5, y: 3, lever: true, moves: 0 }, 0, 1), 'wall');
  assert.equal(moveMaze({ x: 5, y: 3, lever: false, moves: 0 }, 0, 1), 'move');
});

test('de patrouille vangt op zowel haar huidige als volgende vak', () => {
  assert.deepEqual(mazePatrol(0), [3, 5]);
  assert.deepEqual(mazePatrol(1), [4, 5]);
  assert.deepEqual(mazePatrol(8), mazePatrol(0));
  assert.equal(moveMaze({ x: 2, y: 5, lever: false, moves: 0 }, 1, 0), 'caught');
  assert.equal(moveMaze({ x: 5, y: 5, lever: false, moves: 0 }, -1, 0), 'caught');
});
