import { escape, icon, sprite } from './icons';
import { guideIntro } from './guide-view';
import { openTrailPuzzle, resetTrailPuzzleSession } from './trail-puzzle-ui';
import {
  INTERLUDE_PUZZLE_HINTS,
  INTERLUDE_PUZZLE_AID,
  MIRROR_BOARD,
  MIRROR_SOLUTION,
  freshMirrors,
  traceMirrors,
  WAREHOUSE_BOARD,
  warehouseGoals,
  freshWarehouse,
  warehouseDeadCorner,
  moveWarehouse,
  type InterludePuzzleId,
  type WarehouseState,
  type MirrorOrientation,
} from './interlude-puzzles';

let sessionEpoch = 0;
let mirrorSession:
  | { orientations: MirrorOrientation[]; turns: number; trace?: ReturnType<typeof traceMirrors> }
  | undefined;
let warehouseSession: { state: WarehouseState; undo: WarehouseState[] } | undefined;
export function resetInterludePuzzleSessions() {
  sessionEpoch++;
  mirrorSession = warehouseSession = undefined;
  resetTrailPuzzleSession();
}

export interface InterludePuzzleHost {
  shell: (name: string, title: string, html: string, wide?: boolean) => void;
  setCleanup: (fn: () => void) => void;
  done: (id: InterludePuzzleId) => void;
  openShop: () => void;
  helped: boolean;
  hintBought: boolean;
}
function notes(id: InterludePuzzleId, host: InterludePuzzleHost) {
  return `${host.hintBought ? `<p class="aid-note">Hint: ${escape(INTERLUDE_PUZZLE_HINTS[id])}</p>` : ''}${host.helped ? `<p class="aid-note">Hulp actief: ${escape(INTERLUDE_PUZZLE_AID[id])}</p>` : ''}`;
}
function footer() {
  return `<div class="modal-actions"><button class="secondary" id="interlude-shop">Hints & hulp</button></div>`;
}
function bindShop(host: InterludePuzzleHost) {
  document.querySelector('#interlude-shop')!.addEventListener('click', () => host.openShop());
}
export function openInterludePuzzle(id: InterludePuzzleId, host: InterludePuzzleHost) {
  if (id === 'mirrors') openMirrors(host);
  else if (id === 'warehouse') openWarehouse(host);
  else openTrailPuzzle(host);
}

