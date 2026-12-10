import { MAZE_HINT, MAZE_AID } from './puzzles.ts';
export const CONFIG = {
  title: 'Sander Kat: De Grote Muizenjacht',
  giftHint:
    'Je doet je naam eer aan, het is je gelukt! Nu snel dat kado terughalen. Kijk in de BSC-kast in een plastic tas en geniet ervan.',
  saveKey: 'sander-kat.avontuur.v1',
  world: { width: 1536, height: 1024, left: 220, right: 1320, top: 265, bottom: 820 },
  movement: { walk: 195, sprint: 305, sneak: 88, jumpDuration: 680, jumpCooldown: 780 },
};

export const CHAPTERS = [
  {
    name: 'Het Dakendorp',
    mouse: 'Razende Rinus',
    start: 1,
    end: 4,
    color: '#cf7954',
    ready: true,
  },
  {
    name: 'Het Wilde Woud',
    mouse: 'Vlugge Victor',
    start: 5,
    end: 8,
    color: '#708653',
    ready: true,
  },
  {
    name: 'De Vissershaven',
    mouse: 'Smokkelende Simon',
    start: 9,
    end: 13,
    color: '#699aab',
    ready: true,
  },
  {
    name: 'Het Muizenlabyrint',
    mouse: 'Schimmige Sjors',
    start: 14,
    end: 18,
    color: '#9282a2',
    ready: true,
  },
  {
    name: 'De Onneembare Vesting',
    mouse: 'Generaal Knaagtand',
    start: 19,
    end: 22,
    color: '#95927b',
    ready: true,
  },
  {
    name: 'De Klokkentoren',
    mouse: 'De Grote Pieper',
    start: 23,
    end: 24,
    color: '#bc9952',
    ready: true,
  },
] as const;

export const BOSS_IDS = [4, 8, 13, 18, 22, 24] as const;

