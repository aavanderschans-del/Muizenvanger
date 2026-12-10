import { escape } from './icons';
import { guideFor } from './guide';

export function guideParagraphs(paragraphs: readonly string[]) {
  return paragraphs.map((text) => `<p>${escape(text)}</p>`).join('');
}
export function guideDetails(paragraphs: readonly string[] = []) {
  return paragraphs.length
    ? `<details class="full-guide"><summary>Uitgebreide speluitleg</summary>${guideParagraphs(paragraphs)}</details>`
    : '';
}
export function guideIntro(id: number | string) {
  const guide = guideFor(id);
  return guide
    ? `<p class="game-brief">${escape(guide.brief)}</p>${guideDetails(guide.details)}`
    : '';
}
