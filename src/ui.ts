import {
  CHAPTERS,
  CHALLENGES,
  CLUES,
  CHIMNEYS,
  CLUE_COLORS,
  matchesClueHints,
  SKILLS,
  activeChallenge,
  chapterUnlocked,
  challengeChapter,
  canRevealGift,
  BOSS_IDS,
  type Skill,
} from './data';
import { store, events, emit } from './state';
import { controls } from './controls';
import { clearPlatformAttempt } from './platform-attempt';
import { audio } from './audio';
import { icon, sprite, escape } from './icons';
import { guideFor } from './guide';
import { guideDetails, guideIntro, guideParagraphs } from './guide-view';
import { HINT_COST, HELP_COST, finalScore } from './economy';
import {
  PUZZLES,
  WORLD_NOTES,
  MAZE,
  freshMaze,
  mazePatrols,
  mazeGateOpen,
  MAZE_AID,
  type MazeState,
  moveMaze,
  matchesPuzzle,
} from './puzzles';

import { INTERLUDES, isInterludeId, type InterludeId } from './interludes';
import { openInterludePuzzle, resetInterludePuzzleSessions } from './interlude-puzzle-ui';

interface Dialog {
  title: string;
  text: string;
  details?: readonly string[];
  frame?: number;
  sheet?: string;
  button?: string;
  after?: () => void;
}
export class GameUI {
  modal: string | null = null;
  modalCleanup?: () => void;
  activeId = 1;
  interludeId: InterludeId | null = null;
  roofTrial: number | null = null;
  mazeSession?: MazeState;
  dialogAfter?: () => void;
  previousFocus?: HTMLElement;
  toastTimer = 0;
  mapData?: {
    x: number;
    y: number;
    path?: { x: number; y: number; width: number }[];
    goal?: { x: number; y: number };
    explored: string[];
    markers: { x: number; y: number; color: string }[];
  };
  constructor() {
    document.querySelector('#app')!.innerHTML = `
      <header class="site-header">
        <a class="brand" href="" aria-label="Sander Kat, startpagina">${icon('paw')}<span>Sander Kat</span></a>
        <p class="game-subtitle">De Grote Muizenjacht</p>
        <nav aria-label="Spelmenu"><button class="nav-button" data-open="journal" aria-label="Dagboek">${icon('book')}<span>Dagboek</span></button><button class="nav-button" data-open="map" aria-label="Kaart">${icon('map')}<span>Kaart</span></button><button class="icon-button" data-open="settings" aria-label="Instellingen">${icon('settings')}</button></nav>
      </header>
      <main class="game-layout">
        <section class="game-frame" aria-label="Speelveld van Het Dakendorp">
          <div id="game" role="application" aria-label="Sander Kat. Beweeg met WASD of pijltjes. E om te onderzoeken. Spatie om te springen." tabindex="0"></div>
          <div class="loading" id="loading"><span class="loader-paw">${icon('paw')}</span><h2>Het avontuur wordt wakker…</h2><p>De daken liggen er klaar voor.</p></div>
          <div class="health-hud"><div id="hearts" aria-label="3 levens"></div><span class="hud-divider"></span><span class="fish-count">${sprite(14)}<b id="fish">0</b></span></div>
          <button class="minimap" data-open="map" aria-label="Open de wereldkaart"><canvas id="minimap" width="240" height="170"></canvas><span>N</span><small>${icon('expand')}</small></button>
          <div id="challenge-hud" class="challenge-hud" hidden></div>
          <div class="area-label">${icon('location')}<div><strong>Het Dakendorp</strong><span>Volg het spoor over de daken.</span></div></div>
          <button id="interact-prompt" class="interact-prompt" hidden><kbd>E</kbd><span>Onderzoeken</span></button>
          <div class="canvas-tools"><button id="sound-button" class="canvas-tool" aria-label="Geluid aanzetten">${icon('mute')}</button><button id="fullscreen-button" class="canvas-tool" aria-label="Volledig scherm">${icon('expand')}</button></div>
          <div class="mobile-controls" id="mobile-controls"><div class="joystick" id="joystick" aria-label="Virtuele joystick"><span id="joystick-knob"></span></div><div class="touch-actions"><button class="touch-small" data-hold="sprint" aria-label="Sprinten">${icon('arrow')}</button><button data-action="special" aria-label="Speciale vaardigheid">${icon('sparkle')}</button><button data-action="attack" aria-label="Vangen">${icon('attack')}</button><button data-action="jump" aria-label="Springen">${icon('jump')}</button><button class="touch-interact" data-action="interact" aria-label="Onderzoeken">E</button></div></div>
        </section>
        <aside class="mission-panel" aria-label="Missie en voortgang"><div id="mission-content"></div><div class="chapter-footer"><span class="chapter-art" aria-hidden="true">${sprite(15)}</span><p>Elke pootafdruk<br>is een nieuw begin.</p><span class="chapter-number">01 / 06</span></div></aside>
      </main>
      <footer class="controls-legend"><div><span class="key-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span>Bewegen</span></div><div><kbd>E</kbd><span>Onderzoeken</span></div><div><kbd>Spatie</kbd><span>Springen</span></div><div><kbd>Shift</kbd><span>Sprinten</span></div><div><kbd>F</kbd><span>Vangen</span></div><div><kbd>I</kbd><span>Inventaris</span></div><div><kbd>Esc</kbd><span>Pauze</span></div><span class="save-status" id="save-status">${icon('check')} Lokaal opgeslagen</span></footer>
      <div id="toast" class="toast" role="status" aria-live="polite" hidden></div>
      <div id="modal-root"></div>
    `;
    document
      .querySelectorAll<HTMLButtonElement>('[data-open]')
      .forEach((b) => (b.onclick = () => this.open(b.dataset.open!)));
    document
      .querySelector('#interact-prompt')!
      .addEventListener('click', () =>
        controls.trigger(
          document.querySelector<HTMLButtonElement>('#interact-prompt')!.dataset.capture === 'true'
            ? 'attack'
            : 'interact',
        ),
      );
    document.querySelector('#sound-button')!.addEventListener('click', () => {
      audio.unlock();
      store.change((s) => (s.settings.muted = !s.settings.muted));
      audio.sync();
    });
    document.querySelector('#fullscreen-button')!.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        this.toast('Volledig scherm is niet beschikbaar in deze browser.');
      }
    });
    events.addEventListener('roof-trial', (e) => {
      this.roofTrial = (e as CustomEvent<number | null>).detail;
      this.render();
    });
    events.addEventListener('campaign-active', (e) => {
      this.activeId = (e as CustomEvent<number>).detail;
      this.render();
    });
    events.addEventListener('interlude-active', (e) => {
      this.interludeId = (e as CustomEvent<InterludeId | null>).detail;
      this.render();
    });
    events.addEventListener('open-interlude-puzzle', (e) => {
      const id = (e as CustomEvent).detail;
      if (isInterludeId(id)) this.interludePuzzle(id);
    });
    store.addEventListener('reset', () => {
      this.interludeId = null;
      this.mazeSession = undefined;
      resetInterludePuzzleSessions();
    });
    events.addEventListener('open', (e) => this.open((e as CustomEvent).detail));
    events.addEventListener('close', () => this.close());
    events.addEventListener('autopause', () => {
      if (!this.modal) this.open('settings');
    });
    events.addEventListener('dialog', (e) => this.dialog((e as CustomEvent<Dialog>).detail));
    events.addEventListener('toast', (e) => this.toast((e as CustomEvent).detail));
    events.addEventListener('ready', () => {
      document.querySelector('#loading')!.classList.add('loaded');
      if (!store.data.introSeen) this.intro();
    });
    events.addEventListener('prompt', (e) => {
      const p = document.querySelector<HTMLButtonElement>('#interact-prompt')!,
        text = (e as CustomEvent).detail;
      p.hidden = !text;
      const capture = typeof text === 'string' && text.startsWith('F · ');
      p.dataset.capture = String(capture);
      p.querySelector('kbd')!.textContent = capture ? 'F' : 'E';
      p.querySelector('span')!.textContent = capture ? text.slice(4) : text || '';
    });
    events.addEventListener('map', (e) => {
      this.mapData = (e as CustomEvent).detail;
      this.drawMap(document.querySelector('#minimap')!);
      const large = document.querySelector<HTMLCanvasElement>('#large-map');
      if (large) this.drawMap(large);
    });
    events.addEventListener('challenge-hud', (e) => {
      const el = document.querySelector<HTMLElement>('#challenge-hud')!;
      const detail = (e as CustomEvent).detail;
      el.hidden = !detail;
      el.innerHTML = detail || '';
    });
    store.addEventListener('change', () => this.render());
    store.addEventListener('saved', () => {
      const el = document.querySelector('#save-status')!;
      el.innerHTML = store.storageOk
        ? `${icon('check')} Lokaal opgeslagen`
        : `${icon('flag')} Opslaan niet beschikbaar`;
    });
    this.bindTouch();
    this.render();
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Tab' || !this.modal) return;
      const list = [
        ...document.querySelectorAll<HTMLElement>(
          '.modal button:not([disabled]),.modal input,.modal select,.modal textarea',
        ),
      ];
      if (!list.length) return;
      const first = list[0],
        last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }
  render() {
    const s = store.data,
      current = activeChallenge(s.completed),
      n = s.completed.filter((c) => c <= 4).length;
    const hearts = document.querySelector('#hearts')!;
    hearts.innerHTML = [0, 1, 2]
      .map((i) => icon('heart', i < s.health ? 'filled-heart' : 'empty-heart'))
      .join('');
    hearts.setAttribute('aria-label', `${s.health} van 3 levens`);
    document.querySelector('#fish')!.textContent = String(s.fish);
    if (s.chapter === 0) this.activeId = this.roofTrial ?? Math.min(4, current?.id || 4);
    const chapter = CHAPTERS[s.chapter],
      chapterChallenges = CHALLENGES.filter((c) => challengeChapter(c.id) === s.chapter),
      extras = INTERLUDES.filter((item) => item.chapter === s.chapter),
      total = chapterChallenges.length + extras.length,
      done =
        chapterChallenges.filter((c) => s.completed.includes(c.id)).length +
        extras.filter((item) => s.interludes.completed.includes(item.id)).length,
      extra = INTERLUDES.find((item) => item.id === this.interludeId),
      selected = extra || CHALLENGES[this.activeId - 1] || current,
      selectedDone = extra
        ? s.interludes.completed.includes(extra.id)
        : s.completed.includes((selected?.id || 0) as number);
    document.querySelector('.area-label strong')!.textContent = chapter.name;
    document.querySelector('.area-label span')!.textContent =
      selected?.goal || 'Alle sporen leiden naar het cadeau.';
    document.querySelector('.chapter-number')!.textContent = `0${s.chapter + 1} / 06`;
    document.querySelector('#mission-content')!.innerHTML = `
      <div class="chapter-title"><span class="chapter-icon">${icon('location')}</span><h1>${chapter.name}</h1></div><div class="chapter-meta"><span>Hoofdstuk ${s.chapter + 1} van 6</span><span class="sun-mark" aria-hidden="true">${icon('sun')}</span></div>
      <div class="panel-rule"></div>
      <section class="objective"><div class="objective-title">${icon(selectedDone ? 'check' : 'target')}<h2>${selected?.name || 'Het cadeau is terecht!'}</h2></div><p>${selected?.goal || 'Leg je medaillons in de toren om het laatste geheim te onthullen.'}</p></section>
      <div class="clue-list">${s.chapter === 0 && n === 0 ? CLUES.map((c) => `<div class="clue-row ${s.clues.includes(c.id) ? 'found' : ''}" style="--clue-color:${CLUE_COLORS[c.color]}">${sprite(c.frame, '', c.sheet)}<span>${c.name}</span><span class="check-box">${s.clues.includes(c.id) ? icon('check') : ''}</span></div>`).join('') : `<div class="mission-illustration">${sprite(done === total ? 15 : s.chapter === 0 && n === 3 ? 6 : 1)}</div><p class="mission-tip">${selectedDone ? escape(guideFor(extra?.id ?? this.activeId)?.story || 'Een spoor dichter bij het cadeau.') : `Volgend spoor: ${escape(selected?.reward || 'het verdwenen cadeau')}.`}</p>`}</div>
      <div class="chapter-progress"><h3>Hoofdstukvoortgang</h3><div class="progress-track">${chapterChallenges.map((c) => `<button aria-label="Uitdaging ${c.id}: ${c.name}${s.completed.includes(c.id) ? ', voltooid' : ''}" data-challenge-info="${c.id}" class="progress-step ${s.completed.includes(c.id) ? 'done' : this.activeId === c.id ? 'current' : ''}">${s.completed.includes(c.id) ? icon('check') : c.id}</button>`).join('')}</div><span>${done} van ${total} uitdagingen voltooid</span></div>
      ${extras.map((item) => `<button class="journal-link extra-trial ${this.interludeId === item.id ? 'selected' : ''}" data-interlude="${item.id}" ${!s.completed.includes(item.before - 1) ? 'disabled' : ''}>${icon(s.interludes.completed.includes(item.id) ? 'check' : 'sparkle')} Extra: ${item.name}</button>`).join('')}
      <button class="journal-link" data-guide>${icon('book')} Speluitleg</button><button class="journal-link" data-journal>${icon('book')} Bekijk je dagboek ${icon('arrow')}</button>
      ${(extra ? extra.id !== 'crane' : [7, 11, 15, 17, 21].includes(this.activeId)) ? '<button class="journal-link" data-trial>Open deze puzzel</button>' : ''}<button class="journal-link" data-aid>${sprite(14)} Hints & hulp · ${s.fish} visjes</button>`;
    document.querySelector('[data-guide]')!.addEventListener('click', () => this.spelUitleg());
    document.querySelector('[data-journal]')!.addEventListener('click', () => this.open('journal'));
    document
      .querySelector('[data-trial]')
      ?.addEventListener('click', () =>
        extra ? this.interludePuzzle(extra.id) : this.trialPuzzle(),
      );
    document.querySelectorAll<HTMLButtonElement>('[data-interlude]').forEach(
      (b) =>
        (b.onclick = () => {
          this.close();
          emit('start-interlude', b.dataset.interlude);
        }),
    );
    document.querySelector('[data-aid]')!.addEventListener('click', () => this.inventory());
    document.querySelectorAll<HTMLButtonElement>('[data-challenge-info]').forEach(
      (b) =>
        (b.onclick = () => {
          const c = CHALLENGES[Number(b.dataset.challengeInfo) - 1];
          this.dialog({ title: c.name, text: `${c.goal} Beloning: ${c.reward}.`, frame: 17 });
        }),
    );
    const sound = document.querySelector('#sound-button')!;
    sound.innerHTML = icon(s.settings.muted ? 'mute' : 'sound');
    sound.setAttribute('aria-label', s.settings.muted ? 'Geluid aanzetten' : 'Geluid uitzetten');
    document.body.classList.toggle('force-touch', s.settings.mobileControls);
    document.body.classList.toggle('reduced-motion', s.settings.reducedMotion);
  }
  shell(name: string, title: string, content: string, wide = false) {
    this.modalCleanup?.();
    this.modalCleanup = undefined;
    if (!this.modal) this.previousFocus = document.activeElement as HTMLElement;
    this.modal = name;
    controls.blocked = true;
    controls.clear();
    document.querySelector('#modal-root')!.innerHTML =
      `<div class="modal-backdrop"><section class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close icon-button" aria-label="Sluiten">${icon('close')}</button><h2 id="modal-title">${title}</h2>${content}</section></div>`;
    document.querySelector('.modal-close')!.addEventListener('click', () => this.close());
    document.querySelector<HTMLElement>('.modal button, .modal input')?.focus();
  }
  close() {
    this.modalCleanup?.();
    this.modalCleanup = undefined;
    const after = this.dialogAfter;
    this.dialogAfter = undefined;
    this.modal = null;
    document.querySelector('#modal-root')!.innerHTML = '';
    controls.blocked = false;
    controls.clear();
    this.previousFocus?.focus({ preventScroll: true });
    this.previousFocus = undefined;
    if (this.roofTrial === 3) {
      this.roofTrial = null;
      this.render();
    }
    after?.();
  }
  open(name: string) {
    audio.unlock();
    audio.play('click');
    if (name === 'level-picker') {
      this.dialogAfter = undefined;
      this.levelPicker();
      return;
    }
    if (this.modal === 'dialog') {
      if (name === 'settings') this.close();
      return;
    }
    if (this.modal === name || (name === 'settings' && this.modal)) {
      this.close();
      return;
    }
    if (name === 'journal') this.journal();
    else if (name === 'inventory') this.inventory();
    else if (name === 'map') this.worldMap();
    else if (name === 'admin') this.admin();
    else if (name === 'guide') this.spelUitleg();
    else if (name === 'chimneys') this.chimneys();
    else if (name === 'trial-puzzle') this.trialPuzzle();
    else if (name === 'finale') this.finale();
    else this.settings();
  }
  dialog(d: Dialog) {
    this.dialogAfter = d.after;
    this.shell(
      'dialog',
      escape(d.title),
      ` ${d.details?.length ? '' : `<div class="dialog-art">${sprite(d.frame ?? 0, '', d.sheet)}</div>`}<p class="dialog-text">${escape(d.text)}</p>${guideDetails(d.details)}<button class="primary dialog-continue">${escape(d.button || 'Verder op pad')} ${icon('arrow')}</button>`,
    );
    document.querySelector('.dialog-continue')!.addEventListener('click', () => this.close());
  }
  intro() {
    this.dialog({
      title: 'Het cadeau is verdwenen.',
      text: 'De muizen hebben Sanders cadeau verstopt. Volg hun aanwijzingen door zes gebieden en verzamel de zes medaillons. Spaar je visjes of gebruik ze voor hints en hulp.',
      details: [
        'Zoek eerst de vier gekleurde voorwerpen op het plein. E onderzoekt een voorwerp; in het dagboek blijven alle gevonden aanwijzingen bewaard.',
        'Een hint kost twee visjes, hulp bij een proef drie. Elke overgebleven vis is aan het einde honderd punten waard. De kaart laat je terugreizen naar eerdere proeven.',
      ],
      frame: 0,
      button: 'Begin de jacht',
      after: () => {
        audio.unlock();
        store.change((s) => (s.introSeen = true));
        this.toast('Zoek vier gekleurde voorwerpen. Loop erheen en druk op E.');
      },
    });
  }
  toast(text: string) {
    const el = document.querySelector<HTMLElement>('#toast')!;
    el.textContent = text;
    el.hidden = false;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (el.hidden = true), 4300);
  }
  journal(tab = 'clues') {
    const s = store.data;
    const tabs = `<div class="tabs">${[
      ['clues', 'Aanwijzingen'],
      ['wanted', 'Gezochte muizen'],
      ['records', 'Records'],
    ]
      .map(
        ([id, t]) =>
          `<button data-tab="${id}" class="${tab === id ? 'selected' : ''}">${t}</button>`,
      )
      .join('')}</div>`;
    let body = '';
    if (tab === 'clues')
      body = `<p class="muted">Samen wijzen deze sporen de weg naar je cadeau.</p><div class="journal-entries">${CLUES.map((c) => `<article class="journal-entry ${s.clues.includes(c.id) ? '' : 'undiscovered'}">${sprite(c.frame, '', c.sheet)}<div><h3>${s.clues.includes(c.id) ? c.name : 'Een spoor om te vinden'}</h3><p>${s.clues.includes(c.id) ? escape(c.note) : 'Verken het Dakendorp. Ook een slimme dief laat sporen achter.'}</p></div>${s.clues.includes(c.id) ? icon('check') : icon('lock')}</article>`).join('')}${s.completed.includes(3) ? '<article class="journal-entry"><div><h3>Codefragment 1</h3><p>Het blad wijst de weg. Bewaar dit voor de medaillonpuzzel in de Klokkentoren.</p></div></article>' : ''}</div>`;
    if (tab === 'clues')
      body += `<div class="journal-entries">${s.worldClues
        .filter((note) => WORLD_NOTES[note])
        .map(
          (note) =>
            `<article class="journal-entry"><div><h3>Een bewaard spoor</h3><p>${escape(WORLD_NOTES[note])}</p></div></article>`,
        )
        .join('')}</div>`;
    if (tab === 'clues')
      body += `<details class="trail-journal"><summary>De route naar het cadeau · ${s.completed.length + s.interludes.completed.length} gevonden sporen</summary>${s.completed.map((id) => `<article class="journal-entry"><div><h3>${escape(CHALLENGES[id - 1].name)}</h3><p>${escape(guideFor(id)?.story || '')}</p></div></article>`).join('')}${s.interludes.completed.map((id) => `<article class="journal-entry"><div><h3>${escape(INTERLUDES.find((item) => item.id === id)!.name)}</h3><p>${escape(guideFor(id)?.story || '')}</p></div></article>`).join('')}</details>`;
    if (tab === 'wanted')
      body = `<div class="wanted-list">${CHAPTERS.map((c, i) => `<article>${sprite(i === 0 && s.medallions.includes(1) ? 8 : i === 2 ? 9 : 6)}<div><h3>${c.mouse}</h3><p>${c.name}</p><small>${s.medallions.includes(i + 1) ? 'Gevangen' : chapterUnlocked(i, s.completed) ? 'Nog op vrije voeten' : 'Gebied nog afgesloten'}</small></div>${s.medallions.includes(i + 1) ? icon('check') : ''}</article>`).join('')}</div>`;
    if (tab === 'records')
      body = `<div class="record-list"><div><span>Speeltijd</span><strong>${Math.floor(s.playSeconds / 60)} min</strong></div><div><span>Waslijnrecord</span><strong>${s.records.balanceV2 ? `${s.records.balanceV2.toFixed(1)} s` : 'Nog geen poging'}</strong></div><div><span>Rinus gevangen in</span><strong>${s.records.rinus ? `${s.records.rinus.toFixed(1)} s` : 'Nog op vrije voeten'}</strong></div><div><span>Voltooide uitdagingen</span><strong>${s.completed.length + s.interludes.completed.length} / 28</strong></div><div><span>Ontdekte daken</span><strong>${Math.min(100, Math.round((s.explored.length / 180) * 100))}%</strong></div></div>`;
    this.shell(
      'journal',
      'Het opsporingsdagboek',
      tabs +
        body +
        `<div class="modal-actions"><button class="secondary" id="journal-inventory">${icon('bag')} Open je inventaris</button></div>`,
      true,
    );
    document.querySelector('#journal-inventory')!.addEventListener('click', () => this.inventory());
    document
      .querySelectorAll<HTMLButtonElement>('[data-tab]')
      .forEach((b) => (b.onclick = () => this.journal(b.dataset.tab)));
  }
  inventory() {
    const s = store.data,
      main = CHALLENGES[this.activeId - 1] || activeChallenge(s.completed) || CHALLENGES[23],
      extra = INTERLUDES.find((item) => item.id === this.interludeId),
      c = extra || main;
    const helped = extra
        ? s.interludes.assistance.includes(extra.id)
        : s.assistance.includes(main.id),
      hinted = extra ? s.interludes.hints.includes(extra.id) : s.hints.includes(main.id);
    this.shell(
      'inventory',
      'Wat zit er in je tas?',
      `
      <div class="inventory-summary"><div>${sprite(14)}<strong>${s.fish}</strong><span>visjes</span></div><div>${sprite(15)}<strong>${s.medallions.length} / 6</strong><span>medaillons</span></div><div>${sprite(17)}<strong>${s.completed.length + s.interludes.completed.length} / 28</strong><span>proeven</span></div></div>
      <p>Een hint kost ${HINT_COST} visjes, hulp ${HELP_COST}. Elke overgebleven vis is aan het einde <strong>100 punten</strong> waard.</p><details class="full-guide"><summary>Visjes en eindscore</summary><p>Je verdient één vis per nieuwe proef, één extra per hoofdbaas en twee te vinden per gebied: maximaal 46. Opnieuw spelen geeft geen nieuwe beloning. Je huidige mogelijke eindscore: <strong>${finalScore(s)}</strong>.</p></details>
      <h3>${extra ? 'Extra proef' : c.id}. ${c.name}</h3>${helped && c.id === 1 ? '<p class="aid-note">Groen blad: links op het plein. Blauwe knoop: bij de middelste schoorstenen bovenaan. Gele veer: rechtsonder. Rode sjaal: rechtsboven bij de gevel.</p>' : ''}
      <div class="hint-shop"><div><h3>Een aanwijzing</h3><p>${hinted ? 'Je hebt deze hint al gekocht. Opnieuw lezen is gratis.' : `Een hint kost ${HINT_COST} visjes.`}</p></div><button id="buy-hint" class="secondary" ${!hinted && s.fish < HINT_COST ? 'disabled' : ''}>${hinted ? 'Lees hint' : `${HINT_COST} visjes · Hint`}</button></div>
      <div class="hint-shop"><div><h3>Hulp bij deze proef</h3><p>${escape(c.aid)} ${helped ? 'Actief bij elke volgende poging.' : `Kost ${HELP_COST} visjes, één keer voor deze proef. Hulp blijft bewaard.`}</p></div><button id="buy-help" class="secondary" ${helped || s.fish < HELP_COST ? 'disabled' : ''}>${helped ? 'Hulp actief' : `${HELP_COST} visjes · Maak makkelijker`}</button></div>
      ${!!extra || [3, 7, 11, 15, 17, 21].includes(main.id) ? `<button class="primary" id="inventory-trial">${extra?.id === 'crane' ? 'Terug naar de kraan' : 'Terug naar de puzzel'}</button>` : ''}<h3>Jouw vaardigheden</h3><div class="skill-list">${Object.entries(
        SKILLS,
      )
        .map(
          ([k, v]) =>
            `<div>${icon(s.skills[k as Skill] ? 'check' : 'lock')}<span>${v}</span><small>${s.skills[k as Skill] ? 'Beschikbaar' : 'Later te ontdekken'}</small></div>`,
        )
        .join('')}</div>`,
    );
    document
      .querySelector('#inventory-trial')
      ?.addEventListener('click', () =>
        extra
          ? extra.id === 'crane'
            ? this.close()
            : this.interludePuzzle(extra.id)
          : main.id === 3
            ? this.chimneys()
            : this.trialPuzzle(),
      );
    document.querySelector('#buy-hint')!.addEventListener('click', () => {
      if (!(extra ? store.buyInterludeHint(extra.id) : store.buyHint(main.id))) return;
      this.dialog({
        title: 'Een kleine aanwijzing',
        text: c.hint,
        frame: 17,
        after: extra && extra.id !== 'crane' ? () => this.interludePuzzle(extra.id) : undefined,
      });
    });
    document.querySelector('#buy-help')!.addEventListener('click', () => {
      if (!(extra ? store.buyInterludeHelp(extra.id) : store.buyHelp(main.id))) return;
      emit('refresh-world');
      this.inventory();
      this.toast('Hulp gekocht. Deze blijft actief, ook als je opnieuw probeert.');
    });
  }
  spelUitleg() {
    const id = this.interludeId ?? this.roofTrial ?? this.activeId;
    const guide = guideFor(id);
    if (!guide) return;
    const title =
      typeof id === 'number'
        ? CHALLENGES[id - 1].name
        : INTERLUDES.find((item) => item.id === id)!.name;
    this.shell(
      'guide',
      `Speluitleg · ${escape(title)}`,
      `<p class="game-brief">${escape(guide.brief)}</p>${guideParagraphs(guide.details)}<button class="primary" id="guide-return">Verder spelen</button>`,
    );
    document.querySelector('#guide-return')!.addEventListener('click', () => {
      if (this.interludeId && this.interludeId !== 'crane') this.interludePuzzle(this.interludeId);
      else if ([7, 11, 15, 17, 21].includes(this.activeId) && !this.interludeId) this.trialPuzzle();
      else if (this.activeId === 3 && store.data.chapter === 0) this.chimneys();
      else this.close();
    });
  }
  settings() {
    this.shell(
      'settings',
      'Even op adem komen',
      `<p class="muted">Je avontuur staat op pauze. Je voortgang wordt automatisch bewaard.</p><div class="settings-list"><label><span>Geluid</span><input id="mute" type="checkbox" ${store.data.settings.muted ? '' : 'checked'} aria-label="Geluid ingeschakeld" /></label><label><span>Volume</span><input id="volume" type="range" min="0" max="100" value="${store.data.settings.volume * 100}" /></label><label><span>Aanraakbesturing altijd tonen</span><input id="mobile-toggle" type="checkbox" ${store.data.settings.mobileControls ? 'checked' : ''}/></label><label><span>Minder beweging</span><input id="motion-toggle" type="checkbox" ${store.data.settings.reducedMotion ? 'checked' : ''}/></label></div><p>Hints en hulp koop je met visjes in je inventaris. Elke overgebleven vis telt voor 100 eindpunten.</p><button class="secondary" id="settings-guide">Speluitleg voor deze proef</button><button class="secondary" id="settings-inventory">Hints & hulp bekijken</button><details class="help-details"><summary>Alle toetsen & tips</summary><p>WASD / pijltjes: bewegen · Spatie: springen · Shift: sprinten · Ctrl of C: sluipen · E: onderzoeken · F: vangen · Q: vaardigheid · I: inventaris · J: dagboek · M: kaart · Esc: pauze.</p><p>Op mobiel stuur je met de joystick links en gebruik je de actieknoppen rechts. Op de waslijn duw je omhoog om te lopen en opzij om bij te sturen. Loslaten remt af; snel lopen laat de lijn sterker wiebelen.</p></details><div class="modal-actions"><button class="primary" id="resume">Verder op pad ${icon('arrow')}</button><button class="text-button" id="restart">Nieuw avontuur</button></div>`,
    );
    document.querySelector('#settings-guide')!.addEventListener('click', () => this.spelUitleg());
    document
      .querySelector('#settings-inventory')!
      .addEventListener('click', () => this.inventory());
    const bind = (id: string, fn: (el: HTMLInputElement) => void) =>
      document.querySelector<HTMLInputElement>(id)!.addEventListener('input', (e) => {
        fn(e.target as HTMLInputElement);
        store.save();
        this.render();
      });
    bind('#mute', (el) => {
      store.data.settings.muted = !el.checked;
      audio.unlock();
      audio.sync();
    });
    bind('#volume', (el) => {
      store.data.settings.volume = Number(el.value) / 100;
      audio.sync();
    });
    bind('#mobile-toggle', (el) => (store.data.settings.mobileControls = el.checked));
    bind('#motion-toggle', (el) => (store.data.settings.reducedMotion = el.checked));
    document.querySelector('#resume')!.addEventListener('click', () => this.close());
    document.querySelector('#restart')!.addEventListener('click', () => {
      this.shell(
        'reset',
        'Een nieuw avontuur?',
        '<p>Je lokale voortgang, vissen en records worden gewist. Dit kun je niet terugdraaien.</p><div class="modal-actions"><button class="primary" id="cancel-reset">Bewaar mijn avontuur</button><button class="text-button danger" id="confirm-reset">Ja, opnieuw beginnen</button></div>',
      );
      document.querySelector('#cancel-reset')!.addEventListener('click', () => this.settings());
      document.querySelector('#confirm-reset')!.addEventListener('click', () => {
        this.close();
        store.reset();
      });
    });
  }
  worldMap() {
    const s = store.data;
    this.shell(
      'map',
      'Een wereld om te ontdekken',
      `
      <p class="muted">Zes gebieden. Zes muizen. Eén verdwenen cadeau. Kies een vrijgespeelde proef om erheen te reizen.</p>
      <div class="world-map-layout"><div class="local-map"><canvas id="large-map" width="600" height="400"></canvas><div class="map-legend"><span><i class="dot hero-dot"></i> Sander</span><span><i class="dot goal-dot"></i> Doel</span></div></div>
      <ol class="world-chapters">${CHAPTERS.map(
        (c, i) =>
          `<li class="${s.chapter === i ? 'active' : ''}"><span class="world-node" style="--node-color:${c.color}">${icon(chapterUnlocked(i, s.completed) ? 'location' : 'lock')}</span><div><strong>${c.name}</strong><span>${s.medallions.includes(i + 1) ? 'Medaillon gevonden' : chapterUnlocked(i, s.completed) ? 'Vrijgespeeld' : 'Vang eerst de vorige hoofdbaas'}</span><div class="travel-choices">${CHALLENGES.filter(
            (t) => challengeChapter(t.id) === i,
          )
            .map(
              (t) =>
                `${INTERLUDES.filter((item) => item.before === t.id)
                  .map(
                    (item) =>
                      `<button class="text-button interlude-map-link" data-map-interlude="${item.id}" ${!s.completed.includes(item.before - 1) ? 'disabled' : ''}>${s.interludes.completed.includes(item.id) ? '✓ ' : ''}Extra: ${item.name}</button>`,
                  )
                  .join(
                    '',
                  )}<button class="text-button" data-travel="${t.id}" ${!t.requires.every((r) => s.completed.includes(r)) ? 'disabled' : ''}>${s.completed.includes(t.id) ? '✓ ' : ''}${t.id}. ${t.name}</button>`,
            )
            .join('')}</div></div></li>`,
      ).join('')}</ol></div>
      ${s.completed.includes(24) ? '<button class="primary" id="map-finale">Naar de medaillonpuzzel</button>' : ''}`,
      true,
    );
    this.drawMap(document.querySelector('#large-map')!);
    document.querySelectorAll<HTMLButtonElement>('[data-travel]').forEach(
      (b) =>
        (b.onclick = () => {
          this.close();
          emit('travel', { id: Number(b.dataset.travel) });
        }),
    );
    document.querySelectorAll<HTMLButtonElement>('[data-map-interlude]').forEach(
      (b) =>
        (b.onclick = () => {
          this.close();
          emit('start-interlude', b.dataset.mapInterlude);
        }),
    );
    document.querySelector('#map-finale')?.addEventListener('click', () => this.finale());
  }
  interludePuzzle(id: InterludeId) {
    if (id === 'crane') return;
    this.dialogAfter = undefined;
    openInterludePuzzle(id, {
      shell: (name, title, html, wide) =>
        this.shell(
          name,
          title,
          `<div class="interlude-illustration">${id === 'factory' ? sprite(17) : sprite(id === 'mirrors' ? 1 : 3, '', 'interludeArt')}</div>` +
            html,
          wide,
        ),
      setCleanup: (fn) => {
        this.modalCleanup = fn;
      },
      done: (won) => {
        const meta = INTERLUDES.find((item) => item.id === won)!;
        store.completeInterlude(won);
        audio.play('win');
        this.dialog({
          title: `${meta.name} — gelukt!`,
          text: `${guideFor(won)!.story} ${meta.reward}.`,
          frame: 17,
          button: 'Verder op jacht',
          after: () => emit('travel', { id: meta.before }),
        });
      },
      openShop: () => this.inventory(),
      helped: store.data.interludes.assistance.includes(id),
      hintBought: store.data.interludes.hints.includes(id),
    });
  }
  trialPuzzle() {
    if (this.activeId === 7) return this.mazePuzzle();
    const p = PUZZLES[this.activeId];
    if (!p) return;
    this.sequencePuzzle(this.activeId, () => {
      store.complete(this.activeId);
      audio.play('win');
      const id = this.activeId;
      this.dialog({
        title: 'Goed speurwerk!',
        text: guideFor(id)?.story || p.success,
        frame: 17,
        button: 'Verder op jacht',
        after: () => emit('travel', { id: id + 1 }),
      });
    });
  }
  sequencePuzzle(id: number, success: () => void) {
    const p = PUZZLES[id];
    let sequence: string[] = [];
    const hintBought = id <= 24 && store.data.assistance.includes(id);
    this.shell(
      'trial-puzzle',
      p.title,
      `
      ${guideIntro(id) || `<p>${escape(p.intro)}</p>`}<ul class="puzzle-notes">${p.notes.map((n) => `<li>${escape(n)}</li>`).join('')}</ul>
      ${hintBought ? `<p class="aid-note">Hulp actief: de eerste keuze is ${escape(p.answer[0])}. Onjuiste tussenstappen worden meteen gemeld.</p>` : ''}
      <div class="puzzle-choices">${p.choices.map((choice, i) => `<button class="secondary" data-puzzle-choice="${i}">${escape(choice)}</button>`).join('')}</div>
      <div class="sequence-slots" id="trial-sequence"></div><p id="trial-feedback" role="status">Kies ${p.answer.length === 1 ? 'je antwoord.' : `${p.answer.length} symbolen in volgorde.`}</p>
      <div class="modal-actions"><button class="text-button" id="trial-reset">Opnieuw</button>${id === 25 ? '' : '<button class="secondary" id="trial-shop">Hints & hulp</button>'}</div>`,
    );
    const redraw = () => {
      document.querySelector('#trial-sequence')!.innerHTML = p.answer
        .map((_, i) => `<span>${escape(sequence[i] || String(i + 1))}</span>`)
        .join('');
    };
    redraw();
    document.querySelectorAll<HTMLButtonElement>('[data-puzzle-choice]').forEach(
      (b) =>
        (b.onclick = () => {
          const choice = p.choices[Number(b.dataset.puzzleChoice)];
          if (hintBought && choice !== p.answer[sequence.length]) {
            document.querySelector('#trial-feedback')!.textContent =
              'Dat past niet bij de aanwijzingen. Je eerdere keuzes blijven staan.';
            return;
          }
          sequence.push(choice);
          audio.play('click');
          redraw();
          if (sequence.length === p.answer.length) {
            if (matchesPuzzle(id, sequence)) success();
            else {
              sequence = [];
              document.querySelector('#trial-feedback')!.textContent =
                'Deze oplossing klopt nog niet. Controleer alle uitspraken en probeer opnieuw.';
              redraw();
            }
          }
        }),
    );
    document.querySelector('#trial-reset')!.addEventListener('click', () => {
      sequence = [];
      redraw();
    });
    document.querySelector('#trial-shop')?.addEventListener('click', () => this.inventory());
  }
  mazePuzzle() {
    let maze = this.mazeSession ? { ...this.mazeSession } : freshMaze();
    const helped = store.data.assistance.includes(7);
    let closed = false,
      finished = false;
    this.shell(
      'trial-puzzle',
      'Het levende muizendoolhof',
      `${guideIntro(7)}
      ${helped ? `<p class="aid-note">Hulp actief: ${escape(MAZE_AID)}</p>` : ''}
      <div id="maze-state" class="maze-state" role="status"></div>
      <div id="maze-board" class="maze-board maze-hard" style="grid-template-columns:repeat(${MAZE[0].length},minmax(0,1fr))" aria-label="Doolhof met drie zegels, vier poorten en patrouilles"></div>
      <p class="maze-legend">${icon('settings')} draait de poorten · rode pijl = volgende muisstap.</p>
      <div class="maze-controls"><button class="secondary" data-maze="0,-1" aria-label="Doolhof omhoog">↑</button><button class="secondary" data-maze="-1,0" aria-label="Doolhof links">←</button><button class="secondary" data-maze="0,1" aria-label="Doolhof omlaag">↓</button><button class="secondary" data-maze="1,0" aria-label="Doolhof rechts">→</button><button class="secondary" data-maze="0,0" aria-label="Doolhof wachten">Wacht</button></div>
      <p id="maze-feedback" role="status">Kies je eerste poort. Wacht met spatie of de Wacht-knop als een muis je route kruist.</p>
      <div class="modal-actions"><button class="secondary" id="maze-reset">Begin opnieuw</button><button class="secondary" id="maze-shop">Hints & hulp</button></div>`,
      true,
    );
    const redraw = () => {
      const mice = mazePatrols(maze.moves, helped),
        next = mazePatrols(maze.moves + 1, helped);
      document.querySelector('#maze-state')!.textContent =
        `As: ${'ABCD'[maze.gear]} · Open: ${[...'ABCD'].filter((c) => mazeGateOpen(c, maze.gear, helped)).join(' + ')} · Zegels ${[1, 2, 4].filter((bit) => maze.seals & bit).length} / 3 · Beurt ${maze.moves}`;
      document.querySelector('#maze-board')!.innerHTML = MAZE.flatMap((row, y) =>
        [...row].map((c, x) => {
          const current = mice.flatMap(([mx, my], i) => (mx === x && my === y ? [i + 1] : []));
          const upcoming = next.flatMap(([mx, my], i) => (mx === x && my === y ? [i + 1] : []));
          const gate = 'ABCD'.includes(c),
            open = gate && mazeGateOpen(c, maze.gear, helped);
          const seal = '123'.includes(c) && !(maze.seals & (1 << (Number(c) - 1)));
          const hero = x === maze.x && y === maze.y;
          const label = hero
            ? 'Sander'
            : current.length
              ? `muis ${current.join(' en ')}`
              : c === '#'
                ? 'muur'
                : c === 'L'
                  ? 'tandwiel'
                  : c === 'G'
                    ? 'uitgang'
                    : gate
                      ? `poort ${c}, ${open ? 'open' : 'dicht'}`
                      : seal
                        ? `zegel ${c}`
                        : 'vrij vak';
          const content = hero
            ? sprite(0)
            : current.length
              ? sprite(6)
              : c === 'G'
                ? icon('flag')
                : c === 'L'
                  ? icon('settings')
                  : gate
                    ? c
                    : seal
                      ? `<b class="maze-seal">${c}</b>`
                      : c === 'S'
                        ? '<small>S</small>'
                        : '';
          return `<span class="maze-cell ${c === '#' ? 'wall' : ''} ${gate ? (open ? 'gate-open' : 'gate-closed') : ''} ${upcoming.length ? 'maze-danger-next' : ''}" data-maze-cell="${x},${y}" aria-label="${x},${y}: ${label}${upcoming.length ? `; volgende stap muis ${upcoming.join(' en ')}` : ''}">${content}${current.length ? `<small class="maze-mouse-number">${current.join('/')}</small>` : ''}${upcoming.length ? `<small class="maze-next-marker">→${upcoming.join('/')}</small>` : ''}</span>`;
        }),
      ).join('');
    };
    const step = (dx: number, dy: number) => {
      if (closed) return;
      const before = { ...maze };
      const result = moveMaze(maze, dx, dy, helped);
      if (result === 'win') {
        finished = true;
        this.mazeSession = undefined;
        store.complete(7);
        audio.play('win');
        this.dialog({
          title: 'Een route door het woud',
          text: guideFor(7)!.story,
          frame: 17,
          button: 'Achter Victor aan',
          after: () => emit('travel', { id: 8 }),
        });
        return;
      }
      if (result === 'caught') {
        maze = freshMaze();
        document.querySelector('#maze-feedback')!.textContent =
          'Gevangen! Alle zegels en de as staan weer op hun beginstand. De rode markeringen tonen waar de muizen bij jouw volgende beurt komen.';
      } else {
        const changed = before.gear !== maze.gear ? ` As draait naar ${'ABCD'[maze.gear]}.` : '';
        const collected =
          before.seals !== maze.seals ? ' Zegel gevonden; je moet ook de andere zegels halen.' : '';
        document.querySelector('#maze-feedback')!.textContent =
          result === 'locked'
            ? 'De uitgang blijft dicht: verzamel eerst alle drie zegels.'
            : result === 'wall'
              ? 'Die weg is dicht. Een gesloten letterpoort vraagt de juiste asstand; draai een tandwiel door opnieuw op zijn vak te stappen.'
              : `Stap ${maze.moves}${dx === 0 && dy === 0 ? ' · gewacht' : ''}.${changed}${collected}`;
      }
      redraw();
    };
    redraw();
    document.querySelectorAll<HTMLButtonElement>('[data-maze]').forEach(
      (b) =>
        (b.onclick = () => {
          const [dx, dy] = b.dataset.maze!.split(',').map(Number);
          step(dx, dy);
        }),
    );
    const directions: Record<string, [number, number]> = {
      KeyW: [0, -1],
      ArrowUp: [0, -1],
      KeyS: [0, 1],
      ArrowDown: [0, 1],
      KeyA: [-1, 0],
      ArrowLeft: [-1, 0],
      KeyD: [1, 0],
      ArrowRight: [1, 0],
      Space: [0, 0],
    };
    const onKey = (e: KeyboardEvent) => {
      if (closed || e.ctrlKey || e.metaKey || e.altKey || !directions[e.code]) return;
      e.preventDefault();
      if (!e.repeat) step(...directions[e.code]);
    };
    window.addEventListener('keydown', onKey);
    this.modalCleanup = () => {
      if (!finished) this.mazeSession = { ...maze };
      closed = true;
      window.removeEventListener('keydown', onKey);
    };
    document.querySelector('#maze-reset')!.addEventListener('click', () => {
      maze = freshMaze();
      redraw();
      document.querySelector('#maze-feedback')!.textContent =
        'Nieuw begin: as A, geen zegels, beide muizen op hun startvak.';
    });
    document.querySelector('#maze-shop')!.addEventListener('click', () => this.inventory());
  }
  finale() {
    if (!canRevealGift(store.data.completed, store.data.medallions, true)) {
      this.dialog({
        title: 'De sokkels zijn nog leeg',
        text: 'Vang eerst alle zes hoofdmuizen en verzamel hun medaillons. Dan kun je hier het laatste geheim oplossen.',
        frame: 15,
      });
      return;
    }
    const reveal = () => {
      store.change((s) => (s.finalSolved = true));
      audio.play('win');
      this.shell(
        'finale',
        'Het cadeau is terecht!',
        `<div class="finale-art">${sprite(16)}</div><p>${PUZZLES[25].success}</p><blockquote class="gift-hint">${escape(store.data.giftHint)}</blockquote><p class="final-score">${store.data.fish} visjes × 100 = <strong>${finalScore(store.data)} punten</strong></p><p>Je avontuur en eindscore zijn opgeslagen. Je kunt alle gebieden via de kaart opnieuw bezoeken. Hulp kopen kost ook daarna visjes en verandert je score.</p><div class="modal-actions"><button class="primary" id="finale-map">Nog eens op pad</button><button class="secondary" id="finale-journal">Bekijk je dagboek</button></div>`,
      );
      document.querySelector('#finale-map')!.addEventListener('click', () => this.worldMap());
      document.querySelector('#finale-journal')!.addEventListener('click', () => this.journal());
    };
    if (store.data.finalSolved) reveal();
    else this.sequencePuzzle(25, reveal);
  }
  chimneys() {
    if (!store.data.completed.includes(2)) return;
    this.roofTrial = 3;
    this.activeId = 3;
    this.render();
    const replay = store.data.completed.includes(3);
    let sequence: string[] = [];
    this.shell(
      'chimneys',
      'Het geheim van de schoorstenen',
      `${guideIntro(3)}${store.data.assistance.includes(3) ? '<p class="aid-note">Hulp actief: begin met groen.</p>' : ''}<div class="chimney-choices">${[2, 0, 3, 1].map((i) => `<button data-chimney="${CHIMNEYS[i].id}" aria-label="${CHIMNEYS[i].name}">${sprite(CHIMNEYS[i].frame)}<strong>${CHIMNEYS[i].name}</strong></button>`).join('')}</div><div class="sequence-slots" id="sequence-slots">${[1, 2, 3, 4].map((i) => `<span>${i}</span>`).join('')}</div><p class="puzzle-feedback" role="status" id="puzzle-feedback">Je gevonden aanwijzingen staan in je dagboek.</p><div class="modal-actions"><button class="secondary" id="puzzle-notes">${icon('book')} Bekijk de aanwijzingen</button><button class="text-button" id="puzzle-reset">Opnieuw</button></div>`,
    );
    const redraw = () =>
      (document.querySelector('#sequence-slots')!.innerHTML = [0, 1, 2, 3]
        .map(
          (i) =>
            `<span style="${sequence[i] ? `background:${CHIMNEYS.find((c) => c.id === sequence[i])!.color};color:white` : ''}">${sequence[i] ? icon('check') : i + 1}</span>`,
        )
        .join(''));
    document.querySelectorAll<HTMLButtonElement>('[data-chimney]').forEach(
      (b) =>
        (b.onclick = () => {
          if (sequence.length >= 4) return;
          if (
            store.data.assistance.includes(3) &&
            sequence.length === 0 &&
            b.dataset.chimney !== 'green'
          ) {
            document.querySelector('#puzzle-feedback')!.textContent =
              'Hulp: de eerste schoorsteen is groen.';
            return;
          }
          sequence.push(b.dataset.chimney!);
          audio.tone(60 + CHIMNEYS.findIndex((c) => c.id === b.dataset.chimney) * 4, 0.3);
          redraw();
          if (sequence.length === 4) {
            if (matchesClueHints(sequence)) {
              store.complete(3);
              audio.play('win');
              this.dialog({
                title: replay ? 'De volgorde klopt!' : 'Een verborgen doorgang!',
                text: guideFor(3)!.story,
                frame: 17,
                after: () => emit('refresh-world'),
              });
            } else {
              document.querySelector('#puzzle-feedback')!.textContent =
                'Die volgorde klopt nog niet. Vergelijk de vier aanwijzingen en probeer opnieuw.';
              sequence = [];
              redraw();
            }
          }
        }),
    );
    document.querySelector('#puzzle-reset')!.addEventListener('click', () => {
      sequence = [];
      redraw();
    });
    document.querySelector('#puzzle-notes')!.addEventListener('click', () => {
      document.querySelector('#puzzle-feedback')!.textContent = CLUES.filter((c) =>
        store.data.clues.includes(c.id),
      )
        .map((c) => c.note)
        .join(' ');
    });
  }
  levelPicker() {
    this.shell(
      'level-picker',
      'Geheime levelkiezer',
      `<p>Kies een proef en druk op Start. Je behoudt je visjes en behaalde levels; benodigde eerdere proeven worden vrijgespeeld.</p><label class="field">Wat wil je spelen?<select id="maker-level" size="9" style="width:100%;max-height:42vh">${CHALLENGES.map(
        (c) =>
          `${INTERLUDES.filter((item) => item.before === c.id)
            .map((item) => `<option value="${item.id}">Extra · ${escape(item.name)}</option>`)
            .join('')}<option value="${c.id}">${c.id}. ${escape(c.name)}</option>`,
      ).join(
        '',
      )}</select></label><div class="modal-actions"><button class="primary" id="maker-start">Start deze proef</button><button class="secondary" id="maker-cancel">Terug naar het spel</button></div>`,
    );
    const select = document.querySelector<HTMLSelectElement>('#maker-level')!;
    select.value = String(this.interludeId ?? this.roofTrial ?? this.activeId);
    select.focus();
    document
      .querySelector('#maker-start')!
      .addEventListener('click', () => this.startMakerTrial(select.value, true));
    document.querySelector('#maker-cancel')!.addEventListener('click', () => this.close());
  }
  startMakerTrial(selected: string, preserve = false) {
    const extra = INTERLUDES.find((item) => item.id === selected);
    const id = extra?.before ?? Number(selected);
    if (!Number.isInteger(id) || id < 1 || id > 24) return;
    resetInterludePuzzleSessions();
    this.mazeSession = undefined;
    store.change((s) => {
      const prior = Array.from({ length: id - 1 }, (_, i) => i + 1);
      s.completed = preserve ? [...new Set([...s.completed, ...prior])] : prior;
      const extras = INTERLUDES.filter((item) =>
        extra ? item.before < id : item.before <= id,
      ).map((item) => item.id);
      s.interludes.completed = preserve
        ? [...new Set([...s.interludes.completed, ...extras])]
        : extras;
      const clues = id > 1 ? CLUES.map((c) => c.id) : [];
      s.clues = preserve ? [...new Set([...s.clues, ...clues])] : clues;
      const medallions = BOSS_IDS.filter((boss) => boss < id).map(
        (boss) => BOSS_IDS.indexOf(boss) + 1,
      );
      s.medallions = preserve ? [...new Set([...s.medallions, ...medallions])] : medallions;
      s.chapter = challengeChapter(id);
      s.skills = {
        doubleJump: (preserve && s.skills.doubleJump) || id > 5,
        speed: (preserve && s.skills.speed) || id > 8,
        nightVision: (preserve && s.skills.nightVision) || id > 13,
        wallClimb: (preserve && s.skills.wallClimb) || id > 18,
      };
      if (!preserve) s.finalSolved = false;
      else clearPlatformAttempt(s.records, id);
      s.health = 3;
      s.introSeen = true;
      s.checkpoint = { x: 725, y: 580 };
    });
    this.close();
    if (extra) emit('start-interlude', extra.id);
    else if (preserve) emit('maker-travel', id);
    else emit('travel', { id, debug: true });
    this.toast(`Checkpoint voor uitdaging ${id} geladen.`);
  }
  admin() {
    const s = store.data;
    this.shell(
      'admin',
      'Werkbank van de maker',
      `<p class="muted">Ontwikkelmenu · 24 hoofdproeven en 4 extra proeven</p><form id="admin-form"><label class="field">Start een uitdaging<select id="admin-challenge">${CHALLENGES.map((c) => `<option value="${c.id}" >${c.id}. ${c.name}</option>`).join('')}${INTERLUDES.map((item) => `<option value="${item.id}">Extra: ${item.name}</option>`).join('')}</select></label><button class="secondary" type="button" id="admin-start">Start bij dit checkpoint</button><div class="admin-fields"><label class="field">Vissen<input type="number" id="admin-fish" min="0" max="9999" value="${s.fish}"/></label><label class="field">Levens<input type="number" id="admin-health" min="1" max="3" value="${s.health}"/></label></div><div class="settings-list">${Object.entries(
        SKILLS,
      )
        .map(
          ([k, v]) =>
            `<label><span>${v}</span><input type="checkbox" data-skill="${k}" ${s.skills[k as Skill] ? 'checked' : ''}/></label>`,
        )
        .join(
          '',
        )}</div><label class="field">Cadeauhint (pas te tonen na de volledige finale)<textarea id="admin-hint" rows="2" maxlength="500">${escape(s.giftHint)}</textarea></label><p class="build-note">De cadeauhint verschijnt voor spelers pas na alle medaillons en de eindpuzzel. Gekochte proefhulp blijft bewaard. Dit menu kan lokale testgegevens instellen.</p><button type="submit" class="primary">Instellingen bewaren ${icon('check')}</button></form>`,
    );
    document.querySelector('#admin-start')!.addEventListener('click', () => {
      this.startMakerTrial((document.querySelector('#admin-challenge') as HTMLSelectElement).value);
    });
    document.querySelector('#admin-form')!.addEventListener('submit', (e) => {
      e.preventDefault();
      store.change((s) => {
        s.fish = Math.max(
          0,
          Math.min(
            9999,
            Number((document.querySelector('#admin-fish') as HTMLInputElement).value) || 0,
          ),
        );
        s.health = Math.max(
          1,
          Math.min(
            3,
            Number((document.querySelector('#admin-health') as HTMLInputElement).value) || 3,
          ),
        );
        s.giftHint =
          (document.querySelector('#admin-hint') as HTMLTextAreaElement).value.trim() || s.giftHint;
        document
          .querySelectorAll<HTMLInputElement>('[data-skill]')
          .forEach((el) => (s.skills[el.dataset.skill as Skill] = el.checked));
      });
      this.close();
      emit('refresh-world');
      this.toast('Werkbank opgeslagen.');
    });
  }
  drawMap(canvas: HTMLCanvasElement) {
    const data = this.mapData;
    if (!data) return;
    const ctx = canvas.getContext('2d')!,
      w = canvas.width,
      h = canvas.height,
      sx = w / 1536,
      sy = h / 1024;
    if (store.data.chapter === 0) {
      ctx.fillStyle = '#ddcba2';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#bc8b65';
      ctx.fillRect(180 * sx, 190 * sy, 1180 * sx, 680 * sy);
      ctx.fillStyle = '#ead8af';
      ctx.fillRect(220 * sx, 230 * sy, 1100 * sx, 610 * sy);
      ctx.fillStyle = '#7d925b';
      [
        [90, 70, 450, 150],
        [1050, 15, 440, 170],
        [0, 650, 160, 260],
        [1390, 450, 150, 470],
      ].forEach(([x, y, rw, rh]) => ctx.fillRect(x * sx, y * sy, rw * sx, rh * sy));
      ctx.fillStyle = '#be9a6b';
      [
        [500, 240, 90, 90],
        [850, 240, 90, 90],
        [580, 610, 100, 75],
      ].forEach(([x, y, rw, rh]) => ctx.fillRect(x * sx, y * sy, rw * sx, rh * sy));
    } else {
      const palette = ['#ddcba2', '#75875b', '#7095a0', '#73687c', '#93917e', '#b69b6b'];
      ctx.fillStyle = palette[store.data.chapter];
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,244,218,.22)';
      ctx.fillRect(12, 12, w - 24, h - 24);
      ctx.strokeStyle = 'rgba(255,244,218,.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      if (data.path?.length) {
        ctx.strokeStyle = '#eed9a4';
        ctx.lineWidth = Math.max(2, w / 130);
        ctx.beginPath();
        data.path.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x * sx, p.y * sy);
          else ctx.lineTo(p.x * sx, p.y * sy);
        });
        ctx.stroke();
        ctx.strokeStyle = '#fff7e2';
        ctx.lineWidth = Math.max(3, w / 100);
        data.path.forEach((p) => {
          ctx.beginPath();
          ctx.moveTo((p.x - p.width / 2) * sx, p.y * sy);
          ctx.lineTo((p.x + p.width / 2) * sx, p.y * sy);
          ctx.stroke();
        });
      }
    }
    if (data.goal) {
      ctx.fillStyle = '#ea6945';
      ctx.beginPath();
      ctx.arc(data.goal.x * sx, data.goal.y * sy, Math.max(4, w / 70), 0, Math.PI * 2);
      ctx.fill();
    }
    const explored = new Set(data.explored);
    for (let x = 0; x < 32; x++)
      for (let y = 0; y < 22; y++)
        if (!explored.has(`${x},${y}`)) {
          ctx.fillStyle = 'rgba(45,55,34,.72)';
          ctx.fillRect(x * 48 * sx, y * 48 * sy, 49 * sx, 49 * sy);
        }
    data.markers.forEach((m) => {
      if (explored.has(`${Math.floor(m.x / 48)},${Math.floor(m.y / 48)}`)) {
        ctx.beginPath();
        ctx.fillStyle = m.color;
        ctx.arc(m.x * sx, m.y * sy, Math.max(3, w / 100), 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.beginPath();
    ctx.arc(data.x * sx, data.y * sy, Math.max(5, w / 60), 0, Math.PI * 2);
    ctx.fillStyle = '#fbf5e8';
    ctx.fill();
    ctx.strokeStyle = '#e65f3b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(data.x * sx, (data.y - 23) * sy);
    ctx.lineTo((data.x - 15) * sx, (data.y + 16) * sy);
    ctx.lineTo((data.x + 15) * sx, (data.y + 16) * sy);
    ctx.closePath();
    ctx.fillStyle = '#d65232';
    ctx.fill();
  }
  bindTouch() {
    document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((b) =>
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        controls.trigger(b.dataset.action as 'jump' | 'attack' | 'special' | 'interact');
      }),
    );
    const sprint = document.querySelector<HTMLButtonElement>('[data-hold="sprint"]')!;
    sprint.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sprint.setPointerCapture(e.pointerId);
      controls.touchSprint = true;
      sprint.classList.add('pressed');
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      sprint.addEventListener(ev, () => {
        controls.touchSprint = false;
        sprint.classList.remove('pressed');
      });
    const joy = document.querySelector<HTMLDivElement>('#joystick')!,
      knob = document.querySelector<HTMLElement>('#joystick-knob')!;
    let active: number | null = null;
    const move = (e: PointerEvent) => {
      if (active !== e.pointerId) return;
      const b = joy.getBoundingClientRect();
      const dx = (e.clientX - b.left - b.width / 2) / 34,
        dy = (e.clientY - b.top - b.height / 2) / 34;
      const l = Math.max(1, Math.hypot(dx, dy));
      controls.joystick = { x: dx / l, y: dy / l };
      knob.style.transform = `translate(${(dx / l) * 27}px,${(dy / l) * 27}px)`;
    };
    joy.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (controls.blocked) return;
      active = e.pointerId;
      joy.setPointerCapture(active);
      move(e);
      audio.unlock();
    });
    joy.addEventListener('pointermove', move);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      joy.addEventListener(ev, () => {
        active = null;
        controls.joystick = { x: 0, y: 0 };
        knob.style.transform = '';
      });
  }
}
