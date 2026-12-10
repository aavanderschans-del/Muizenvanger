import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SecretCode } from '../src/secret-code.ts';
function type(c: SecretCode, s: string, start = 0) {
  return [...s].map((k, i) => c.feed(k, start + i * 100));
}
test('maker code accepts either case only on the complete sequence, and can reopen', () => {
  const c = new SecretCode();
  assert.deepEqual(type(c, 'Snellekat'), [
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    true,
  ]);
  assert.equal(type(c, 'snellekat', 2000).filter(Boolean).length, 1);
});
test('incorrect characters, interruption and slow gaps cannot unlock a partial code', () => {
  const c = new SecretCode();
  assert.equal(type(c, 'snellXekat').some(Boolean), false);
  c.reset();
  type(c, 'snelle');
  c.feed('Escape', 700);
  assert.equal(type(c, 'kat', 800).some(Boolean), false);
  c.reset();
  type(c, 'snelle');
  assert.equal(type(c, 'kat', 5000).some(Boolean), false);
});
test('overlapping start letters and Shift still allow deliberate entry', () => {
  const c = new SecretCode();
  assert.equal(type(c, 'ssnellekat').filter(Boolean).length, 1);
  c.reset();
  c.feed('Shift', 2000);
  assert.equal(type(c, 'SNELLEKAT', 2100).filter(Boolean).length, 1);
});
