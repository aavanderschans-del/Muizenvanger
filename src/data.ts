export const CONFIG = {
  title: 'Sander Kat: De Grote Muizenjacht',
  giftHint: 'Een uitstekend avondmaal.',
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
    ready: false,
  },
  {
    name: 'De Vissershaven',
    mouse: 'Smokkelende Simon',
    start: 9,
    end: 13,
    color: '#699aab',
    ready: false,
  },
  {
    name: 'Het Muizenlabyrint',
    mouse: 'Schimmige Sjors',
    start: 14,
    end: 18,
    color: '#9282a2',
    ready: false,
  },
  {
    name: 'De Onneembare Vesting',
    mouse: 'Generaal Knaagtand',
    start: 19,
    end: 22,
    color: '#95927b',
    ready: false,
  },
  {
    name: 'De Klokkentoren',
    mouse: 'De Grote Pieper',
    start: 23,
    end: 24,
    color: '#bc9952',
    ready: false,
  },
] as const;

export const CHALLENGES = [
  {
    id: 1,
    name: 'Het spoor van de dieven',
    goal: 'Vind de drie achtergelaten sporen.',
    requires: [],
    reward: 'Opsporingsdagboek',
    kind: 'verkennen',
  },
  {
    id: 2,
    name: 'De wiebelende waslijnen',
    goal: 'Houd je evenwicht en bereik de overkant.',
    requires: [1],
    reward: 'Toegang tot de schoorstenen',
    kind: 'balans',
  },
  {
    id: 3,
    name: 'Het geheim van de schoorstenen',
    goal: 'Ontdek de juiste volgorde van de vier kleuren.',
    requires: [2],
    reward: 'Een codefragment & de route naar Rinus',
    kind: 'logica',
  },
  {
    id: 4,
    name: 'Een kat landt altijd op zijn pootjes',
    goal: 'Ontwijk Rinus en vang hem na zijn sprint.',
    requires: [3],
    reward: 'Het eerste medaillon',
    kind: 'jacht',
  },
  ...[
    ['Het grote bosparcours', 'Dubbele sprong'],
    ['Maak de hond niet wakker', 'Afleiding'],
    ['Het levende muizendoolhof', 'Een verborgen route'],
    ['Vlugge Victor', 'Medaillon 2'],
    ['Van boot naar boot', 'De havenkern'],
    ['De gestolen visvoorraad', 'Vis & een clue'],
    ['Het smokkelraadsel', 'De smokkelroute'],
    ['De grote duik', 'Het muizenalfabet'],
    ['De muizeninvasie', 'Nachtzicht & medaillon 3'],
    ['Jagen in het donker', 'Een labyrintclue'],
    ['Het geheime muizenalfabet', 'Een toegangscode'],
    ['De omgekeerde muizenval', 'Een sleutelonderdeel'],
    ['Wie is de verrader?', 'De route naar Sjors'],
    ['Ontsnappen uit de gevangenis', 'Muurklimmen & medaillon 4'],
    ['De acrobatische negenkamp', 'De vestingroutes'],
    ['Het bijna onmogelijke parcours', 'Een voortgangsleutel'],
    ['De vijf vergeten schakelaars', 'De laatste clue'],
    ['Generaal Knaagtand', 'Medaillon 5'],
    ['De beklimming van de Klokkentoren', 'Toegang tot de finale'],
    ['De allerlaatste muizenjacht', 'Medaillon 6'],
  ].map(([name, reward], i) => ({
    id: i + 5,
    name,
    goal: 'Dit avontuur wordt in een volgende bouwfase toegevoegd.',
    requires: [i + 4],
    reward,
    kind: 'in aanbouw',
  })),
];

export const CLUES = [
  {
    id: 'paw',
    name: 'Pootafdrukken',
    frame: 12,
    x: 405,
    y: 545,
    text: 'Piepkleine pootafdrukken. Op een dakpan staat gekrast: “Het blad gaat voorop.”',
    note: 'Schoorstenen: het blad gaat voorop.',
  },
  {
    id: 'feather',
    name: 'Een verloren veer',
    frame: 13,
    x: 1110,
    y: 695,
    text: 'Een gouden veer met een briefje: “De lucht volgt het blad. De zon volgt de lucht.” Wat een keurige dieven.',
    note: 'Na het blad komt de lucht, daarna de zon.',
  },
  {
    id: 'cloth',
    name: 'Een stukje stof',
    frame: 11,
    x: 1160,
    y: 345,
    text: 'Rode stof van Rinus’ sjaal! Op de achterkant: “Als de avond valt, sluit de rij.”',
    note: 'De rode avond sluit de rij.',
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
  { id: 'green', name: 'Groen', frame: 18, color: '#647a40', symbol: 'Blad' },
  { id: 'blue', name: 'Blauw', frame: 19, color: '#5d8fa1', symbol: 'Lucht' },
  { id: 'yellow', name: 'Geel', frame: 20, color: '#d8a53d', symbol: 'Zon' },
  { id: 'red', name: 'Rood', frame: 21, color: '#bd5d48', symbol: 'Avond' },
];

export function activeChallenge(completed: number[]) {
  return CHALLENGES.slice(0, 4).find((c) => !completed.includes(c.id));
}
export function canStart(id: number, completed: number[]) {
  const c = CHALLENGES.find((c) => c.id === id);
  return !!c && id <= 4 && c.requires.every((r) => completed.includes(r));
}
export function canRevealGift(completed: number[], medallions: number[], solved: boolean) {
  return (
    completed.includes(24) && [1, 2, 3, 4, 5, 6].every((id) => medallions.includes(id)) && solved
  );
}