function openMirrors(host: InterludePuzzleHost) {
  const epoch = sessionEpoch;
  let finished = false;
  let orientations = mirrorSession?.orientations || freshMirrors();
  if (host.helped) orientations.splice(0, 2, ...MIRROR_SOLUTION.slice(0, 2));
  let trace: ReturnType<typeof traceMirrors> | undefined = host.helped
    ? traceMirrors(orientations)
    : mirrorSession?.trace;
  let turns = mirrorSession?.turns || 0,
    closed = false;
  host.shell(
    'interlude-puzzle',
    'Spiegellabyrint',
    `
    ${guideIntro('mirrors')}${notes('mirrors', host)}<div class="interlude-grid interlude-mirrors" id="mirror-board" style="--cols:${MIRROR_BOARD.width}" aria-label="Spiegelbord"></div>
    <p id="interlude-feedback" role="status">Nog geen lichtproef. Ontvangers: 0 / 3.</p>
    <div class="modal-actions"><button class="primary" id="mirror-test">${icon('sun')} Lichtproef</button><button class="secondary" id="mirror-reset">Alle spiegels herstellen</button></div>${footer()}`,
    true,
  );
  const render = () => {
    const beam = (x: number, y: number) => {
      const points: string[] = [];
      trace?.path.forEach((p, index, path) => {
        if (p.x !== x || p.y !== y) return;
        const before = path[index - 1],
          after = path[index + 1];
        if (before) points.push(`M${50 + (before.x - x) * 50} ${50 + (before.y - y) * 50} L50 50`);
        if (after) points.push(`M50 50 L${50 + (after.x - x) * 50} ${50 + (after.y - y) * 50}`);
      });
      return points.length ? `<path class="beam-line" d="${points.join(' ')}"/>` : '';
    };
    document.querySelector('#mirror-board')!.innerHTML = Array.from(
      { length: MIRROR_BOARD.width * MIRROR_BOARD.height },
      (_, pos) => {
        const x = pos % MIRROR_BOARD.width,
          y = Math.floor(pos / MIRROR_BOARD.width);
        const mirror = MIRROR_BOARD.mirrors.findIndex((p) => p.x === x && p.y === y);
        const target = MIRROR_BOARD.targets.findIndex((p) => p.x === x && p.y === y);
        const alarm = MIRROR_BOARD.alarms.some((p) => p.x === x && p.y === y);
        const source = x === MIRROR_BOARD.source.x && y === MIRROR_BOARD.source.y;
        const shape =
          mirror >= 0
            ? `<path class="reflector-line" d="${orientations[mirror] === '/' ? 'M20 80 L80 20' : 'M20 20 L80 80'}"/>`
            : target >= 0
              ? `<circle class="receiver-ring" cx="50" cy="50" r="29"/><text x="50" y="58" text-anchor="middle">${'ABC'[target]}</text>`
              : alarm
                ? '<path class="alarm-shape" d="M50 13 L89 82 H11 Z"/><text x="50" y="68" text-anchor="middle">!</text>'
                : source
                  ? '<path class="source-shape" d="M10 28 H50 V12 L87 50 L50 88 V72 H10Z"/>'
                  : '';
        const svg = `<svg viewBox="0 0 100 100" aria-hidden="true">${beam(x, y)}${shape}</svg>`;
        return mirror >= 0
          ? `<button class="interlude-cell mirror-mount" data-mirror="${mirror}" ${host.helped && mirror < 2 ? 'disabled' : ''} aria-label="Spiegel ${mirror + 1}, ${orientations[mirror] === '/' ? 'schuin naar rechtsboven' : 'schuin naar rechtsonder'}${host.helped && mirror < 2 ? ', vastgezet door hulp' : ', draai 90 graden'}">${svg}</button>`
          : `<span class="interlude-cell ${target >= 0 ? `receiver ${trace?.lit.includes(target) ? 'lit' : ''}` : alarm ? 'alarm' : source ? 'beam-source' : ''}">${svg}</span>`;
      },
    ).join('');
  };
  render();
  document.querySelector('#mirror-board')!.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('[data-mirror]');
    if (!button || button.disabled || closed) return;
    const index = Number(button.dataset.mirror);
    orientations[index] = orientations[index] === '/' ? '\\' : '/';
    turns++;
    trace = host.helped ? traceMirrors(orientations) : undefined;
    render();
    document.querySelector('#interlude-feedback')!.textContent =
      `${turns} draaiingen. ${host.helped ? `Voorbeeld: ${trace!.lit.length} / 3 ontvangers; ${trace!.alarm ? 'alarm geraakt' : 'geen alarm'}.` : 'Druk op Lichtproef om je route te controleren.'}`;
  });
  document.querySelector('#mirror-test')!.addEventListener('click', () => {
    if (closed) return;
    trace = traceMirrors(orientations);
    render();
    if (trace.won) {
      finished = true;
      mirrorSession = undefined;
      closed = true;
      host.done('mirrors');
    } else
      document.querySelector('#interlude-feedback')!.textContent =
        `${trace.lit.length} / 3 ontvangers. ${trace.alarm ? 'Alarm! Zoek de spiegel vóór de rode sensor.' : trace.loop ? 'De straal draait in een kring.' : 'De straal verlaat het bord voordat alle ontvangers branden.'} Je kunt blijven draaien; er is geen straf.`;
  });
  document.querySelector('#mirror-reset')!.addEventListener('click', () => {
    orientations = freshMirrors();
    if (host.helped) orientations.splice(0, 2, ...MIRROR_SOLUTION.slice(0, 2));
    turns = 0;
    trace = host.helped ? traceMirrors(orientations) : undefined;
    render();
    document.querySelector('#interlude-feedback')!.textContent =
      'Spiegels hersteld. Plan een nieuwe lichtbaan.';
  });
  bindShop(host);
  host.setCleanup(() => {
    if (epoch === sessionEpoch && !finished) mirrorSession = { orientations, turns, trace };
    closed = true;
  });
}

