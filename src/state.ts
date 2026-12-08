import { CLUES, CONFIG, type Skill } from './data.ts';

export interface SaveState {
  version: 1;
  introSeen: boolean;
  clues: string[];
  completed: number[];
  medallions: number[];
  fish: number;
  collectedFish: number[];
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
    introSeen: false,
    clues: [],
    completed: [],
    medallions: [],
    fish: 0,
    collectedFish: [],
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
  d.collectedFish = ids(s.collectedFish, 0, 1000);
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
  d.fish = Math.floor(finite(s.fish, 0, 0, 9999));
  d.health = Math.ceil(finite(s.health, 3, 1, 3));
  d.checkpoint = {
    x: finite(s.checkpoint?.x, 725, 240, 1290),
    y: finite(s.checkpoint?.y, 580, 280, 800),
  };
  for (const k of Object.keys(d.skills) as Skill[])
    if (typeof s.skills?.[k] === 'boolean') d.skills[k] = s.skills[k];
  if (s.settings) {
    for (const k of ['muted', 'assistance', 'mobileControls', 'reducedMotion'] as const)
      if (typeof s.settings[k] === 'boolean') d.settings[k] = s.settings[k];
    d.settings.volume = finite(s.settings.volume, 0.25, 0, 1);
  }
  d.introSeen = s.introSeen === true;
  d.finalSolved = s.finalSolved === true;
  d.giftHint =
    typeof s.giftHint === 'string' && s.giftHint.trim()
      ? s.giftHint.slice(0, 500)
      : CONFIG.giftHint;
  d.playSeconds = finite(s.playSeconds, 0, 0, 10000000);
  if (s.records && typeof s.records === 'object')
    for (const [k, v] of Object.entries(s.records))
      if (typeof v === 'number' && v > 0 && Number.isFinite(v)) d.records[k] = v;
  return d;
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
    this.change((s) => {
      if (!s.completed.includes(id)) {
        s.completed.push(id);
        s.fish += 5;
      }
      s.health = 3;
      if (id === 4 && !s.medallions.includes(1)) s.medallions.push(1);
    });
  }
  reset() {
    this.data = freshSave();
    this.save();
    this.dispatchEvent(new Event('reset'));
    this.dispatchEvent(new Event('change'));
  }
}
export const store = new Store();
export const events = new EventTarget();
export function emit(name: string, detail?: unknown) {
  events.dispatchEvent(new CustomEvent(name, { detail }));
}
