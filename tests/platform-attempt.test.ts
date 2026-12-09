import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readPlatformAttempt,
  losePlatformAttempt,
  writePlatformAttempt,
  clearPlatformAttempt,
} from '../src/platform-attempt.ts';
import { campaignPlatformLevel, platformCheckpointIndex } from '../src/platform.ts';
import { freshSave, validateSave } from '../src/state.ts';

for (const id of [5, 8, 9, 18, 19, 20, 23, 24]) {
  test(`trial ${id}: first two losses keep the only checkpoint, third removes it`, () => {
    const level = campaignPlatformLevel(id),
      middle = platformCheckpointIndex(level);
    let attempt = { checkpoint: middle, lives: 3 };
    for (let loss = 1; loss <= 3; loss++) {
      const result = losePlatformAttempt(attempt);
      attempt = result.attempt;
      assert.equal(result.restart, loss === 3);
      assert.deepEqual(attempt, {
        checkpoint: loss === 3 ? 0 : middle,
        lives: loss === 3 ? 3 : 3 - loss,
      });
    }
  });
}
test('legacy flags migrate to one legal flag and keep finished trials replayable', () => {
  const level = campaignPlatformLevel(18),
    middle = platformCheckpointIndex(level);
  assert.deepEqual(readPlatformAttempt(level, { 'checkpoint-18': middle + 4 }, 18), {
    checkpoint: middle,
    lives: 3,
  });
  assert.equal(readPlatformAttempt(level, { 'checkpoint-18': middle - 1 }, 18).checkpoint, 0);
  assert.equal(readPlatformAttempt(level, { 'checkpoint-18': 17 }, 18, true).checkpoint, 0);
  assert.equal(readPlatformAttempt(level, { 'checkpoint-18': NaN }, 18).checkpoint, 0);
});
test('reload preserves remaining lives and third-loss reset without touching rewards or help', () => {
  const save = freshSave(),
    level = campaignPlatformLevel(20),
    middle = platformCheckpointIndex(level);
  save.fish = 17;
  save.assistance = [20];
  save.completed = [1, 2, 3];
  let attempt = { checkpoint: middle, lives: 3 };
  for (let loss = 1; loss <= 3; loss++) {
    attempt = losePlatformAttempt(attempt).attempt;
    writePlatformAttempt(save.records, 20, attempt);
    const reloaded = validateSave(JSON.parse(JSON.stringify(save)));
    assert.deepEqual(readPlatformAttempt(level, reloaded.records, 20), attempt);
    assert.equal(reloaded.fish, 17);
    assert.deepEqual(reloaded.assistance, [20]);
    assert.deepEqual(reloaded.completed, [1, 2, 3]);
  }
  clearPlatformAttempt(save.records, 20);
  assert.deepEqual(readPlatformAttempt(level, save.records, 20, true), { checkpoint: 0, lives: 3 });
});
test('damaged life records cannot grant more than three lives or zero-life softlocks', () => {
  const level = campaignPlatformLevel(5);
  for (const lives of [-5, 0, 1.5, 99, NaN, Infinity]) {
    const records = { 'platform-rules-5': 2, 'platform-lives-5': lives };
    assert.equal(readPlatformAttempt(level, records, 5).lives, 3);
  }
});
