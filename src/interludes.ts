import { INTERLUDE_PUZZLE_HINTS, INTERLUDE_PUZZLE_AID } from './interlude-puzzles.ts';

export const INTERLUDE_IDS = ['crane', 'mirrors', 'warehouse', 'factory'] as const;
export type InterludeId = (typeof INTERLUDE_IDS)[number];
export const INTERLUDES: {
  id: InterludeId;
  name: string;
  chapter: number;
  before: number;
  goal: string;
  hint: string;
  aid: string;
  reward: string;
}[] = [
  {
    id: 'crane',
    name: 'De havenkraan',
    chapter: 2,
    before: 10,
    goal: 'Breng vier kwetsbare vrachten met de slingerende kraan naar hun losplaatsen.',
    hint: 'Stop met sturen vóór je boven de losplaats bent. Laat de slinger uitdempen en laat pas los als de last laag en rustig hangt.',
    aid: 'De wind en het slingeren worden rustiger en de losplaatsen accepteren een ruimere landing.',
    reward: 'De kraanbrief en één visje',
  },
  {
    id: 'warehouse',
    name: 'Het krattenmagazijn',
    chapter: 2,
    before: 12,
    goal: 'Schuif vijf kratten naar hun gemarkeerde plaatsen zonder jezelf in te sluiten.',
    hint: INTERLUDE_PUZZLE_HINTS.warehouse,
    aid: INTERLUDE_PUZZLE_AID.warehouse,
    reward: 'De magazijnsleutel en één visje',
  },
  {
    id: 'mirrors',
    name: 'Het spiegellabyrint',
    chapter: 3,
    before: 15,
    goal: 'Richt de lichtstralen langs alle doelen zonder het alarm te raken.',
    hint: INTERLUDE_PUZZLE_HINTS.mirrors,
    aid: INTERLUDE_PUZZLE_AID.mirrors,
    reward: 'Het lichtfragment en één visje',
  },
  {
    id: 'factory',
    name: 'De muizenfabriek',
    chapter: 4,
    before: 22,
    goal: 'Bouw de juiste machineketen en activeer haar drie keer op het juiste moment.',
    hint: INTERLUDE_PUZZLE_HINTS.factory,
    aid: INTERLUDE_PUZZLE_AID.factory,
    reward: 'De fabriekspas en één visje',
  },
];
export function isInterludeId(value: unknown): value is InterludeId {
  return typeof value === 'string' && INTERLUDE_IDS.some((id) => id === value);
}
export function pendingInterlude(before: number, completed: number[], extras: InterludeId[]) {
  // Revisiting an already completed main trial never revokes existing progress.
  if (completed.includes(before)) return undefined;
  return INTERLUDES.find((item) => item.before === before && !extras.includes(item.id));
}
