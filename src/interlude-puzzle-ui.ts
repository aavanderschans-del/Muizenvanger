import { escape, icon } from './icons';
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
  FACTORY_BOARD,
  FACTORY_SOLUTION,
  freshFactorySettings,
  planFactory,
  freshFactoryCycle,
  startFactoryCycle,
  advanceFactoryCycle,
  activateFactory,
  factoryWindow,
  type InterludePuzzleId,
  type WarehouseState,
  type FactoryDirection,
  type MirrorOrientation,
  type FactorySettings,
  type FactoryCycle,
} from './interlude-puzzles';

let sessionEpoch = 0;
let mirrorSession:
  | { orientations: MirrorOrientation[]; turns: number; trace?: ReturnType<typeof traceMirrors> }
  | undefined;
let warehouseSession: { state: WarehouseState; undo: WarehouseState[] } | undefined;
let factorySession: { settings: FactorySettings; cycle: FactoryCycle } | undefined;
export function resetInterludePuzzleSessions() {
  sessionEpoch++;
  mirrorSession = warehouseSession = factorySession = undefined;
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
function rulesOpen() {
  return window.matchMedia('(max-width: 600px)').matches ? '' : 'open';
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
  else openFactory(host);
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
    <details class="interlude-rules" ${rulesOpen()}><summary>Spelregels en tips</summary><p>Richt één lichtstraal door <strong>alle drie de ontvangers A, B en C</strong> in dezelfde lichtproef. Klik of tik op een spiegel om hem 90° te draaien. Rode alarmsensoren mogen nooit geraakt worden. Twee spiegels zijn afleiders. Alle onderdelen staan op de kaart; er is geen verborgen informatie.</p>
    <p>Een / buigt rechts naar boven; een \\ buigt rechts naar beneden. Ontvangers laten de straal door. Kies eerst je route, draai de spiegels en test daarna het licht.</p>
    </details>${notes('mirrors', host)}<div class="interlude-grid interlude-mirrors" id="mirror-board" style="--cols:${MIRROR_BOARD.width}" aria-label="Spiegelbord"></div>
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
    <details class="interlude-rules" ${rulesOpen()}><summary>Spelregels en tips</summary><p>Schuif <strong>${warehouseGoals.length} kratten naar ${warehouseGoals.length} koperen doelen</strong>. Loop met WASD, pijltjes of de knoppen. Je kunt één krat tegelijk vooruit duwen; normaal nooit trekken. Let op de smalle doorgangen en maak ruimte voordat je een krat vastzet.</p>
    <p><strong>Ongedaan maken en opnieuw beginnen zijn altijd gratis en onbeperkt.</strong> Een verkeerde duw kan de route blokkeren, maar je raakt nooit permanent vast.</p>
    </details>${notes('warehouse', host)}<div class="interlude-grid interlude-warehouse" id="warehouse-board" style="--cols:${WAREHOUSE_BOARD[0].length}" aria-label="Krattenmagazijn"></div>
    <p id="interlude-feedback" role="status">${warehouseGoals.length} doelen wachten. Twee schachten en één smalle doorgang: houd ruimte om achter je kratten te komen.</p>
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
          cell === '#'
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
          ? '<circle cx="50" cy="40" r="19"/><path d="M30 30 L30 13 L44 23 M56 23 L70 13 V30 M23 85 Q22 55 50 55 Q78 55 77 85"/>'
          : crate
            ? '<rect x="16" y="16" width="68" height="68" rx="5"/><path d="M20 20 L80 80 M80 20 L20 80"/>'
            : goal
              ? '<circle cx="50" cy="50" r="23"/><circle cx="50" cy="50" r="9"/>'
              : host.helped && warehouseDeadCorner(pos)
                ? '<path d="M35 35 L65 65 M65 35 L35 65"/>'
                : '';
        return `<span class="interlude-cell ${cell === '#' ? 'warehouse-wall' : 'warehouse-floor'} ${crate ? 'warehouse-crate' : ''} ${goal ? 'warehouse-goal' : ''} ${player ? 'warehouse-player' : ''} ${host.helped && warehouseDeadCorner(pos) ? 'dead-corner' : ''}" aria-label="${x + 1},${y + 1}: ${label}"><svg viewBox="0 0 100 100" aria-hidden="true">${image}</svg></span>`;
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

function openFactory(host: InterludePuzzleHost) {
  const epoch = sessionEpoch;
  let finished = false;
  let settings = factorySession?.settings || freshFactorySettings();
  if (host.helped) {
    settings.directions[0] = FACTORY_SOLUTION.directions[0];
    settings.delays[0] = FACTORY_SOLUTION.delays[0];
  }
  const cycle = factorySession?.cycle || freshFactoryCycle();
  let closed = false,
    frame = 0,
    last = 0;
  host.shell(
    'interlude-puzzle',
    'De muizenfabriek',
    `
    <details class="interlude-rules" ${rulesOpen()}><summary>Spelregels en tips</summary><p>Maak een werkende lijn: <strong>mengen → persen → verpakken → uitgang</strong>. Stel bij iedere machine de uitgaande bandrichting en 0–3 tikken vertraging in. Een pakket reist één vak per tik. De bron start op tik 0; de klok herhaalt na 8 tikken. Een machine accepteert alleen haar aangegeven klokfase.</p>
    <p>Werkt de lijn? Dan moet je <strong>drie pakketten afstempelen</strong>. Druk op de knop of spatie zodra de wijzer in het koperen venster staat. Het venster verschuift per pakket. Een fout herstart alleen dit pakket; eerdere goede pakketten blijven bewaard.</p>
    </details>${notes('factory', host)}<div class="interlude-grid interlude-factory" id="factory-board" style="--cols:${FACTORY_BOARD.width}" aria-label="Fabrieksplattegrond"></div>
    <div class="factory-settings">${FACTORY_BOARD.machines.map((machine, index) => `<fieldset><legend>${index + 1}. ${machine.name} · fase ${machine.phase}</legend><label>Bandrichting <select data-direction="${index}" ${host.helped && index === 0 ? 'disabled' : ''}>${(['N', 'E', 'S', 'W'] as const).map((direction) => `<option value="${direction}" ${settings.directions[index] === direction ? 'selected' : ''}>${{ N: 'Omhoog', E: 'Rechts', S: 'Omlaag', W: 'Links' }[direction]}</option>`).join('')}</select></label><label>Vertraging <select data-delay="${index}" ${host.helped && index === 0 ? 'disabled' : ''}>${[0, 1, 2, 3].map((delay) => `<option value="${delay}" ${settings.delays[index] === delay ? 'selected' : ''}>${delay} tikken</option>`).join('')}</select></label></fieldset>`).join('')}</div>
    <p id="interlude-feedback" role="status">Nog geen werkende lijn. Kies richtingen én vertragingen; de bron staat links van Mengen.</p>
    <div class="factory-timing" id="factory-timing" aria-label="Tijdvenster"><span id="factory-window"></span><i id="factory-pointer"></i></div><p id="factory-cycles">0 / 3 pakketten goed</p>
    <div class="modal-actions"><button class="primary" id="factory-run">Lijn starten / pakket opnieuw</button><button class="secondary" id="factory-activate" disabled>Afstempelen (spatie)</button><button class="secondary" id="factory-reset">Alles opnieuw instellen</button></div>${footer()}`,
    true,
  );
  let plan = planFactory(settings),
    renderedTick = -1;
  const renderBoard = (tick = -1) => {
    renderedTick = tick;
    const parcel = [...plan.path].reverse().find((p) => p.tick <= tick);
    document.querySelector('#factory-board')!.innerHTML = Array.from(
      { length: FACTORY_BOARD.width * FACTORY_BOARD.height },
      (_, pos) => {
        const x = pos % FACTORY_BOARD.width,
          y = Math.floor(pos / FACTORY_BOARD.width),
          machine = FACTORY_BOARD.machines.findIndex((p) => p.x === x && p.y === y);
        const source = x === FACTORY_BOARD.source.x && y === FACTORY_BOARD.source.y,
          outlet = x === FACTORY_BOARD.outlet.x && y === FACTORY_BOARD.outlet.y;
        const arrow =
          machine >= 0 ? { N: '↑', E: '→', S: '↓', W: '←' }[settings.directions[machine]] : '';
        return `<span class="interlude-cell ${machine >= 0 ? 'factory-machine' : source ? 'factory-source' : outlet ? 'factory-outlet' : ''} ${parcel?.x === x && parcel?.y === y ? 'factory-parcel' : ''}">${machine >= 0 ? `<b>${machine + 1}</b><span>${arrow}</span>` : source ? 'IN →' : outlet ? 'UIT' : ''}</span>`;
      },
    ).join('');
  };
  const feedback = (text: string) => {
    document.querySelector('#interlude-feedback')!.textContent = text;
  };
  const updateControls = () => {
    document
      .querySelectorAll<HTMLSelectElement>('[data-direction],[data-delay]')
      .forEach((select) => {
        select.disabled =
          cycle.status === 'running' ||
          (host.helped && (select.dataset.direction === '0' || select.dataset.delay === '0'));
      });
    document.querySelector<HTMLButtonElement>('#factory-activate')!.disabled =
      cycle.status !== 'running';
    document.querySelector<HTMLButtonElement>('#factory-run')!.disabled =
      cycle.status === 'running';
    document.querySelector('#factory-cycles')!.textContent =
      `${cycle.successes} / 3 pakketten goed`;
    const window = factoryWindow(cycle, host.helped);
    const target = document.querySelector<HTMLElement>('#factory-window')!;
    target.style.left = `${((window.center - window.radius) / 4.1) * 100}%`;
    target.style.width = `${((window.radius * 2) / 4.1) * 100}%`;
  };
  const start = () => {
    plan = planFactory(settings);
    renderBoard();
    if (!startFactoryCycle(cycle, settings)) {
      feedback(plan.reason);
      return;
    }
    feedback(
      `Pakket ${cycle.successes + 1}: volg de wijzer en druk alleen in het koperen venster.`,
    );
    updateControls();
    if (window.matchMedia('(max-width: 600px)').matches)
      document.querySelector('#factory-timing')!.scrollIntoView({ block: 'center' });
  };
  const activate = () => {
    if (closed || cycle.status !== 'running') return;
    const good = activateFactory(cycle, host.helped);
    updateControls();
    if (cycle.successes === 3) {
      finished = true;
      factorySession = undefined;
      closed = true;
      host.done('factory');
    } else
      feedback(
        good
          ? 'Goed afgestempeld. Start het volgende pakket; het venster verschuift.'
          : 'Te vroeg of te laat. Je eerdere goede pakketten blijven staan. Start dit pakket opnieuw.',
      );
  };
  const redrawTiming = () => {
    document.querySelector<HTMLElement>('#factory-pointer')!.style.left =
      `${Math.min(100, (cycle.elapsed / 4.1) * 100)}%`;
    const tick = Math.min(plan.ticks, Math.floor((cycle.elapsed / 2.8) * plan.ticks));
    if (tick !== renderedTick) renderBoard(tick);
  };
  const animate = (now: number) => {
    if (closed) return;
    const delta = last ? (now - last) / 1000 : 0;
    last = now;
    const wasRunning = cycle.status === 'running';
    advanceFactoryCycle(cycle, delta, host.helped);
    if (wasRunning) {
      redrawTiming();
      if (cycle.status === 'miss') {
        feedback(
          'Venster gemist. Je eerdere goede pakketten blijven staan. Start dit pakket opnieuw.',
        );
        updateControls();
      }
    }
    frame = requestAnimationFrame(animate);
  };
  document.querySelectorAll<HTMLSelectElement>('[data-direction]').forEach((select) =>
    select.addEventListener('change', () => {
      settings.directions[Number(select.dataset.direction)] = select.value as FactoryDirection;
      plan = planFactory(settings);
      renderBoard();
    }),
  );
  document.querySelectorAll<HTMLSelectElement>('[data-delay]').forEach((select) =>
    select.addEventListener('change', () => {
      settings.delays[Number(select.dataset.delay)] = Number(select.value);
      plan = planFactory(settings);
      renderBoard();
    }),
  );
  document.querySelector('#factory-run')!.addEventListener('click', start);
  document.querySelector('#factory-activate')!.addEventListener('click', activate);
  document.querySelector('#factory-reset')!.addEventListener('click', () => {
    settings = freshFactorySettings();
    if (host.helped) {
      settings.directions[0] = FACTORY_SOLUTION.directions[0];
      settings.delays[0] = FACTORY_SOLUTION.delays[0];
    }
    Object.assign(cycle, freshFactoryCycle());
    document
      .querySelectorAll<HTMLSelectElement>('[data-direction]')
      .forEach((select) => (select.value = settings.directions[Number(select.dataset.direction)]));
    document
      .querySelectorAll<HTMLSelectElement>('[data-delay]')
      .forEach((select) => (select.value = String(settings.delays[Number(select.dataset.delay)])));
    plan = planFactory(settings);
    renderBoard();
    updateControls();
    redrawTiming();
    feedback('Fabriek hersteld. Plan de bandrichtingen en klokfasen opnieuw.');
  });
  const keydown = (event: KeyboardEvent) => {
    if (
      event.code === 'Space' &&
      !event.repeat &&
      !closed &&
      !(event.target instanceof HTMLSelectElement)
    ) {
      event.preventDefault();
      activate();
    }
  };
  window.addEventListener('keydown', keydown);
  updateControls();
  renderBoard();
  bindShop(host);
  frame = requestAnimationFrame(animate);
  host.setCleanup(() => {
    if (epoch === sessionEpoch && !finished) {
      if (cycle.status === 'running') {
        cycle.status = 'idle';
        cycle.elapsed = 0;
      }
      factorySession = { settings, cycle };
    }
    closed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', keydown);
  });
}
