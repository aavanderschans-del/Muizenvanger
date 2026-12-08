import { BOSS_IDS, CHALLENGES, CHAPTERS } from './data.ts';

export const HINT_COST = 2;
export const HELP_COST = 3;

export function completionFish(id: number) {
  if (!CHALLENGES.some((challenge) => challenge.id === id)) return 0;
  return 1 + (BOSS_IDS.some((boss) => boss === id) ? 1 : 0);
}

export function explorationFishIds(chapter: number): number[] {
  if (!Number.isInteger(chapter) || chapter < 0 || chapter >= CHAPTERS.length) return [];
  return [100 + chapter * 2, 101 + chapter * 2];
}

export function isWorldFish(id: number) {
  return Number.isInteger(id) && id >= 100 && id < 100 + CHAPTERS.length * 2;
}

export function finalScore(state: { fish: number }) {
  return state.fish * 100;
}
