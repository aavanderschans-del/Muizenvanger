export interface SequencePuzzle {
  title: string;
  intro: string;
  notes: string[];
  choices: string[];
  answer: string[];
  success: string;
}

export const WORLD_NOTES: Record<string, string> = {
  'trial:3': 'Dakendorp: het Blad opent de rij van de vijf vergeten schakelaars.',
  'trial:8':
    'Woud: de Poot volgt direct op het Blad. De dubbele sprong gebruik je met twee keer spatie; Snelle poten is vanaf nu actief.',
  'trial:11':
    'Havenalfabet: ▲ = P, ● = O, ■ = R, ◆ = T. Vertaal ieder teken afzonderlijk; tekens mogen terugkeren.',
  'trial:12':
    'Duikbrief: de poort draagt de tekens ▲ ● ● ■ ◆. De alfabetbrief van de smokkelkratten hoort erbij.',
  'trial:13':
    'Haven: het Anker staat direct vóór de Sleutel in de vijf vergeten schakelaars. Q schakelt voortaan Nachtzicht om.',
  'trial:17':
    'Labyrint: de Sleutel sluit de rij van de vijf vergeten schakelaars. Sjors vermomde zich als Dorus.',
  'trial:18':
    'Muurklimmen: druk Q dicht bij een platformrand nadat je beide sprongen hebt gebruikt. Dan kun je één reddingssprong maken; na landen is dit weer beschikbaar.',
  'trial:19':
    'Vesting: de Ster ligt tussen de Poot en het Anker in de rij van de vijf vergeten schakelaars.',
};

export const PUZZLES: Record<number, SequencePuzzle> = {
  11: {
    title: 'Het smokkelraadsel',
    intro:
      'Vier kratten moeten op de laadlijst van links naar rechts. De douane vertrouwt alleen op bewijs. Elke krat mag één keer voorkomen.',
    notes: [
      'De krat met touw staat aan een uiteinde.',
      'De citroenen staan direct na de vis.',
      'Tussen touw en citroenen staat precies één krat.',
      'De lampen sluiten de laadlijst af.',
    ],
    choices: ['Lampen', 'Citroenen', 'Touw', 'Vis'],
    answer: ['Touw', 'Vis', 'Citroenen', 'Lampen'],
    success:
      'Achter de touwkrat ligt het duikluik. Op een briefje staat het begin van het muizenalfabet: ▲ = P, ● = O, ■ = R, ◆ = T. Je schrijft het in je dagboek.',
  },
  15: {
    title: 'Het geheime muizenalfabet',
    intro:
      'Boven de poort staat ▲ ● ● ■ ◆. Vertaal van links naar rechts. Letters mogen herhaald worden. De sleutel is op de havenbrief gevonden en staat hier ter controle.',
    notes: ['▲ = P · ● = O · ■ = R · ◆ = T', 'Het wachtwoord bestaat uit vijf letters.'],
    choices: ['R', 'T', 'O', 'P'],
    answer: ['P', 'O', 'O', 'R', 'T'],
    success:
      '“POORT” klopt. Het slot springt open. Aan de binnenkant staat een trapplattegrond: lok de muizen naar het gouden midden van een val.',
  },
  17: {
    title: 'Wie is de verrader?',
    intro:
      'Eén van deze drie muizen is Sjors in vermomming. Precies één van de drie uitspraken is waar. Kies de vermomming van Sjors.',
    notes: [
      'Bram: “Ik ben Sjors niet.”',
      'Cato: “Bram is Sjors.”',
      'Dorus: “Ik ben Sjors niet.”',
      'Controleer bij elke verdachte hoeveel uitspraken dan waar zouden zijn.',
    ],
    choices: ['Bram', 'Cato', 'Dorus'],
    answer: ['Dorus'],
    success:
      'Dorus is Sjors! Dan spreekt alleen Bram de waarheid. Cato wijst de verkeerde muis aan en Dorus ontkent zijn eigen vermomming. Sjors vlucht naar de gevangenis en laat de klimroute open.',
  },
  21: {
    title: 'De vijf vergeten schakelaars',
    intro:
      'Vijf herinneringen openen het generaalskwartier. Druk ze in de juiste volgorde in. Elk symbool mag één keer voorkomen. De brieven uit de eerdere gebieden liggen in je dagboek.',
    notes: [
      'Dakendorp: het Blad opent de rij.',
      'Woud: de Poot volgt direct op het Blad.',
      'Haven: het Anker staat direct vóór de Sleutel.',
      'Labyrint: de Sleutel sluit de rij.',
      'Vesting: de Ster ligt tussen de Poot en het Anker.',
    ],
    choices: ['Sleutel', 'Ster', 'Blad', 'Anker', 'Poot'],
    answer: ['Blad', 'Poot', 'Ster', 'Anker', 'Sleutel'],
    success:
      'Vijf schakelaars, één open deur. Generaal Knaagtand wacht op de binnenplaats. Zijn harnas is sterk; zijn richtingsgevoel minder.',
  },
  25: {
    title: 'Zes medaillons, één geheim',
    intro:
      'Leg de zes medaillons van links naar rechts in de sokkels. Gebruik de rijmregels op de torenwand. Elk medaillon mag één keer voorkomen.',
    notes: [
      'De daken openen de reis; de klok sluit hem af.',
      'Het Woud komt direct na de Daken.',
      'De Haven staat direct vóór het Labyrint.',
      'Het Labyrint staat direct vóór de Vesting.',
      'De Haven staat rechts van het Woud.',
    ],
    choices: ['Vesting', 'Klok', 'Woud', 'Labyrint', 'Daken', 'Haven'],
    answer: ['Daken', 'Woud', 'Haven', 'Labyrint', 'Vesting', 'Klok'],
    success:
      'Alle zes medaillons lichten op. Het cadeau is terecht. Sander heeft een avondje rust verdiend.',
  },
};

