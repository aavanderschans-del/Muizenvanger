import { BOSS_IDS, CHALLENGES, CLUES, CONFIG, type Skill } from './data.ts';
import { HINT_COST, HELP_COST, completionFish, isWorldFish } from './economy.ts';
import { isInterludeId, type InterludeId } from './interludes.ts';

export interface SaveState {
  version: 1;
  economyVersion: 2;
  chapter: number;
  introSeen: boolean;
  clues: string[];
  completed: number[];
  medallions: number[];
  fish: number;
  collectedFish: number[];
  assistance: number[];
  hints: number[];
  worldClues: string[];
  interludes: { completed: InterludeId[]; hints: InterludeId[]; assistance: InterludeId[] };
  health: number;
  checkpoint: { x: number; y: number };
  explored: string[];
  skills: Record<Skill, boolean>;
  records: Record<string, number>;
  settings: {
    volume: number;
    muted: boolean;
    assistance: boolean;
    mobileControls: boolean;
    reducedMotion: boolean;
  };
  giftHint: string;
  finalSolved: boolean;
  playSeconds: number;
}
export function freshSave(): SaveState {
  return {
    version: 1,
    economyVersion: 2,
    chapter: 0,
    introSeen: false,
    clues: [],
    completed: [],
    medallions: [],
    fish: 0,
    collectedFish: [],
    assistance: [],
    hints: [],
    worldClues: [],
    interludes: { completed: [], hints: [], assistance: [] },
    health: 3,
    checkpoint: { x: 725, y: 580 },
    explored: [],
    skills: { doubleJump: false, nightVision: false, wallClimb: false, speed: false },
    records: {},
    settings: {
      volume: 0.25,
      muted: true,
      assistance: false,
      mobileControls: false,
      reducedMotion: false,
    },
    giftHint: CONFIG.giftHint,
    finalSolved: false,
    playSeconds: 0,
  };
}
export function validateSave(raw: unknown): SaveState {
  const d = freshSave();
  if (!raw || typeof raw !== 'object' || (raw as SaveState).version !== 1) return d;
  const s = raw as Partial<SaveState>;
  const ids = (v: unknown, min: number, max: number) =>
    Array.isArray(v)
      ? [...new Set(v.filter((n) => Number.isInteger(n) && n >= min && n <= max))]
      : [];
  const finite = (n: unknown, fallback: number, min: number, max: number) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  d.completed = ids(s.completed, 1, 24);
  d.medallions = ids(s.medallions, 1, 6);
  // Old roof fish (0..8) remain collected, but cannot be awarded again.
  d.collectedFish = ids(s.collectedFish, 0, 111).filter((id) => id <= 8 || isWorldFish(id));
  d.assistance = ids(s.assistance, 1, 24);
  d.hints = ids(s.hints, 1, 24);
  for (const key of ['completed', 'hints', 'assistance'] as const) {
    const values = s.interludes?.[key];
    d.interludes[key] = Array.isArray(values) ? [...new Set(values.filter(isInterludeId))] : [];
  }
  d.worldClues = Array.isArray(s.worldClues)
    ? [
        ...new Set(
          s.worldClues.filter(
            (clue) => typeof clue === 'string' && /^[a-zA-Z0-9._:-]{1,80}$/.test(clue),
          ),
        ),
      ].slice(0, 200)
    : [];
  d.chapter =
    typeof s.chapter === 'number' && Number.isInteger(s.chapter) && s.chapter >= 0 && s.chapter <= 5
      ? s.chapter
      : 0;
  d.clues = Array.isArray(s.clues)
    ? [
        ...new Set(
          s.clues
            .map((c) => (c === 'paw' ? 'leaf' : c))
            .filter((c) => CLUES.some((known) => known.id === c)),
        ),
      ]
    : [];
  d.explored = Array.isArray(s.explored)
    ? s.explored.filter((c) => typeof c === 'string' && /^\d{1,2},\d{1,2}$/.test(c)).slice(0, 2000)
    : [];
  // Legacy balances are grandfathered: changing the earning rules never confiscates fish.
  // The new-game fish budget describes new-game earnings, not a balance cap on old saves.
  d.fish = Math.floor(finite(s.fish, 0, 0, Number.MAX_SAFE_INTEGER));
  d.health = Math.ceil(finite(s.health, 3, 1, 3));
  d.checkpoint = {
    x: finite(s.checkpoint?.x, 725, 240, 1290),
    y: finite(s.checkpoint?.y, 580, 280, 800),
  };
  for (const k of Object.keys(d.skills) as Skill[])
    if (typeof s.skills?.[k] === 'boolean') d.skills[k] = s.skills[k];
  for (const id of d.completed) grantCompletionUnlocks(d, id);
  if (s.settings) {
    for (const k of ['muted', 'assistance', 'mobileControls', 'reducedMotion'] as const)
      if (typeof s.settings[k] === 'boolean') d.settings[k] = s.settings[k];
    d.settings.volume = finite(s.settings.volume, 0.25, 0, 1);
  }
  d.introSeen = s.introSeen === true;
  d.finalSolved = s.finalSolved === true;
  d.giftHint =
    typeof s.giftHint === 'string' &&
    s.giftHint.trim() &&
    s.giftHint.trim() !== 'Een uitstekend avondmaal.'
      ? s.giftHint.slice(0, 500)
      : CONFIG.giftHint;
  d.playSeconds = finite(s.playSeconds, 0, 0, 10000000);
  if (s.records && typeof s.records === 'object')
    for (const [k, v] of Object.entries(s.records))
      if (k !== '__proto__' && typeof v === 'number' && v > 0 && Number.isFinite(v))
        d.records[k] = v;
  return d;
}