export const CHALLENGES = [
  {
    id: 1,
    name: 'Het spoor van de dieven',
    goal: 'Vind de vier gekleurde aanwijzingen.',
    requires: [],
    reward: 'Opsporingsdagboek',
    kind: 'verkennen',
    hint: 'Doorzoek het plein en de daken. Elk gekleurd voorwerp bewaart één deel van het schoorsteenraadsel.',
    aid: 'Je krijgt de precieze vindplaatsen van de vier voorwerpen in je inventaris.',
  },
  {
    id: 2,
    name: 'De wiebelende waslijnen',
    goal: 'Loop zelf naar de overkant en houd onderweg je evenwicht.',
    requires: [1],
    reward: 'Toegang tot de schoorstenen',
    kind: 'balans',
    hint: 'Loop vooruit en stuur vroeg met kleine bewegingen tegen de wind in. Halverwege ligt een checkpoint.',
    aid: 'Je krijgt meer ruimte om je evenwicht te herstellen en de wind wordt rustiger.',
  },
  {
    id: 3,
    name: 'Het geheim van de schoorstenen',
    goal: 'Leid uit de vier aanwijzingen de juiste kleurvolgorde af.',
    requires: [2],
    reward: 'Codefragment 1 en de route naar Rinus',
    kind: 'logica',
    hint: 'Vergelijk de vier voorwerpen: welk uiteinde blijft voor het blad over als de sjaal de rij sluit?',
    aid: 'De eerste juiste keuze wordt aangegeven.',
  },
  {
    id: 4,
    name: 'Een kat landt altijd op zijn pootjes',
    goal: 'Ontwijk Rinus en grijp hem drie keer na zijn sprint.',
    requires: [3],
    reward: 'Medaillon 1 en de route naar Het Wilde Woud',
    kind: 'jacht',
    hint: 'De rode baan toont zijn sprint. Stap opzij of spring; grijp hem pas als hij duizelig is.',
    aid: 'Rinus waarschuwt langer en blijft langer duizelig.',
  },
  {
    id: 5,
    name: 'Het grote bosparcours',
    goal: 'Bereik via de boomstammen de overkant van het bosparcours.',
    requires: [4],
    reward: 'Dubbele sprong',
    kind: 'platform',
    hint: 'Wacht op een veilige opening en gebruik de tussenplatforms als rustpunt.',
    aid: 'Je krijgt een hogere sprong, ruimere landingstolerantie, rustigere obstakels en meer tijd.',
  },
  {
    id: 6,
    name: 'Maak de hond niet wakker',
    goal: 'Sluip langs de hond en bereik ongezien het bospad.',
    requires: [5],
    reward: 'Een veilige route langs de hond',
    kind: 'sluipen',
    hint: 'Beweeg in korte stukken terwijl de hond droomt. Sluip met C of Ctrl; op mobiel kun je de joystick voorzichtig bewegen. Sta tijdens het luisteren stil om de meter te laten zakken.',
    aid: 'De hond reageert langzamer op je bewegingen.',
  },
  {
    id: 7,
    name: 'Het levende muizendoolhof',
    goal: 'Verzamel drie zegels, bedien de tandwielas en ontwijk beide patrouilles op weg naar de uitgang.',
    requires: [6],
    reward: 'Een verborgen route naar Victor',
    kind: 'doolhof',
    hint: MAZE_HINT,
    aid: MAZE_AID,
  },
  {
    id: 8,
    name: 'Vlugge Victor',
    goal: 'Ontsnap over bewegende boomstammen met verplichte dubbele sprongen en vang Victor.',
    requires: [7],
    reward: 'Medaillon 2 en Snelle poten',
    kind: 'jacht',
    hint: 'Sommige stammen liggen hoger dan één sprong kan halen. Gebruik je tweede sprong rond het hoogste punt, sprint door en blijf de snellere rode lijn voor.',
    aid: 'De achtervolging gaat rustiger, je landingen worden ruimer en je kunt Victor van verder weg vangen.',
  },
  {
    id: 9,
    name: 'Van boot naar boot',
    goal: 'Ontwijk patrouillerende muizen en vliegende vleermuizen op de bewegende havenroute.',
    requires: [8],
    reward: 'Toegang tot de havenkern',
    kind: 'platform',
    hint: 'Bekijk de muis op de volgende stam. Land aan de vrije kant en spring over hem heen. Wacht tot een vleermuis voorbij is voordat je zijn vliegroute kruist.',
    aid: 'Muizen en vleermuizen bewegen rustiger. Je krijgt een hogere sprong, ruimere landingstolerantie en meer tijd.',
  },
  {
    id: 10,
    name: 'De gestolen visvoorraad',
    goal: 'Vang de vier visdieven tijdens hun herstel na een sprint.',
    requires: [9],
    reward: 'Een aanwijzing over de smokkelroute',
    kind: 'jacht',
    hint: 'Loop vóór hun sprint al naar de zijkant van het aangekondigde eindpunt. Laat de rode baan vrij en gebruik F als de muis op adem komt.',
    aid: 'De muizen waarschuwen langer, sprinten rustiger en hebben een groter vangmoment.',
  },
  {
    id: 11,
    name: 'Het smokkelraadsel',
    goal: 'Ontcijfer de tekens en open de smokkelroute.',
    requires: [10],
    reward: 'Toegang tot de onderwaterroute',
    kind: 'logica',
    hint: 'Vergelijk de tekens met de gevonden aanwijzing en let op hun onderlinge volgorde.',
    aid: 'De eerste juiste keuze wordt aangegeven.',
  },
  {
    id: 12,
    name: 'De grote duik',
    goal: 'Bereik foutloos de bodem met minstens vijf alfabetstukjes.',
    requires: [11],
    reward: 'Het muizenalfabet',
    kind: 'route',
    hint: 'Elke geraakte balk zet je terug bij het begin en alle alfabetstukjes van die poging verdwijnen. Kies op tijd je opening; spatie remt de val.',
    aid: 'Je valt langzamer, stuurt sneller en de openingen worden breder. Ook met hulp moet je de hele duik foutloos doen.',
  },
  {
    id: 13,
    name: 'De muizeninvasie',
    goal: 'Vang alle muizen in drie opeenvolgende aanvalsgolven.',
    requires: [12],
    reward: 'Medaillon 3 en Nachtzicht',
    kind: 'jacht',
    hint: 'Ontwijk eerst de rode banen. Vang iedere muis met F terwijl die op adem komt. Tussen de golven krijg je één hartje terug.',
    aid: 'De muizen waarschuwen langer, sprinten rustiger en blijven langer op adem komen.',
  },
  {
    id: 14,
    name: 'Jagen in het donker',
    goal: 'Vind met Nachtzicht de vier muizen en vang ze van dichtbij met F.',
    requires: [13],
    reward: 'Een aanwijzing voor het labyrint',
    kind: 'verkennen',
    hint: 'Q laat de muizen kort beter zien. Loop naast een muis en druk op F, of gebruik de vangknop op het scherm. Ook een lopende muis is vangbaar; zijn sprint ontwijken blijft nodig.',
    aid: 'Nachtzicht blijft langer aan en laadt sneller op. Muizen bewegen rustiger en je vangbereik wordt groter.',
  },
  {
    id: 15,
    name: 'Het geheime muizenalfabet',
    goal: 'Vertaal de tekens en ontdek de toegangscode.',
    requires: [14],
    reward: 'De toegangscode',
    kind: 'logica',
    hint: 'Vergelijk terugkerende tekens met het alfabet uit de haven. Dezelfde tekens betekenen steeds hetzelfde.',
    aid: 'De eerste juiste keuze wordt aangegeven.',
  },
  {
    id: 16,
    name: 'De omgekeerde muizenval',
    goal: 'Lok drie muizen met hun eigen sprint in de koperen vallen.',
    requires: [15],
    reward: 'Een sleutelonderdeel',
    kind: 'list',
    hint: 'Zet een val tussen jou en een muis. Laat hem op jou richten, wacht op de rode baan en spring opzij als hij sprint.',
    aid: 'De muizen waarschuwen langer en sprinten rustiger, zodat je meer tijd hebt om ze naar een val te lokken.',
  },
  {
    id: 17,
    name: 'Wie is de verrader?',
    goal: 'Vind Sjors in vermomming met precies één ware uitspraak.',
    requires: [16],
    reward: 'De route naar Sjors',
    kind: 'logica',
    hint: 'Zoek naar uitspraken die niet tegelijk waar kunnen zijn. Gebruik alle aanwijzingen voordat je kiest.',
    aid: 'De eerste juiste keuze wordt aangegeven.',
  },
  {
    id: 18,
    name: 'Ontsnappen uit de gevangenis',
    goal: 'Bereik elke laag met dubbele sprongen, klim naar het gevangenisluik en sluit Sjors op.',
    requires: [17],
    reward: 'Medaillon 4 en Muurklimmen',
    kind: 'platform',
    hint: 'Land op elke afwisselende laag. Spring bij de rand en gebruik de tweede sprong rond het hoogste punt. Twee lagen tegelijk halen kan niet. Er is één checkpoint halverwege; na drie verloren levens begin je dit level opnieuw.',
    aid: 'Je krijgt een hogere sprong, ruimere landingstolerantie, rustigere obstakels en meer tijd.',
  },
  {
    id: 19,
    name: 'De acrobatische negenkamp',
    goal: 'Voltooi de hindernissen op weg naar de vesting.',
    requires: [18],
    reward: 'Toegang tot de vestingroutes',
    kind: 'platform',
    hint: 'Combineer springen en klimmen. Gebruik iedere veilige plek om je volgende beweging te plannen.',
    aid: 'Je krijgt een hogere sprong, ruimere landingstolerantie, rustigere obstakels en meer tijd.',
  },
  {
    id: 20,
    name: 'Het bijna onmogelijke parcours',
    goal: 'Bereik via kleine, ver uit elkaar liggende en gammele stammen de voortgangssleutel.',
    requires: [19],
    reward: 'Een voortgangssleutel',
    kind: 'platform',
    hint: 'Een gammele stam valt één seconde na je eerste landing. Plan de volgende sprong vóór je landt en vertrek meteen. Gebruik het enige checkpoint halverwege als rustpunt.',
    aid: 'Gammele stammen houden 1,5 seconde. Je springt hoger, landt ruimer en krijgt meer tijd; obstakels bewegen rustiger.',
  },
  {
    id: 21,
    name: 'De vijf vergeten schakelaars',
    goal: 'Activeer de vijf schakelaars in de juiste volgorde.',
    requires: [20],
    reward: 'De laatste aanwijzing en toegang tot Knaagtand',
    kind: 'logica',
    hint: 'Gebruik de aanwijzingen om te bepalen welke schakelaar vóór welke andere komt.',
    aid: 'De eerste juiste keuze wordt aangegeven.',
  },
  {
    id: 22,
    name: 'Generaal Knaagtand',
    goal: 'Vang Knaagtand zes keer terwijl hij in drie fases steeds sneller wordt.',
    requires: [21],
    reward: 'Medaillon 5 en de route naar de Klokkentoren',
    kind: 'jacht',
    hint: 'Lok de generaal door een koperen val voor een langer herstel. Gebruik F dichtbij terwijl hij rust. Iedere tweede vangst brengt een snellere fase en een wachter.',
    aid: 'De generaal en wachters waarschuwen langer, sprinten rustiger en blijven langer kwetsbaar.',
  },
  {
    id: 23,
    name: 'De beklimming van de Klokkentoren',
    goal: 'Beklim iedere laag van de toren en land op het hoogste balkon.',
    requires: [22],
    reward: 'Toegang tot De Grote Pieper',
    kind: 'platform',
    hint: 'Volg de lagen om en om. Gebruik de dubbele sprong rond het hoogste punt. Ook met Muurklimmen kun je geen laag overslaan; de top telt pas na een landing.',
    aid: 'Je krijgt een hogere sprong, ruimere landingstolerantie, rustigere obstakels en meer tijd.',
  },
  {
    id: 24,
    name: 'De allerlaatste muizenjacht',
    goal: 'Bereik het laatste balkon, vang De Grote Pieper en leg de zes medaillons neer.',
    requires: [23],
    reward: 'Medaillon 6 en de onthulling van het cadeau',
    kind: 'finale',
    hint: 'Houd Shift ingedrukt: lopen is te langzaam voor de laser. Vertrek snel van gammele stammen en ontwijk de vleermuizen. Spring alleen zo hoog als nodig. Vang De Grote Pieper op het laatste balkon met F.',
    aid: 'De laser en vleermuizen gaan rustiger, stammen houden 1,5 seconde en je landingen en vangbereik worden ruimer. Ook met hulp blijft sprinten nodig.',
  },
];

