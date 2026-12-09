const paths: Record<string, string> = {
  book: '<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Z"/><path d="M12 5v15"/>',
  map: '<path d="m9 3-7 3v15l7-3 6 3 7-3V3l-7 3-6-3Z"/><path d="M9 3v15M15 6v15"/>',
  settings:
    '<path d="m9 3 1-2h4l1 2 3 2 2 .3 2 3-1 2v3l1 2-2 3-2 .3-3 2-1 2h-4l-1-2-3-2-2-.3-2-3 1-2v-3l-1-2 2-3L6 5Z"/><circle cx="12" cy="12" r="3"/>',
  target:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  location:
    '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  arrow: '<path d="m9 5 7 7-7 7M3 12h13"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  lock: '<rect x="5" y="10" width="14" height="12" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',
  sound: '<path d="m11 3-6 5H2v8h3l6 5V3Z"/><path d="M15 8a6 6 0 0 1 0 8m3-12a11 11 0 0 1 0 16"/>',
  mute: '<path d="m11 3-6 5H2v8h3l6 5V3Z"/><path d="m16 8 6 8m0-8-6 8"/>',
  bag: '<rect x="5" y="7" width="14" height="15" rx="4"/><path d="M9 7V5a3 3 0 0 1 6 0v2M5 13h14m-9-2v5h4v-5"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
  jump: '<path d="M12 21V4m-6 6 6-6 6 6M4 21h16"/>',
  attack: '<path d="m6 19 13-13 2-4-4 2L4 17m-1-4 8 8m-7-3-2 4"/>',
  sparkle: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>',
  flag: '<path d="M5 22V3m0 1c6-6 8 5 15 0v11c-7 5-9-6-15 0"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5"/>',
  heart:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  paw: '<ellipse cx="5" cy="8" rx="2.3" ry="3.4" transform="rotate(-20 5 8)"/><ellipse cx="10" cy="4" rx="2.3" ry="3.4"/><ellipse cx="16" cy="5" rx="2.3" ry="3.4" transform="rotate(15 16 5)"/><ellipse cx="21" cy="10" rx="2.2" ry="3" transform="rotate(25 21 10)"/><path d="M6 16c3-6 7-9 11-2 4 6 2 9-3 7-6-2-8 3-10-1-.5-1.5 1-3 2-4Z"/>',
};
export function icon(name: string, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="${name === 'paw' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${name === 'paw' ? '0' : '1.7'}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.sparkle}</svg>`;
}
export function sprite(frame: number, cls = '', sheet = 'sprites') {
  const columns = sheet === 'challengeArt' || sheet === 'interludeArt' ? 2 : 6;
  return `<span class="sprite ${sheet === 'challengeArt' ? 'challenge-art' : sheet === 'interludeArt' ? 'interlude-art' : ''} ${cls}" style="--sx:${frame % columns};--sy:${Math.floor(frame / columns)}" aria-hidden="true"></span>`;
}
export function escape(text: string) {
  return text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}
