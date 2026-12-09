import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INTERLUDES, INTERLUDE_IDS, pendingInterlude } from '../src/interludes.ts';
import { freshSave, store, validateSave } from '../src/state.ts';
import { HINT_COST, HELP_COST } from '../src/economy.ts';

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    setItem() {},
    getItem() {
      return null;
    },
  },
});

test('four extras gate their place in the route exactly once', () => {
  assert.deepEqual(
    INTERLUDES.map((x) => x.before),
    [10, 12, 15, 22],
  );
  for (const meta of INTERLUDES) {
    const completed = Array.from({ length: meta.before - 1 }, (_, i) => i + 1);
    assert.equal(pendingInterlude(meta.before, completed, [])?.id, meta.id);
    assert.equal(pendingInterlude(meta.before, completed, [meta.id]), undefined);
    assert.equal(pendingInterlude(meta.before + 1, completed, []), undefined);
    assert.ok(meta.goal.length > 20 && meta.hint.length > 20 && meta.aid.length > 20);
  }
});

test('legacy completed main trials remain playable without revoking progress', () => {
  const completed = Array.from({ length: 24 }, (_, i) => i + 1);
  const s = validateSave({ version: 1, completed, fish: 77, finalSolved: true });
  assert.deepEqual(s.completed, completed);
  assert.equal(s.fish, 77);
  assert.equal(s.finalSolved, true);
  assert.deepEqual(s.interludes, { completed: [], hints: [], assistance: [] });
  for (const meta of INTERLUDES)
    assert.equal(pendingInterlude(meta.before, s.completed, s.interludes.completed), undefined);
});

test('side progress validation removes bad entries without discarding main progress', () => {
  const s = validateSave({
    version: 1,
    completed: [1, 2],
    interludes: {
      completed: ['crane', 'crane', 12, 'invalid'],
      hints: ['mirrors', null],
      assistance: ['warehouse', 'factory', 'warehouse'],
    },
  });
  assert.deepEqual(s.interludes, {
    completed: ['crane'],
    hints: ['mirrors'],
    assistance: ['warehouse', 'factory'],
  });
  assert.deepEqual(s.completed, [1, 2]);
  assert.deepEqual(validateSave(JSON.parse(JSON.stringify(s))), s);
});

test('side purchases are atomic, permanent and cannot farm fish or unlock main skills', () => {
  store.data = freshSave();
  assert.equal(store.buyInterludeHint('mirrors'), false);
  assert.equal(store.buyInterludeHelp('mirrors'), false);
  assert.equal(store.data.fish, 0);
  store.data.fish = HINT_COST + HELP_COST;
  assert.equal(store.buyInterludeHint('mirrors'), true);
  assert.equal(store.buyInterludeHint('mirrors'), true);
  assert.equal(store.data.fish, HELP_COST);
  assert.equal(store.buyInterludeHelp('mirrors'), true);
  assert.equal(store.buyInterludeHelp('mirrors'), true);
  assert.equal(store.data.fish, 0);
  for (const id of INTERLUDE_IDS) {
    store.completeInterlude(id);
    store.completeInterlude(id);
  }
  assert.equal(store.data.fish, 4);
  assert.deepEqual(store.data.completed, []);
  assert.deepEqual(store.data.medallions, []);
  assert.ok(Object.values(store.data.skills).every((v) => !v));
  const reloaded = validateSave(JSON.parse(JSON.stringify(store.data)));
  assert.deepEqual(reloaded.interludes.hints, ['mirrors']);
  assert.deepEqual(reloaded.interludes.assistance, ['mirrors']);
  store.reset();
  assert.deepEqual(store.data.interludes, freshSave().interludes);
});
