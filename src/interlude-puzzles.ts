export type InterludePuzzleId = 'mirrors' | 'warehouse' | 'factory';
export const INTERLUDE_PUZZLE_HINTS: Record<InterludePuzzleId, string> = {
  mirrors:
    'Een / buigt een naar rechts lopende straal omhoog. Een \\ buigt die straal omlaag. Volg de straal vanaf links; niet iedere spiegel is nodig. De drie ontvangers moeten in dezelfde proef branden zonder rood alarm.',
  warehouse:
    'De vijf doelen liggen in de linkerschacht. Maak eerst werkruimte naast de rechter kratkolom; je moet de bovenste kratten vanaf de zijkant omlaag kunnen brengen. Laat in de onderste doorgang ruimte om achter elke krat te komen. Vul de bovenste doelen vóór de onderste, anders blokkeer je de schacht. Ongedaan maken blijft gratis.',
  factory:
    'Volg de leiding: mengen, persen, verpakken en dan de uitgang. Tel reistijd én vertraging op. De eerste machine moet op klokfase 4 openen; van mengen naar persen is twee tikken reizen.',
};
export const INTERLUDE_PUZZLE_AID: Record<InterludePuzzleId, string> = {
  mirrors:
    'De eerste twee spiegels worden goed vastgezet. De lichtbaan blijft zichtbaar terwijl je draait.',
  warehouse:
    'Dode hoeken worden gemarkeerd. Eén keer per poging mag je een krat achteruit trekken. Ongedaan maken blijft altijd gratis.',
  factory:
    'De richting en vertraging van de eerste machine staan goed vast en het bedieningsvenster wordt bijna drie keer zo ruim. Je moet de overige richtingen en vertragingen zelf plannen.',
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

export const WAREHOUSE_BOARD = [
  '###########',
  '#..#      #',
  '#..# # $  #',
  '# .# # $  #',
  '#  # # $  #',
  '#    # $  #',
  '#  # # $  #',
  '#      @  #',
  '#         #',
  '###########',
] as const;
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
    WAREHOUSE_BOARD[Math.floor(position / warehouseWidth)][position % warehouseWidth] !== '#'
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
// Independent A* over pushes proved a minimum of 68 pushes (105,913 states).
// This ordinary walking route uses those pushes and no rescue pull.
export const WAREHOUSE_SOLUTION =
  'RUUUUULULDDDDDUUUURRDLULDDDUURRDDDDLLLRRRUUUULLDDDUUURRDLULDDURRDDDDLLLULLDLUUUUUUDDDRRDDRDRRULLRRRUUULLDDUURRDLULDRRDDDLLLULLDLUUUUUDDRRDDRDRRULRRUULDRDDLLULLLDLUUUUDRRDDRRDRRULLLRRUULDRDDLLULLDLUUDRRUULLDLUUUUDDRDRRDDRDRRULLLLDLUUDRRUULLDLUUU';

export type FactoryDirection = 'N' | 'E' | 'S' | 'W';
export interface FactorySettings {
  directions: FactoryDirection[];
  delays: number[];
}
export const FACTORY_BOARD = {
  width: 8,
  height: 7,
  period: 8,
  source: { x: 0, y: 3 },
  outlet: { x: 6, y: 5 },
  machines: [
    { x: 2, y: 3, name: 'Mengen', phase: 4 },
    { x: 2, y: 1, name: 'Persen', phase: 7 },
    { x: 6, y: 1, name: 'Verpakken', phase: 6 },
  ],
} as const;
export const FACTORY_SOLUTION: FactorySettings = { directions: ['N', 'E', 'S'], delays: [2, 1, 3] };
export const freshFactorySettings = (): FactorySettings => ({
  directions: ['E', 'E', 'E'],
  delays: [0, 0, 0],
});
export function planFactory(settings: FactorySettings) {
  let x = FACTORY_BOARD.source.x as number,
    y = FACTORY_BOARD.source.y as number,
    dx = 1,
    dy = 0,
    ticks = 0,
    next = 0;
  const path: (Point & { tick: number })[] = [{ x, y, tick: 0 }];
  const fail = (reason: string) => ({ valid: false, reason, path, ticks });
  for (let guard = 0; guard < 100; guard++) {
    x += dx;
    y += dy;
    ticks++;
    if (x < 0 || y < 0 || x >= FACTORY_BOARD.width || y >= FACTORY_BOARD.height)
      return fail('De band loopt buiten de fabriek. Controleer de richtingen.');
    path.push({ x, y, tick: ticks });
    if (x === FACTORY_BOARD.outlet.x && y === FACTORY_BOARD.outlet.y)
      return {
        valid: next === 3,
        reason:
          next === 3 ? 'Alle machines sluiten op tijd aan.' : 'Het pakket mist nog een bewerking.',
        path,
        ticks,
      };
    const index = FACTORY_BOARD.machines.findIndex((p) => p.x === x && p.y === y);
    if (index < 0) continue;
    if (index !== next)
      return fail('De bewerkingen staan niet in de volgorde mengen, persen, verpakken.');
    const delay = settings.delays[index];
    if (!Number.isInteger(delay) || delay < 0 || delay > 3)
      return fail('Kies voor iedere machine een vertraging van 0 tot 3 tikken.');
    ticks += delay;
    path.push({ x, y, tick: ticks });
    if (ticks % FACTORY_BOARD.period !== FACTORY_BOARD.machines[index].phase)
      return fail(
        `${FACTORY_BOARD.machines[index].name} bereikt fase ${ticks % 8}; nodig is fase ${FACTORY_BOARD.machines[index].phase}. Tel reistijd en vertraging mee.`,
      );
    const direction = settings.directions[index];
    const vector = ({ N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] } as const)[direction];
    if (!vector) return fail('Kies een geldige bandrichting.');
    [dx, dy] = vector;
    next++;
  }
  return fail('De band draait in een kring.');
}
export interface FactoryCycle {
  successes: number;
  elapsed: number;
  status: 'idle' | 'running' | 'miss' | 'won';
}
export const freshFactoryCycle = (): FactoryCycle => ({ successes: 0, elapsed: 0, status: 'idle' });
export function factoryWindow(state: FactoryCycle, helped = false) {
  return { center: [3.05, 3.35, 3.65][Math.min(2, state.successes)], radius: helped ? 0.24 : 0.09 };
}
export function startFactoryCycle(state: FactoryCycle, settings: FactorySettings) {
  if (!planFactory(settings).valid || state.status === 'won' || state.status === 'running')
    return false;
  state.elapsed = 0;
  state.status = 'running';
  return true;
}
export function advanceFactoryCycle(state: FactoryCycle, seconds: number, helped = false) {
  if (state.status !== 'running' || !Number.isFinite(seconds) || seconds < 0) return;
  state.elapsed += seconds;
  const window = factoryWindow(state, helped);
  if (state.elapsed > window.center + window.radius) state.status = 'miss';
}
export function activateFactory(state: FactoryCycle, helped = false) {
  if (state.status !== 'running') return false;
  const window = factoryWindow(state, helped);
  if (Math.abs(state.elapsed - window.center) > window.radius) {
    state.status = 'miss';
    return false;
  }
  state.successes++;
  state.elapsed = 0;
  state.status = state.successes === 3 ? 'won' : 'idle';
  return true;
}
