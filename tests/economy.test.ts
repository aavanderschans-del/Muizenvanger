import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOSS_IDS,
  CHALLENGES,
  CHAPTERS,
  activeChallenge,
  canStart,
  challengeChapter,
  chapterUnlocked,
} from '../src/data.ts';
import {
  HINT_COST,
  HELP_COST,
  completionFish,
  explorationFishIds,
  finalScore,
} from '../src/economy.ts';
import { freshSave, hasAssistance, store, validateSave } from '../src/state.ts';
import { INTERLUDE_IDS } from '../src/interludes.ts';

const memory = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    setItem: (key: string, value: string) => memory.set(key, value),
    getItem: (key: string) => memory.get(key) || null,
  },
});

test('alle 24 uitdagingen hebben speelbare metadata en opeenvolgende afhankelijkheden', () => {
  assert.equal(CHALLENGES.length, 24);
  assert.ok(CHAPTERS.every((chapter) => chapter.ready));
  const completed: number[] = [];
  for (const challenge of CHALLENGES) {
    assert.equal(activeChallenge(completed)?.id, challenge.id);
    assert.equal(canStart(challenge.id, completed), true);
    if (challenge.id > 1) assert.equal(canStart(challenge.id, []), false);
    for (const text of [challenge.goal, challenge.hint, challenge.aid, challenge.reward]) {
      assert.ok(text.length > 10);
      assert.doesNotMatch(text, /bouwfase|in aanbouw/i);
    }
    completed.push(challenge.id);
  }
  assert.equal(activeChallenge(completed), undefined);
  assert.equal(canStart(25, completed), false);
  assert.equal(canStart(NaN, completed), false);
});

test('hoofdstukken volgen de zes eindbazen en blokkeren onbekende indices', () => {
  assert.deepEqual(BOSS_IDS, [4, 8, 13, 18, 22, 24]);
  assert.equal(chapterUnlocked(0, []), true);
  CHAPTERS.forEach((chapter, index) => {
    assert.equal(challengeChapter(chapter.start), index);
    assert.equal(challengeChapter(chapter.end), index);
    if (index > 0) {
      assert.equal(chapterUnlocked(index, []), false);
      assert.equal(chapterUnlocked(index, [CHAPTERS[index - 1].end]), true);
    }
  });
  assert.equal(challengeChapter(0), -1);
  assert.equal(challengeChapter(25), -1);
  assert.equal(challengeChapter(4.5), -1);
  assert.equal(chapterUnlocked(-1, [4]), false);
  assert.equal(chapterUnlocked(6, [24]), false);
  assert.equal(chapterUnlocked(1.5, [4]), false);
});

test('nieuw avontuur verdient exact maximaal 46 vissen zonder herhaalbare beloningen', () => {
  store.data = freshSave();
  for (let id = 1; id <= 24; id++) {
    store.complete(id);
    store.complete(id);
  }
  assert.equal(store.data.fish, 30);
  for (let chapter = 0; chapter < 6; chapter++) {
    for (const id of explorationFishIds(chapter)) {
      assert.equal(store.collectFish(id), true);
      assert.equal(store.collectFish(id), false);
    }
  }
  assert.equal(store.data.fish, 42);
  for (const id of INTERLUDE_IDS) {
    store.completeInterlude(id);
    store.completeInterlude(id);
  }
  assert.equal(store.data.fish, 46);
  assert.equal(finalScore(store.data), 4600);
  assert.deepEqual(store.data.medallions, [1, 2, 3, 4, 5, 6]);
  assert.ok(Object.values(store.data.skills).every(Boolean));
  assert.equal(store.data.collectedFish.length, 12);
  assert.equal(completionFish(1), 1);
  assert.equal(completionFish(4), 2);
  assert.equal(completionFish(99), 0);
});

test('voortgang kent vaardigheden alleen op hun eigen mijlpaal toe', () => {
  store.data = freshSave();
  store.complete(4);
  assert.deepEqual(store.data.skills, {
    doubleJump: false,
    nightVision: false,
    wallClimb: false,
    speed: false,
  });
  store.complete(5);
  assert.equal(store.data.skills.doubleJump, true);
  assert.equal(store.data.skills.speed, false);
  store.complete(8);
  assert.equal(store.data.skills.speed, true);
  assert.equal(store.data.skills.nightVision, false);
  store.complete(13);
  assert.equal(store.data.skills.nightVision, true);
  assert.equal(store.data.skills.wallClimb, false);
  store.complete(18);
  assert.equal(store.data.skills.wallClimb, true);
});

