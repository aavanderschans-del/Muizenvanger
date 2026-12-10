import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUIDE_TRIALS, EXTRA_GUIDES, guideFor } from '../src/guide.ts';
import { CHALLENGES, CONFIG } from '../src/data.ts';

const all = [...Object.values(GUIDE_TRIALS), ...Object.values(EXTRA_GUIDES)];

test('iedere speelbare hoofdproef en extra proef heeft een korte uitleg en optionele regels', () => {
  assert.deepEqual(
    Object.keys(GUIDE_TRIALS).map(Number),
    CHALLENGES.map((c) => c.id),
  );
  assert.deepEqual(Object.keys(EXTRA_GUIDES).sort(), ['crane', 'factory', 'mirrors', 'warehouse']);
  for (const guide of all) {
    const sentences = guide.brief.match(/[^.!?]+[.!?]+/g) || [];
    assert.ok(sentences.length >= 2 && sentences.length <= 3, guide.brief);
    assert.ok(guide.brief.length <= 240, `${guide.brief.length}: ${guide.brief}`);
    assert.ok(guide.details.length >= 2);
    assert.ok(guide.details.every((paragraph) => paragraph.length > 30));
  }
  assert.equal(guideFor(0), undefined);
  assert.equal(guideFor('unknown'), undefined);
});
test('ieder winstbericht verbindt de proef met het cadeauspoor zonder de finale te verklappen', () => {
  for (const guide of all) {
    assert.match(guide.story, /cadeau/iu);
    assert.ok(guide.story.length <= 240);
    assert.ok(![guide.brief, ...guide.details, guide.story].join(' ').includes(CONFIG.giftHint));
  }
});
test('de uitgebreide springregels behouden één checkpoint, drie levens en het niveauherstarten', () => {
  for (const id of [5, 8, 9, 18, 19, 20, 23, 24]) {
    const text = guideFor(id)!.details.join(' ');
    assert.match(text, /één checkpoint/);
    assert.match(text, /drie levens/);
    assert.match(text, /na het derde verlies begint alleen deze proef helemaal opnieuw/);
    assert.match(text, /gekochte hulp/);
  }
  assert.match(guideFor(24)!.details.join(' '), /ook met gekochte hulp/);
});
test('de nieuwe extra puzzel noemt geen oude machine-instellingen en de dozenpuzzel telt zeven kratten', () => {
  const trail = guideFor('factory')!;
  assert.doesNotMatch(
    [trail.brief, ...trail.details].join(' '),
    /mengen|verpakken|vertraging|klokfase/iu,
  );
  assert.match(trail.brief, /ieder vak/iu);
  assert.match(guideFor('warehouse')!.brief, /zeven kratten/);
});
