import { escape, icon } from './icons';
import { guideIntro } from './guide-view';
import {
  TRAIL_SIZE,
  TRAIL_PAIRS,
  TRAIL_HINT,
  TRAIL_AID,
  freshTrail,
  cloneTrail,
  moveTrail,
  trailOwner,
  trailConnected,
  trailWon,
  applyTrailHelp,
  type TrailState,
} from './trail-puzzle';

export interface TrailPuzzleHost {
  shell: (name: string, title: string, html: string, wide?: boolean) => void;
  setCleanup: (fn: () => void) => void;
  done: (id: 'factory') => void;
  openShop: () => void;
  helped: boolean;
  hintBought: boolean;
}
let sessionEpoch = 0;
let session: { state: TrailState; undo: TrailState[]; helped: boolean } | undefined;
export function resetTrailPuzzleSession() {
  sessionEpoch++;
  session = undefined;
}

export function openTrailPuzzle(host: TrailPuzzleHost) {
  const epoch = sessionEpoch;
  let closed = false,
    finished = false;
  // Opening the shell first lets the previous view save its latest board during cleanup.
  host.shell(
    'interlude-puzzle',
    'Het spoorbord',
    `
    ${guideIntro('factory')}
    ${host.helped ? `<p class="aid-note">Hulp: het pootspoor staat al goed en blijft vast.</p>` : ''}
    ${host.hintBought ? `<details class="interlude-rules"><summary>Je gekochte hint</summary><p>${escape(TRAIL_HINT)}</p></details>` : ''}
    <p id="trail-progress" class="trail-progress"></p>
    <div id="trail-board" class="trail-board" style="--cols:${TRAIL_SIZE}" role="group" aria-label="Spoorbord met vijf symboolparen"></div>
    <p id="trail-feedback" class="trail-feedback" role="status">Begin bij een teken. Vind ruimte voor alle vijf de sporen.</p>
    <div class="modal-actions"><button class="secondary" id="trail-undo">Ongedaan maken (Z)</button><button class="secondary" id="trail-reset">Begin opnieuw</button><button class="secondary" id="interlude-shop">Hints & hulp</button></div>`,
    true,
  );

  let state = session ? cloneTrail(session.state) : freshTrail(host.helped);
  const undo = session?.undo.map(cloneTrail) || [];
  if (host.helped && !session?.helped) {
    applyTrailHelp(state);
    undo.length = 0;
  }
  let cursor =
    state.selected !== null
      ? state.paths[state.selected].at(-1)!
      : (TRAIL_PAIRS[host.helped ? 1 : 0].ends[0] as number);
  const focus = () =>
    document
      .querySelector<HTMLButtonElement>(`[data-trail="${cursor}"]`)
      ?.focus({ preventScroll: true });
  const render = () => {
    const linked = state.paths.filter((path, pair) => trailConnected(path, pair)).length;
    const filled = state.paths.reduce((sum, path) => sum + path.length, 0);
    document.querySelector('#trail-progress')!.textContent =
      `${linked} / ${TRAIL_PAIRS.length} sporen · ${filled} / ${TRAIL_SIZE ** 2} vakken`;
    document.querySelector('#trail-board')!.innerHTML = Array.from(
      { length: TRAIL_SIZE ** 2 },
      (_, cell) => {
        const endpoint = TRAIL_PAIRS.findIndex((pair) => pair.ends.some((end) => end === cell));
        const owner = trailOwner(state, cell),
          pair = owner >= 0 ? owner : endpoint;
        const definition = pair >= 0 ? TRAIL_PAIRS[pair] : undefined;
        const path = owner >= 0 ? state.paths[owner] : [],
          at = path.indexOf(cell);
        const segments: string[] = [];
        for (const adjacent of [path[at - 1], path[at + 1]]) {
          if (adjacent === undefined) continue;
          segments.push(
            `M50 50 L${50 + ((adjacent % TRAIL_SIZE) - (cell % TRAIL_SIZE)) * 50} ${50 + (Math.floor(adjacent / TRAIL_SIZE) - Math.floor(cell / TRAIL_SIZE)) * 50}`,
          );
        }
        const label = `${Math.floor(cell / TRAIL_SIZE) + 1},${(cell % TRAIL_SIZE) + 1}: ${definition ? definition.name + (endpoint >= 0 ? ', eindpunt' : ', spoor') : 'vrij vak'}${host.helped && owner === 0 ? ', vastgezet door hulp' : ''}`;
        return `<button class="trail-cell ${endpoint >= 0 ? 'trail-endpoint' : ''} ${owner >= 0 ? 'trail-filled' : ''} ${pair >= 0 && state.selected === pair ? 'trail-active' : ''} ${host.helped && owner === 0 ? 'trail-locked' : ''}" data-trail="${cell}" style="--trail-color:${definition?.color || '#c7b78d'}" aria-label="${label}" ${host.helped && owner === 0 ? 'aria-disabled="true"' : ''}><svg class="trail-line" viewBox="0 0 100 100" aria-hidden="true"><path d="${segments.join(' ')}"/></svg>${endpoint >= 0 ? `<span class="trail-symbol">${icon(TRAIL_PAIRS[endpoint].icon)}</span>` : ''}</button>`;
      },
    ).join('');
    document.querySelector<HTMLButtonElement>('#trail-undo')!.disabled = !undo.length;
  };
  const feedback = (text: string) => {
    document.querySelector('#trail-feedback')!.textContent = text;
  };
  const step = (cell: number) => {
    if (closed) return;
    const before = cloneTrail(state),
      result = moveTrail(state, cell, host.helped);
    if (result !== 'blocked') {
      undo.push(before);
      cursor = cell;
    }
    render();
    if (result === 'win') {
      finished = true;
      closed = true;
      session = undefined;
      host.done('factory');
      return;
    }
    const selected = state.selected !== null ? TRAIL_PAIRS[state.selected].name : '';
    const linked = state.paths.filter((path, pair) => trailConnected(path, pair)).length;
    feedback(
      result === 'blocked'
        ? 'Kies een vrij buurvak. Begin een nieuw spoor bij een teken.'
        : linked === TRAIL_PAIRS.length
          ? 'Alle paren zijn verbonden, maar er zijn nog lege vakken. Laat een spoor omlopen.'
          : result === 'connected'
            ? 'Paar verbonden. Kies het volgende teken.'
            : result === 'trim'
              ? 'Spoor teruggenomen. Kies een andere route.'
              : `${selected}spoor: kies het volgende buurvak.`,
    );
    focus();
  };
  const revert = () => {
    if (closed) return;
    const previous = undo.pop();
    if (!previous) return;
    state = previous;
    if (host.helped) applyTrailHelp(state);
    cursor =
      state.selected !== null
        ? state.paths[state.selected].at(-1)!
        : TRAIL_PAIRS[host.helped ? 1 : 0].ends[0];
    render();
    feedback('Laatste stap terug. Probeer een andere route.');
    focus();
  };
  document.querySelector('#trail-board')!.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-trail]');
    if (button) step(Number(button.dataset.trail));
  });
  document.querySelector('#trail-undo')!.addEventListener('click', revert);
  document.querySelector('#trail-reset')!.addEventListener('click', () => {
    state = freshTrail(host.helped);
    undo.length = 0;
    cursor = TRAIL_PAIRS[host.helped ? 1 : 0].ends[0];
    render();
    feedback(
      host.helped
        ? 'De vier vrije sporen zijn hersteld; het pootspoor blijft staan.'
        : 'Het bord is weer leeg. Kies je eerste spoor.',
    );
    focus();
  });
  document.querySelector('#interlude-shop')!.addEventListener('click', host.openShop);
  const keydown = (event: KeyboardEvent) => {
    if (closed || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'KeyZ') {
      event.preventDefault();
      revert();
      return;
    }
    const vector = (
      { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<
        string,
        number[]
      >
    )[event.code];
    if (!vector) return;
    event.preventDefault();
    const [dx, dy] = vector,
      x = (cursor % TRAIL_SIZE) + dx,
      y = Math.floor(cursor / TRAIL_SIZE) + dy;
    if (x < 0 || y < 0 || x >= TRAIL_SIZE || y >= TRAIL_SIZE) return;
    if (state.selected !== null) step(y * TRAIL_SIZE + x);
    else {
      cursor = y * TRAIL_SIZE + x;
      focus();
    }
  };
  window.addEventListener('keydown', keydown);
  render();
  host.setCleanup(() => {
    if (epoch === sessionEpoch && !finished)
      session = { state: cloneTrail(state), undo: undo.map(cloneTrail), helped: host.helped };
    closed = true;
    window.removeEventListener('keydown', keydown);
  });
  if (trailWon(state)) {
    finished = true;
    closed = true;
    session = undefined;
    host.done('factory');
  }
}

// Re-exporting the exact description keeps shop metadata and actual assistance in sync.
export { TRAIL_AID };