test('hints en permanente hulp kosten eenmaal vis en publiceren alleen atomair resultaat', () => {
  assert.equal(HINT_COST, 2);
  assert.equal(HELP_COST, 3);
  store.data = freshSave();
  store.data.fish = 5;
  const changes: number[] = [];
  const observe = () => {
    if (store.data.hints.includes(2)) assert.ok(store.data.fish <= 3);
    if (store.data.assistance.includes(2)) assert.equal(store.data.fish, 0);
    changes.push(store.data.fish);
  };
  store.addEventListener('change', observe);
  try {
    assert.equal(store.buyHint(2), true);
    assert.equal(store.buyHint(2), true);
    assert.equal(store.data.fish, 3);
    assert.equal(store.buyHelp(2), true);
    assert.equal(store.buyHelp(2), true);
    assert.equal(store.data.fish, 0);
    assert.deepEqual(changes, [3, 0]);
    assert.deepEqual(store.data.hints, [2]);
    assert.deepEqual(store.data.assistance, [2]);
    assert.equal(hasAssistance(2), true);
    assert.equal(hasAssistance(3), false);
  } finally {
    store.removeEventListener('change', observe);
  }
});

test('onbetaalbare en ongeldige aankopen wijzigen saldo en rechten niet', () => {
  store.data = freshSave();
  store.data.fish = 1;
  const before = structuredClone(store.data);
  for (const id of [1, 0, 25, Infinity, NaN, 1.5]) {
    assert.equal(store.buyHint(id), false);
    assert.equal(store.buyHelp(id), false);
  }
  assert.deepEqual(store.data, before);
  store.data.settings.assistance = true;
  assert.equal(hasAssistance(1), false);
});

test('gekochte hints en hulp blijven na herladen beschikbaar zonder nieuwe betaling', () => {
  store.data = freshSave();
  store.data.fish = 10;
  store.data.chapter = 3;
  assert.equal(store.buyHelp(15), true);
  assert.equal(store.buyHint(15), true);
  const saved = JSON.parse(JSON.stringify(store.data));
  store.data = validateSave(saved);
  assert.equal(store.data.chapter, 3);
  assert.equal(hasAssistance(15), true);
  assert.equal(store.buyHelp(15), true);
  assert.equal(store.buyHint(15), true);
  assert.equal(store.data.fish, 5);
  assert.equal(finalScore(store.data), 500);
});

test('de oude economie blijft behouden zonder extra migratiebeloningen', () => {
  const legacy = validateSave({
    version: 1,
    fish: 10050,
    completed: [1, 2, 3, 4],
    medallions: [1],
    collectedFish: [0, 1, 8],
    settings: { assistance: true },
  });
  assert.equal(legacy.economyVersion, 2);
  assert.equal(legacy.fish, 10050);
  assert.deepEqual(legacy.collectedFish, [0, 1, 8]);
  assert.deepEqual(legacy.assistance, []);
  store.data = legacy;
  store.complete(4);
  assert.equal(store.data.fish, 10050);
  assert.equal(store.collectFish(0), false);
  assert.equal(store.collectFish(9), false);
  assert.equal(store.collectFish(100), true);
  assert.equal(store.data.fish, 10051);
  assert.deepEqual(validateSave(JSON.parse(JSON.stringify(store.data))), store.data);
});

test('savevalidatie herstelt ongeldige economievelden en behoudt gekochte rechten', () => {
  const restored = validateSave({
    version: 1,
    chapter: 99,
    economyVersion: 999,
    fish: NaN,
    assistance: [2, 2, -1, 24, 25, '4'],
    hints: [1, 1, 0, 24, Infinity],
    worldClues: ['forest-path', 'forest-path', '<script>', 123],
    collectedFish: [0, 8, 9, 99, 100, 100, 111, 112],
    completed: [5, 8, 13, 18],
  });
  assert.equal(restored.chapter, 0);
  assert.equal(restored.economyVersion, 2);
  assert.equal(restored.fish, 0);
  assert.deepEqual(restored.assistance, [2, 24]);
  assert.deepEqual(restored.hints, [1, 24]);
  assert.deepEqual(restored.worldClues, ['forest-path']);
  assert.deepEqual(restored.collectedFish, [0, 8, 100, 111]);
  assert.deepEqual(restored.medallions, [2, 3, 4]);
  assert.ok(Object.values(restored.skills).every(Boolean));
  const roundTrip = validateSave(JSON.parse(JSON.stringify(restored)));
  assert.deepEqual(roundTrip, restored);
});

test('wereldvissen en voltooiingen weigeren ongeldige ids', () => {
  store.data = freshSave();
  for (const id of [-1, 0, 99, 112, 100.5, NaN, Infinity]) {
    assert.equal(store.collectFish(id), false);
  }
  for (const id of [-1, 0, 25, 1.5, NaN, Infinity]) store.complete(id);
  assert.deepEqual(store.data, freshSave());
  assert.deepEqual(explorationFishIds(-1), []);
  assert.deepEqual(explorationFishIds(6), []);
  assert.deepEqual(explorationFishIds(0), [100, 101]);
  assert.deepEqual(explorationFishIds(5), [110, 111]);
});

test('de twee dakvissen en de eerste proef betalen hulp vóór de waslijn', () => {
  store.data = freshSave();
  store.complete(1);
  store.collectFish(100);
  store.collectFish(101);
  assert.equal(store.data.completed.includes(2), false);
  assert.equal(store.buyHelp(2), true);
  assert.equal(store.data.fish, 0);
  assert.equal(hasAssistance(2), true);
});
