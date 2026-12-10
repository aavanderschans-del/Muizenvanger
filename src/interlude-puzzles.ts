import { WAREHOUSE_BOARD, WAREHOUSE_SOLUTION } from './warehouse-board.ts';
import { TRAIL_HINT, TRAIL_AID } from './trail-puzzle.ts';
export { WAREHOUSE_BOARD, WAREHOUSE_SOLUTION };

export type InterludePuzzleId = 'mirrors' | 'warehouse' | 'factory';
export const INTERLUDE_PUZZLE_HINTS: Record<InterludePuzzleId, string> = {
  mirrors:
    'Een / buigt een naar rechts lopende straal omhoog. Een \\ buigt die straal omlaag. Volg de straal vanaf links; niet iedere spiegel is nodig. De drie ontvangers moeten in dezelfde proef branden zonder rood alarm.',
  warehouse:
    'Maak ruimte vóór je een krat een nauwe doorgang in duwt. Kijk steeds waar Sander voor de volgende duw moet kunnen staan. Een hoek zonder kopermerk is een val; probeer gerust een zet en draai hem met Z terug.',
  factory: TRAIL_HINT,
};
export const INTERLUDE_PUZZLE_AID: Record<InterludePuzzleId, string> = {
  mirrors:
    'De eerste twee spiegels worden goed vastgezet. De lichtbaan blijft zichtbaar terwijl je draait.',
  warehouse:
    'Dode hoeken worden gemarkeerd. Eén keer per poging mag je een krat achteruit trekken. Ongedaan maken blijft altijd gratis.',
  factory: TRAIL_AID,
};

export type Point = { x: number; y: number };
export type MirrorOrientation = '/' | '\\';
export const MIRROR_BOARD = {
  width: 11,
  height: 9,
  source: { x: 0, y: 4 },
  mirrors: [
    { x: 2, y: 4 },
    { x: 2, y: 1 },
    { x: 7, y: 1 },
    { x: 7, y: 6 },
    { x: 4, y: 6 },
    { x: 4, y: 3 },
    { x: 9, y: 3 },
    { x: 5, y: 4 },
    { x: 1, y: 7 },
  ],
  targets: [
    { x: 2, y: 2 },
    { x: 7, y: 3 },
    { x: 9, y: 7 },
  ],
  alarms: [
    { x: 2, y: 7 },
    { x: 0, y: 1 },
    { x: 7, y: 0 },
    { x: 10, y: 6 },
    { x: 4, y: 8 },
    { x: 0, y: 3 },
    { x: 9, y: 0 },
  ],
} as const;
export const MIRROR_SOLUTION: MirrorOrientation[] = [
  '/',
  '/',
  '\\',
  '/',
  '\\',
  '/',
  '\\',
  '/',
  '\\',
];
export const freshMirrors = (): MirrorOrientation[] => MIRROR_BOARD.mirrors.map(() => '\\');
export function traceMirrors(orientations: readonly MirrorOrientation[]) {
  let { x, y } = MIRROR_BOARD.source as Point;
  let dx = 1,
    dy = 0;
  const path: Point[] = [{ x, y }],
    lit = new Set<number>(),
    seen = new Set<string>();
  let alarm = false,
    loop = false;
  while (true) {
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= MIRROR_BOARD.width || y >= MIRROR_BOARD.height) break;
    path.push({ x, y });
    const key = `${x},${y},${dx},${dy}`;
    if (seen.has(key)) {
      loop = true;
      break;
    }
    seen.add(key);
    if (MIRROR_BOARD.alarms.some((p) => p.x === x && p.y === y)) {
      alarm = true;
      break;
    }
    MIRROR_BOARD.targets.forEach((p, index) => {
      if (p.x === x && p.y === y) lit.add(index);
    });
    const index = MIRROR_BOARD.mirrors.findIndex((p) => p.x === x && p.y === y);
    if (index >= 0) {
      const orientation = orientations[index];
      if (orientation !== '/' && orientation !== '\\')
        return { path, lit: [...lit], alarm, loop, won: false };
      [dx, dy] = orientation === '/' ? [-dy, -dx] : [dy, dx];
    }
  }
  return { path, lit: [...lit], alarm, loop, won: lit.size === 3 && !alarm && !loop };
}

export interface WarehouseState {
  player: number;
  crates: number[];
  moves: number;
  pushes: number;
  pullUsed: boolean;
}
const warehouseWidth = WAREHOUSE_BOARD[0].length;
export const warehouseGoals = WAREHOUSE_BOARD.flatMap((row, y) =>
  [...row].flatMap((c, x) => (c === '.' ? [y * warehouseWidth + x] : [])),
);
export function freshWarehouse(): WarehouseState {
  const cells = WAREHOUSE_BOARD.join('');
  return {
    player: cells.indexOf('@'),
    crates: [...cells].flatMap((c, i) => (c === '$' ? [i] : [])),
    moves: 0,
    pushes: 0,
    pullUsed: false,
  };
}
export function warehouseFloor(position: number) {
  return (
    Number.isInteger(position) &&
    position >= 0 &&
    position < WAREHOUSE_BOARD.length * warehouseWidth &&
    !['#', '_'].includes(
      WAREHOUSE_BOARD[Math.floor(position / warehouseWidth)][position % warehouseWidth],
    )
  );
}
export function warehouseDeadCorner(position: number) {
  return (
    warehouseFloor(position) &&
    !warehouseGoals.includes(position) &&
    (!warehouseFloor(position - 1) || !warehouseFloor(position + 1)) &&
    (!warehouseFloor(position - warehouseWidth) || !warehouseFloor(position + warehouseWidth))
  );
}
export function warehouseWon(state: WarehouseState) {
  return (
    state.crates.length === warehouseGoals.length &&
    state.crates.every((p) => warehouseGoals.includes(p))
  );
}
export function moveWarehouse(
  state: WarehouseState,
  dx: number,
  dy: number,
  pull = false,
): 'wall' | 'move' | 'push' | 'pull' | 'win' {
  if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1)
    return 'wall';
  const offset = dx + dy * warehouseWidth,
    target = state.player + offset;
  if (!warehouseFloor(target)) return 'wall';
  const crate = state.crates.indexOf(target);
  if (pull) {
    const behind = state.crates.indexOf(state.player - offset);
    if (state.pullUsed || crate >= 0 || behind < 0) return 'wall';
    state.crates[behind] = state.player;
    state.pullUsed = true;
  } else if (crate >= 0) {
    const destination = target + offset;
    if (!warehouseFloor(destination) || state.crates.includes(destination)) return 'wall';
    state.crates[crate] = destination;
    state.pushes++;
  }
  state.player = target;
  state.moves++;
  return warehouseWon(state) ? 'win' : pull ? 'pull' : crate >= 0 ? 'push' : 'move';
}
