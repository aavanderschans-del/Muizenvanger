import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSave, freshSave, store } from '../src/state.ts';
import {
  activeChallenge,
  canStart,
  canRevealGift,
  CHALLENGES,
  CHIMNEY_ORDER,
  matchesClueHints,
} from '../src/data.ts';

test('een nieuw avontuur begint bij het eerste spoor', () => {
  const s = freshSave();
  assert.equal(activeChallenge(s.completed)?.id, 1);
  assert.equal(canStart(2, s.completed), false);
  assert.equal(s.medallions.length, 0);
});

test('de dependency map blokkeert overslaan en opent alle volgende uitdagingen in volgorde', () => {
  for (let id = 1; id <= 24; id++) {
    assert.equal(
      canStart(
        id,
        Array.from({ length: id - 1 }, (_, i) => i + 1),
      ),
      true,
    );
    if (id > 1) assert.equal(canStart(id, []), false);
  }
  assert.equal(canStart(5, [1, 2, 3, 4]), true);
  assert.equal(CHALLENGES.length, 24);
  assert.equal(activeChallenge([1, 2, 3, 4])?.id, 5);
});

test('een beschadigd of oud savebestand geeft een bruikbaar avontuur', () => {
  assert.deepEqual(validateSave(null), freshSave());
  assert.deepEqual(validateSave({ version: 0, fish: 500 }), freshSave());
  const s = validateSave({
    version: 1,
    fish: -10,
    health: 999,
    checkpoint: { x: Infinity, y: -99 },
    completed: [1, 1, 25, '2'],
    medallions: [1, 1],
    skills: { doubleJump: 'ja' },
    settings: { volume: 8 },
    explored: ['0,0', '<script>'],
    giftHint: 123,
  });
  assert.equal(s.fish, 0);
  assert.equal(s.health, 3);
  assert.equal(s.checkpoint.x, 725);
  assert.equal(s.checkpoint.y, 280);
  assert.deepEqual(s.completed, [1]);
  assert.deepEqual(s.medallions, [1]);
  assert.deepEqual(s.explored, ['0,0']);
  assert.equal(s.skills.doubleJump, false);
  assert.equal(s.settings.volume, 1);
});

test('de cadeauonthulling vereist alle zes verschillende medaillons en een opgeloste finale', () => {
  assert.equal(canRevealGift([1, 2, 3, 4], [1], false), false);
  assert.equal(canRevealGift([24], [1, 1, 1, 1, 1, 1], true), false);
  assert.equal(canRevealGift([24], [1, 2, 3, 4, 5, 6], false), false);
  assert.equal(canRevealGift([24], [1, 2, 3, 4, 5, 6], true), true);
});

test('een checkpoint kan maar één keer zijn beloning geven', () => {
  const memory = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      setItem: (k: string, v: string) => memory.set(k, v),
      getItem: (k: string) => memory.get(k) || null,
    },
  });
  store.data = freshSave();
  store.complete(1);
  store.complete(1);
  assert.equal(store.data.fish, 1);
  assert.deepEqual(store.data.completed, [1]);
  store.complete(4);
  store.complete(4);
  assert.deepEqual(store.data.medallions, [1]);
  assert.equal(store.storageOk, true);
});

test('opslagen overleeft een herlaadronde met clues, vaardigheden en records', () => {
  const original = freshSave();
  original.clues = ['leaf', 'cloth'];
  original.completed = [1, 2];
  original.fish = 17;
  original.skills.doubleJump = true;
  original.records.balance = 23.5;
  const restored = validateSave(JSON.parse(JSON.stringify(original)));
  assert.deepEqual(restored, original);
});

test('geblokkeerde opslag onderbreekt de spelvoortgang niet', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      setItem: () => {
        throw new Error('opslag geblokkeerd');
      },
    },
  });
  store.data = freshSave();
  assert.doesNotThrow(() => store.complete(1));
  assert.equal(store.storageOk, false);
  assert.deepEqual(store.data.completed, [1]);
});

test('onbekende of dubbele clues in een save kunnen de eerste opdracht niet blokkeren', () => {
  const restored = validateSave({
    version: 1,
    clues: ['onbekend', 'paw', 'paw', 'feather', 'cloth'],
  });
  assert.deepEqual(restored.clues, ['leaf', 'feather', 'cloth']);
});

test('de vier voorwerpaanwijzingen laten precies één kleurvolgorde toe', () => {
  const permutations = (items: string[]): string[][] =>
    items.length
      ? items.flatMap((item, i) =>
          permutations(items.filter((_, index) => index !== i)).map((rest) => [item, ...rest]),
        )
      : [[]];
  assert.deepEqual(permutations(CHIMNEY_ORDER).filter(matchesClueHints), [CHIMNEY_ORDER]);
});
test('oude voortgang blijft behouden bij de overstap van pootafdrukken naar vier kleurclues', () => {
  const saved = validateSave({
    version: 1,
    clues: ['paw', 'feather', 'cloth'],
    completed: [1, 2, 3, 4],
    medallions: [1],
    fish: 31,
    records: { balance: 18 },
  });
  assert.deepEqual(saved.clues, ['leaf', 'feather', 'cloth']);
  assert.deepEqual(saved.completed, [1, 2, 3, 4]);
  assert.deepEqual(saved.medallions, [1]);
  assert.equal(saved.fish, 31);
  assert.equal(saved.records.balance, 18);
  assert.equal(saved.clues.includes('button'), false);
});

test('nieuwe en oude standaardsaves tonen de nieuwe eindhint; eigen teksten blijven bewaard', () => {
  const expected =
    'Je doet je naam eer aan, het is je gelukt! Nu snel dat kado terughalen. Kijk in de BSC-kast in een plastic tas en geniet ervan.';
  assert.equal(freshSave().giftHint, expected);
  const saved = freshSave();
  saved.giftHint = 'Een uitstekend avondmaal.';
  saved.completed = [1, 2, 3, 4];
  saved.fish = 7;
  const migrated = validateSave(saved);
  assert.equal(migrated.giftHint, expected);
  assert.deepEqual(migrated.completed, saved.completed);
  assert.equal(migrated.fish, 7);
  saved.giftHint = 'Mijn eigen verstopplek.';
  assert.equal(validateSave(saved).giftHint, saved.giftHint);
});