export function matchesPuzzle(id: number, sequence: string[]) {
  const puzzle = PUZZLES[id];
  return (
    !!puzzle &&
    sequence.length === puzzle.answer.length &&
    sequence.every((s, i) => s === puzzle.answer[i])
  );
}

// A turn-based mechanism: all wheels share one four-position axle.
export const MAZE = [
  '###############',
  '#1.#...#...#.2#',
  '#..#.L.#.L.#..#',
  '#....#.#.#....#',
  '#......#......#',
  '###A#.#.###B###',
  '#S.....L......#',
  '###C#####.#D###',
  '#......#......#',
  '#....#.#.#....#',
  '#..#.L.#.L.#..#',
  '#3.#...#...#.G#',
  '###############',
] as const;
export const MAZE_SEALS = 7;
export const MAZE_PERIOD = 24;
export const MAZE_HINT =
  'Verzamel eerst de drie zegels in de zijvleugels. Alle tandwielen draaien dezelfde as: A → B → C → D → A. De kleine nis boven de hoofdgang links van het middelste tandwiel en de nis rechts eronder zijn veilige plekken om een muis te laten passeren. Met Wacht kun je zijn ritme verschuiven zonder de as te draaien.';
export const MAZE_AID =
  'Twee aangrenzende poorten staan tegelijk open en de tweede muis is afgeleid. De eerste muis blijft patrouilleren; alle drie zegels blijven nodig.';
export interface MazeState {
  x: number;
  y: number;
  gear: number;
  seals: number;
  moves: number;
}
export const freshMaze = (): MazeState => ({ x: 1, y: 6, gear: 0, seals: 0, moves: 0 });
export const MAZE_DIRECTIONS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, 0],
] as const;
const MAZE_PATROLS = [
  [
    [4, 6],
    [5, 6],
    [6, 6],
    [7, 6],
    [8, 6],
    [9, 6],
    [10, 6],
    [9, 6],
    [8, 6],
    [7, 6],
    [6, 6],
    [5, 6],
  ],
  [
    [9, 4],
    [10, 4],
    [11, 4],
    [12, 4],
    [13, 4],
    [12, 4],
    [11, 4],
    [10, 4],
  ],
] as const;
export function mazePatrol(moves: number) {
  return MAZE_PATROLS[0][((moves % 12) + 12) % 12];
}
export function mazePatrols(moves: number, helped = false) {
  return MAZE_PATROLS.slice(0, helped ? 1 : 2).map(
    (path) => path[((moves % path.length) + path.length) % path.length],
  );
}
export function mazeGateOpen(cell: string, gear: number, helped = false) {
  const gate = 'ABCD'.indexOf(cell);
  return gate < 0 || gate === gear || (helped && gate === (gear + 1) % 4);
}
export function mazeStateKey(s: MazeState) {
  return `${s.x},${s.y},${s.gear},${s.seals},${s.moves % MAZE_PERIOD}`;
}
export function moveMaze(
  s: MazeState,
  dx: number,
  dy: number,
  helped = false,
): 'wall' | 'move' | 'caught' | 'win' | 'locked' {
  if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) > 1)
    return 'wall';
  const waiting = dx === 0 && dy === 0;
  const x = s.x + dx,
    y = s.y + dy,
    cell = MAZE[y]?.[x];
  if (!cell || cell === '#' || !mazeGateOpen(cell, s.gear, helped)) return 'wall';
  if (cell === 'G' && s.seals !== MAZE_SEALS) return 'locked';
  const oldMice = mazePatrols(s.moves, helped);
  s.x = x;
  s.y = y;
  s.moves++;
  if (!waiting && cell === 'L') s.gear = (s.gear + 1) % 4;
  if ('123'.includes(cell)) s.seals |= 1 << (Number(cell) - 1);
  const mice = mazePatrols(s.moves, helped);
  if ([...oldMice, ...mice].some(([mx, my]) => mx === x && my === y)) return 'caught';
  return cell === 'G' ? 'win' : 'move';
}
/** Exhaustive breadth-first route proof; the UI never uses this to play for the user. */
export function solveMaze(helped = false, initial = freshMaze()) {
  const states: MazeState[] = [{ ...initial }],
    parents = [-1],
    actions: (readonly [number, number])[] = [[0, 0]];
  const seen = new Set([mazeStateKey(initial)]);
  for (let cursor = 0; cursor < states.length; cursor++) {
    for (const [dx, dy] of MAZE_DIRECTIONS) {
      const next = { ...states[cursor] },
        result = moveMaze(next, dx, dy, helped);
      if (result !== 'move' && result !== 'win') continue;
      if (result === 'win') {
        const route: (readonly [number, number])[] = [[dx, dy]];
        let parent = cursor;
        while (parents[parent] >= 0) {
          route.push(actions[parent]);
          parent = parents[parent];
        }
        return route.reverse();
      }
      const key = mazeStateKey(next);
      if (seen.has(key)) continue;
      seen.add(key);
      states.push(next);
      parents.push(cursor);
      actions.push([dx, dy]);
    }
  }
  return undefined;
}