export const CLUE_COLORS = {
  green: '#6f8f45',
  blue: '#4c86b8',
  yellow: '#d8a53d',
  red: '#bd5d48',
} as const;
export const CLUES = [
  {
    id: 'leaf',
    name: 'Groen blad',
    color: 'green',
    sheet: 'challengeArt',
    frame: 0,
    x: 405,
    y: 545,
    text: 'Een groen blad met een kaartje van Rinus: “Mijn kleur staat aan een uiteinde: helemaal vooraan óf helemaal achteraan.” Het lijkt erop dat hij een kleurpuzzel heeft achtergelaten.',
    note: 'Groen blad: groen staat helemaal vooraan of helemaal achteraan.',
  },
  {
    id: 'button',
    name: 'Blauwe knoop',
    color: 'blue',
    sheet: 'challengeArt',
    frame: 1,
    x: 710,
    y: 390,
    text: 'Een blauwe knoop met een los draadje. Op de achterkant staat: “Mijn kleur komt direct vóór de kleur van de gele veer.” De knoop hoort duidelijk bij dezelfde puzzel.',
    note: 'Blauwe knoop: blauw komt direct vóór geel.',
  },
  {
    id: 'feather',
    name: 'Gele veer',
    color: 'yellow',
    sheet: 'sprites',
    frame: 13,
    x: 1110,
    y: 695,
    text: 'Om de gele veer zit een papieren bandje: “Tussen mijn kleur en de kleur van het groene blad staat precies één andere kleur.” Sander bewaart de veer en de aanwijzing.',
    note: 'Gele veer: tussen geel en groen staat precies één andere kleur.',
  },
  {
    id: 'cloth',
    name: 'Rode sjaal',
    color: 'red',
    sheet: 'sprites',
    frame: 11,
    x: 1160,
    y: 345,
    text: 'De rode sjaal van Rinus! Op het ingenaaide label staat: “Mijn kleur sluit de rij af.” Met alle vier de aanwijzingen moet de volgorde te vinden zijn.',
    note: 'Rode sjaal: rood komt als laatste.',
  },
] as const;