function openWarehouse(host: InterludePuzzleHost) {
  const epoch = sessionEpoch;
  let finished = false;
  let state = warehouseSession?.state || freshWarehouse(),
    closed = false,
    pulling = false;
  const undo: WarehouseState[] = warehouseSession?.undo || [];
  host.shell(
    'interlude-puzzle',
    'Het krattenmagazijn',
    `
    ${guideIntro('warehouse')}${notes('warehouse', host)}<div class="interlude-grid interlude-warehouse" id="warehouse-board" style="--cols:${WAREHOUSE_BOARD[0].length}" aria-label="Krattenmagazijn"></div>
    <p id="interlude-feedback" role="status">${warehouseGoals.length} kopermerken wachten. Schuif alle kratten op hun plek.</p>
    <div class="interlude-direction-pad"><button class="secondary" data-step="0,-1" aria-label="Loop omhoog">↑</button><button class="secondary" data-step="-1,0" aria-label="Loop links">←</button><button class="secondary" data-step="0,1" aria-label="Loop omlaag">↓</button><button class="secondary" data-step="1,0" aria-label="Loop rechts">→</button></div>
    <div class="modal-actions"><button class="secondary" id="warehouse-undo">Ongedaan maken (Z)</button><button class="secondary" id="warehouse-reset">Begin opnieuw</button>${host.helped ? '<button class="secondary" id="warehouse-pull">Eén keer trekken</button>' : ''}</div>${footer()}`,
    true,
  );
  const snapshot = () => ({ ...state, crates: [...state.crates] });
  const render = () => {
    document.querySelector('#warehouse-board')!.innerHTML = WAREHOUSE_BOARD.flatMap((row, y) =>
      [...row].map((cell, x) => {
        const pos = y * row.length + x,
          crate = state.crates.includes(pos),
          goal = warehouseGoals.includes(pos),
          player = state.player === pos;
        const label =
          cell === '_'
            ? 'Buiten het magazijn'
            : cell === '#'
              ? 'Muur'
              : player
                ? 'Sander'
                : crate
                  ? goal
                    ? 'Krat op doel'
                    : 'Krat'
                  : goal
                    ? 'Doel'
                    : 'Vrij vak';
        const image = player
          ? sprite(0)
          : crate
            ? sprite(22)
            : goal
              ? '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="23"/><circle cx="50" cy="50" r="9"/></svg>'
              : host.helped && warehouseDeadCorner(pos)
                ? '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M35 35 L65 65 M65 35 L35 65"/></svg>'
                : '';
        return `<span class="interlude-cell ${cell === '_' ? 'warehouse-void' : cell === '#' ? 'warehouse-wall' : 'warehouse-floor'} ${crate ? 'warehouse-crate' : ''} ${goal ? 'warehouse-goal' : ''} ${player ? 'warehouse-player' : ''} ${host.helped && warehouseDeadCorner(pos) ? 'dead-corner' : ''}" aria-label="${x + 1},${y + 1}: ${label}">${image}</span>`;
      }),
    ).join('');
    const pull = document.querySelector<HTMLButtonElement>('#warehouse-pull');
    if (pull) {
      pull.disabled = state.pullUsed;
      pull.textContent = state.pullUsed
        ? 'Trekhulp gebruikt'
        : pulling
          ? 'Trekken klaar: kies een stap van de krat af'
          : 'Eén keer trekken';
    }
    document.querySelector<HTMLButtonElement>('#warehouse-undo')!.disabled = !undo.length;
  };
  const step = (dx: number, dy: number) => {
    if (closed) return;
    const before = snapshot(),
      result = moveWarehouse(state, dx, dy, pulling);
    if (result !== 'wall') {
      undo.push(before);
      pulling = false;
    }
    render();
    if (result === 'win') {
      finished = true;
      warehouseSession = undefined;
      closed = true;
      host.done('warehouse');
      return;
    }
    const badCorner = host.helped && state.crates.some((p) => warehouseDeadCorner(p));
    document.querySelector('#interlude-feedback')!.textContent =
      result === 'wall'
        ? 'Daar kun je niet heen. Een krat heeft een vrij vak én ruimte voor Sander nodig.'
        : badCorner
          ? 'Hulp: er staat een krat in een dode hoek. Gebruik Ongedaan maken.'
          : `${state.moves} stappen · ${state.pushes} duwen · ${state.crates.filter((p) => warehouseGoals.includes(p)).length} / ${warehouseGoals.length} doelen.`;
  };
  const revert = () => {
    const before = undo.pop();
    if (before) {
      state = before;
      pulling = false;
      render();
      document.querySelector('#interlude-feedback')!.textContent =
        'Laatste stap teruggedraaid. Je kunt een andere aanpak kiezen.';
    }
  };
  document.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((button) =>
    button.addEventListener('click', () => {
      const [dx, dy] = button.dataset.step!.split(',').map(Number);
      step(dx, dy);
    }),
  );
  document.querySelector('#warehouse-undo')!.addEventListener('click', revert);
  document.querySelector('#warehouse-reset')!.addEventListener('click', () => {
    state = freshWarehouse();
    undo.length = 0;
    pulling = false;
    render();
    document.querySelector('#interlude-feedback')!.textContent =
      'Alle kratten staan weer op hun beginplek.';
  });
  document.querySelector('#warehouse-pull')?.addEventListener('click', () => {
    pulling = !pulling;
    render();
  });
  const keydown = (event: KeyboardEvent) => {
    if (closed || event.altKey || event.ctrlKey || event.metaKey) return;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      w: [0, -1],
      ArrowDown: [0, 1],
      s: [0, 1],
      ArrowLeft: [-1, 0],
      a: [-1, 0],
      ArrowRight: [1, 0],
      d: [1, 0],
    };
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (moves[key] || key === 'z') {
      event.preventDefault();
      if (event.key.toLowerCase() === 'z') revert();
      else step(...moves[key]);
    }
  };
  window.addEventListener('keydown', keydown);
  render();
  bindShop(host);
  host.setCleanup(() => {
    if (epoch === sessionEpoch && !finished) warehouseSession = { state, undo };
    closed = true;
    window.removeEventListener('keydown', keydown);
  });
}
