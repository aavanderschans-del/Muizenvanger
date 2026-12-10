export const TRAIL_SIZE = 6;
export const TRAIL_HINT =
  'Rechtstreeks verbinden is niet altijd goed: ook de lege vakken moeten in een spoor passen. Kijk eerst welke randvakken maar één uitweg hebben.';
export const TRAIL_AID =
  'Het pootspoor wordt volledig goed ingevuld en vastgezet. De andere vier sporen blijven aan jou.';
export const TRAIL_SOLUTION: readonly (readonly number[])[] = [
  [4, 5, 11, 10, 16, 17, 23],
  [29, 35, 34, 33, 32, 31, 30, 24],
  [25, 26, 27, 28, 22, 21, 15],
  [9, 3, 2, 8],
  [14, 20, 19, 18, 12, 13, 7, 6, 0, 1],
];
export const TRAIL_PAIRS = [
  { name: 'Poot', icon: 'paw', color: '#b4693f', ends: [4, 23] },
  { name: 'Vlag', icon: 'flag', color: '#4d806a', ends: [29, 24] },
  { name: 'Ster', icon: 'sparkle', color: '#8a6da8', ends: [25, 15] },
  { name: 'Klok', icon: 'clock', color: '#467d9a', ends: [9, 8] },
  { name: 'Boek', icon: 'book', color: '#a47a2c', ends: [14, 1] },
] as const;
export interface TrailState {
  paths: number[][];
  selected: number | null;
}
export function cloneTrail(state: TrailState): TrailState {
  return { paths: state.paths.map((path) => [...path]), selected: state.selected };
}
export function freshTrail(helped = false): TrailState {
  const state: TrailState = { paths: TRAIL_PAIRS.map(() => []), selected: null };
  if (helped) applyTrailHelp(state);
  return state;
}
export function trailAdjacent(a: number, b: number) {
  return (
    Number.isInteger(a) &&
    Number.isInteger(b) &&
    a >= 0 &&
    b >= 0 &&
    a < TRAIL_SIZE ** 2 &&
    b < TRAIL_SIZE ** 2 &&
    Math.abs((a % TRAIL_SIZE) - (b % TRAIL_SIZE)) +
      Math.abs(Math.floor(a / TRAIL_SIZE) - Math.floor(b / TRAIL_SIZE)) ===
      1
  );
}
export function trailOwner(state: TrailState, cell: number) {
  return state.paths.findIndex((path) => path.includes(cell));
}
export function trailConnected(path: readonly number[], pair: number) {
  const ends = TRAIL_PAIRS[pair]?.ends;
  return (
    !!ends &&
    path.length >= 2 &&
    ((path[0] === ends[0] && path.at(-1) === ends[1]) ||
      (path[0] === ends[1] && path.at(-1) === ends[0]))
  );
}
export function trailWon(state: TrailState) {
  if (state.paths.length !== TRAIL_PAIRS.length) return false;
  const used = new Set<number>();
  for (const [pair, path] of state.paths.entries()) {
    if (!trailConnected(path, pair)) return false;
    for (const [index, cell] of path.entries()) {
      if (!Number.isInteger(cell) || cell < 0 || cell >= TRAIL_SIZE ** 2 || used.has(cell))
        return false;
      if (index && !trailAdjacent(path[index - 1], cell)) return false;
      if (
        TRAIL_PAIRS.some(
          (other, otherPair) => otherPair !== pair && other.ends.some((end) => end === cell),
        )
      )
        return false;
      used.add(cell);
    }
  }
  return used.size === TRAIL_SIZE ** 2;
}
export function applyTrailHelp(state: TrailState) {
  const fixed = new Set(TRAIL_SOLUTION[0]);
  state.paths = state.paths.map((path, index) =>
    index === 0 ? [...TRAIL_SOLUTION[0]] : path.some((cell) => fixed.has(cell)) ? [] : path,
  );
  if (state.selected === 0 || (state.selected !== null && !state.paths[state.selected].length))
    state.selected = null;
}
export type TrailMove = 'start' | 'extend' | 'trim' | 'connected' | 'blocked' | 'win';
export function moveTrail(state: TrailState, cell: number, helped = false): TrailMove {
  if (!Number.isInteger(cell) || cell < 0 || cell >= TRAIL_SIZE ** 2) return 'blocked';
  const endpoint = TRAIL_PAIRS.findIndex((pair) => pair.ends.some((end) => end === cell));
  const pair = state.selected;
  if (
    endpoint >= 0 &&
    (pair !== endpoint || !trailAdjacent(state.paths[pair].at(-1) ?? -1, cell))
  ) {
    if (helped && endpoint === 0) return 'blocked';
    state.paths[endpoint] = [cell];
    state.selected = endpoint;
    return 'start';
  }
  if (pair === null || (helped && pair === 0)) return 'blocked';
  const path = state.paths[pair],
    index = path.indexOf(cell);
  if (index >= 0) {
    if (index === path.length - 1) return 'blocked';
    path.splice(index + 1);
    return 'trim';
  }
  if (
    trailOwner(state, cell) >= 0 ||
    (endpoint >= 0 && endpoint !== pair) ||
    !trailAdjacent(path.at(-1) ?? -1, cell)
  )
    return 'blocked';
  path.push(cell);
  if (endpoint === pair) {
    state.selected = null;
    return trailWon(state) ? 'win' : 'connected';
  }
  return 'extend';
}

/** Complete full-cover search, used by tests to prove that the authored board is unique. */
export function countTrailSolutions(limit = 2) {
  const count = TRAIL_SIZE ** 2;
  const owner = Array<number>(count).fill(-1);
  const endpoints = Array<number>(count).fill(-1);
  TRAIL_PAIRS.forEach((pair, index) =>
    pair.ends.forEach((cell) => {
      endpoints[cell] = index;
    }),
  );
  const neighbours = Array.from({ length: count }, (_, cell) =>
    [cell - TRAIL_SIZE, cell + TRAIL_SIZE, cell - 1, cell + 1].filter((next) =>
      trailAdjacent(cell, next),
    ),
  );
  let solutions = 0;
  const viable = () => {
    const seen = new Set<number>();
    for (let cell = 0; cell < count; cell++) {
      if (owner[cell] >= 0) continue;
      if (endpoints[cell] < 0 && neighbours[cell].filter((next) => owner[next] < 0).length < 2)
        return false;
      if (seen.has(cell)) continue;
      const queue = [cell];
      seen.add(cell);
      let openEnds = 0;
      for (let at = 0; at < queue.length; at++) {
        const here = queue[at];
        if (endpoints[here] >= 0) openEnds++;
        for (const next of neighbours[here])
          if (owner[next] < 0 && !seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
      }
      if (openEnds < 2) return false;
    }
    return true;
  };
  const solve = (pair: number) => {
    if (solutions >= limit) return;
    if (pair === TRAIL_PAIRS.length) {
      if (owner.every((value) => value >= 0)) solutions++;
      return;
    }
    const [start, target] = TRAIL_PAIRS[pair].ends;
    owner[start] = pair;
    const walk = (cell: number) => {
      if (solutions >= limit) return;
      if (cell === target) {
        if (viable()) solve(pair + 1);
        return;
      }
      for (const next of neighbours[cell])
        if (owner[next] < 0 && (endpoints[next] < 0 || next === target)) {
          owner[next] = pair;
          walk(next);
          owner[next] = -1;
        }
    };
    walk(start);
    owner[start] = -1;
  };
  solve(0);
  return solutions;
}