export type Skill = 'doubleJump' | 'nightVision' | 'wallClimb' | 'speed';
export const SKILLS: Record<Skill, string> = {
  doubleJump: 'Dubbele sprong',
  nightVision: 'Nachtzicht',
  wallClimb: 'Muurklimmen',
  speed: 'Snelle poten',
};
export const CHIMNEY_ORDER = ['green', 'blue', 'yellow', 'red'];
export const CHIMNEYS = [
  { id: 'green', name: 'Groen', frame: 18, color: CLUE_COLORS.green, symbol: 'Blad' },
  { id: 'blue', name: 'Blauw', frame: 19, color: CLUE_COLORS.blue, symbol: 'Knoop' },
  { id: 'yellow', name: 'Geel', frame: 20, color: CLUE_COLORS.yellow, symbol: 'Veer' },
  { id: 'red', name: 'Rood', frame: 21, color: CLUE_COLORS.red, symbol: 'Sjaal' },
];

export function matchesClueHints(order: string[]) {
  if (
    order.length !== 4 ||
    new Set(order).size !== 4 ||
    !CHIMNEY_ORDER.every((color) => order.includes(color))
  )
    return false;
  const green = order.indexOf('green'),
    blue = order.indexOf('blue'),
    yellow = order.indexOf('yellow');
  return (
    (green === 0 || green === 3) &&
    blue + 1 === yellow &&
    Math.abs(yellow - green) === 2 &&
    order.indexOf('red') === 3
  );
}

export function activeChallenge(completed: number[]) {
  return CHALLENGES.find((c) => !completed.includes(c.id));
}
export function canStart(id: number, completed: number[]) {
  const c = CHALLENGES.find((c) => c.id === id);
  return !!c && c.requires.every((r) => completed.includes(r));
}
export function challengeChapter(id: number) {
  if (!Number.isInteger(id)) return -1;
  return CHAPTERS.findIndex((chapter) => id >= chapter.start && id <= chapter.end);
}
export function chapterUnlocked(index: number, completed: number[]) {
  return (
    Number.isInteger(index) &&
    index >= 0 &&
    index < CHAPTERS.length &&
    (index === 0 || completed.includes(CHAPTERS[index - 1].end))
  );
}
export function canRevealGift(completed: number[], medallions: number[], solved: boolean) {
  return (
    completed.includes(24) && [1, 2, 3, 4, 5, 6].every((id) => medallions.includes(id)) && solved
  );
}