function grantCompletionUnlocks(state: SaveState, id: number) {
  const bossIndex = BOSS_IDS.findIndex((boss) => boss === id);
  if (bossIndex >= 0 && !state.medallions.includes(bossIndex + 1))
    state.medallions.push(bossIndex + 1);
  const unlocks: Partial<Record<number, Skill>> = {
    5: 'doubleJump',
    8: 'speed',
    13: 'nightVision',
    18: 'wallClimb',
  };
  const skill = unlocks[id];
  if (skill) state.skills[skill] = true;
}

class Store extends EventTarget {
  data: SaveState;
  storageOk = true;
  constructor() {
    super();
    try {
      this.data = validateSave(JSON.parse(localStorage.getItem(CONFIG.saveKey) || 'null'));
    } catch {
      this.data = freshSave();
    }
  }
  change(fn: (s: SaveState) => void, notify = true) {
    fn(this.data);
    this.save();
    if (notify) this.dispatchEvent(new Event('change'));
  }
  save() {
    try {
      localStorage.setItem(CONFIG.saveKey, JSON.stringify(this.data));
      this.storageOk = true;
    } catch {
      this.storageOk = false;
    }
    this.dispatchEvent(new Event('saved'));
  }
  complete(id: number) {
    if (!CHALLENGES.some((challenge) => challenge.id === id) || this.data.completed.includes(id))
      return;
    this.change((s) => {
      s.completed.push(id);
      const note = `trial:${id}`;
      if (!s.worldClues.includes(note)) s.worldClues.push(note);
      s.fish += completionFish(id);
      s.health = 3;
      grantCompletionUnlocks(s, id);
    });
  }
  completeInterlude(id: InterludeId) {
    if (!isInterludeId(id) || this.data.interludes.completed.includes(id)) return;
    this.change((s) => {
      s.interludes.completed.push(id);
      s.fish++;
      s.health = 3;
    });
  }
  buyInterludeHint(id: InterludeId) {
    return this.buyInterlude(id, 'hints', HINT_COST);
  }
  buyInterludeHelp(id: InterludeId) {
    return this.buyInterlude(id, 'assistance', HELP_COST);
  }
  private buyInterlude(id: InterludeId, kind: 'hints' | 'assistance', cost: number) {
    if (!isInterludeId(id)) return false;
    if (this.data.interludes[kind].includes(id)) return true;
    if (this.data.fish < cost) return false;
    this.change((s) => {
      s.fish -= cost;
      s.interludes[kind].push(id);
    });
    return true;
  }
  hasAssistance(id: number) {
    return this.data.assistance.includes(id);
  }
  buyHelp(id: number) {
    return this.buy(id, 'assistance', HELP_COST);
  }
  buyHint(id: number) {
    return this.buy(id, 'hints', HINT_COST);
  }
  private buy(id: number, kind: 'assistance' | 'hints', cost: number) {
    if (!CHALLENGES.some((challenge) => challenge.id === id)) return false;
    if (this.data[kind].includes(id)) return true;
    if (this.data.fish < cost) return false;
    this.change((state) => {
      state.fish -= cost;
      state[kind].push(id);
    });
    return true;
  }
  collectFish(id: number) {
    if (!isWorldFish(id) || this.data.collectedFish.includes(id)) return false;
    this.change((state) => {
      state.collectedFish.push(id);
      state.fish += 1;
    });
    return true;
  }
  reset() {
    this.data = freshSave();
    this.save();
    this.dispatchEvent(new Event('reset'));
    this.dispatchEvent(new Event('change'));
  }
}
export const store = new Store();
export function hasAssistance(id: number) {
  return store.hasAssistance(id);
}
export function hasInterludeHelp(id: InterludeId) {
  return store.data.interludes.assistance.includes(id);
}
export const events = new EventTarget();
export function emit(name: string, detail?: unknown) {
  events.dispatchEvent(new CustomEvent(name, { detail }));
}
