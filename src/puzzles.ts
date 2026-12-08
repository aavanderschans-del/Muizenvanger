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

// Every maze move is deterministic, including the patrol. A lever toggles the two gates.
export const MAZE = [
  '#########',
  '#S..#..G#',
  '#.#.#.#.#',
  '#.#A..#.#',
  '#L###B#.#',
  '#.......#',
  '#########',
];
export interface MazeState {
  x: number;
  y: number;
  lever: boolean;
  moves: number;
}
export const freshMaze = (): MazeState => ({ x: 1, y: 1, lever: false, moves: 0 });
export function mazePatrol(moves: number) {
  const path = [
    [3, 5],
    [4, 5],
    [5, 5],
    [6, 5],
    [7, 5],
    [6, 5],
    [5, 5],
    [4, 5],
  ];
  return path[moves % path.length];
}
export function moveMaze(s: MazeState, dx: number, dy: number): 'wall' | 'move' | 'caught' | 'win' {
  if (Math.abs(dx) + Math.abs(dy) !== 1) return 'wall';
  const x = s.x + dx,
    y = s.y + dy,
    cell = MAZE[y]?.[x];
  if (!cell || cell === '#' || (cell === 'A' && !s.lever) || (cell === 'B' && s.lever))
    return 'wall';
  const oldMouse = mazePatrol(s.moves);
  s.x = x;
  s.y = y;
  s.moves++;
  if (cell === 'L') s.lever = !s.lever;
  const mouse = mazePatrol(s.moves);
  if ((mouse[0] === x && mouse[1] === y) || (oldMouse[0] === x && oldMouse[1] === y))
    return 'caught';
  return cell === 'G' ? 'win' : 'move';
}
