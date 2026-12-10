import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CaptureBuffer } from '../src/capture-input.ts';

test('een F-druk blijft kort geldig over een frame- of faseovergang', () => {
  const input = new CaptureBuffer();
  assert.equal(input.pending(0), false);
  input.press(5);
  assert.equal(input.pending(5), true);
  assert.equal(input.pending(5.15), true);
  assert.equal(input.pending(5.17), false);
});
test('een vangst of pauze consumeert de druk; geen automatische tweede vangst', () => {
  const input = new CaptureBuffer();
  input.press(1);
  input.clear();
  assert.equal(input.pending(1.01), false);
  input.press(1.05);
  assert.equal(input.pending(1.06), true);
  input.clear();
  assert.equal(input.pending(1.07), false);
});
