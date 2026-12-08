import {
  CHAPTERS,
  CHALLENGES,
  CLUES,
  CHIMNEYS,
  CLUE_COLORS,
  matchesClueHints,
  SKILLS,
  activeChallenge,
  type Skill,
} from './data';
import { store, events, emit } from './state';
import { controls } from './controls';
import { audio } from './audio';
import { icon, sprite, escape } from './icons';

interface Dialog {
  title: string;
  text: string;
  frame?: number;
  sheet?: string;
  button?: string;
  after?: () => void;
}
export class GameUI {
  modal: string | null = null;
  dialogAfter?: () => void;
  previousFocus?: HTMLElement;
  toastTimer = 0;
  mapData?: {
    x: number;
    y: number;
    explored: string[];
    markers: { x: number; y: number; color: string }[];
  };
  constructor() {
    document.querySelector('#app')!.innerHTML = `
      <header class="site-header">
        <a class="brand" href="/" aria-label="Sander Kat, startpagina">${icon('paw')}<span>Sander Kat</span></a>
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
      .addEventListener('click', () => controls.trigger('interact'));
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
      p.querySelector('span')!.textContent = text || '';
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
    document.querySelector('#mission-content')!.innerHTML = `
      <div class="chapter-title"><span class="chapter-icon">${icon('location')}</span><h1>Het Dakendorp</h1></div><div class="chapter-meta"><span>Hoofdstuk 1 van 6</span><span class="sun-mark" aria-hidden="true">${icon('sun')}</span></div>
      <div class="panel-rule"></div>
      <section class="objective"><div class="objective-title">${icon(n === 4 ? 'check' : 'target')}<h2>${current?.name || 'Rinus is ingerekend!'}</h2></div><p>${current?.goal || 'Het eerste medaillon is van jou. Een prachtig begin van de jacht.'}</p></section>
      <div class="clue-list">${n === 0 ? CLUES.map((c) => `<div class="clue-row ${s.clues.includes(c.id) ? 'found' : ''}" style="--clue-color:${CLUE_COLORS[c.color]}">${sprite(c.frame, '', c.sheet)}<span>${c.name}</span><span class="check-box">${s.clues.includes(c.id) ? icon('check') : ''}</span></div>`).join('') : `<div class="mission-illustration">${sprite(n === 4 ? 15 : n === 3 ? 6 : n === 2 ? 18 : 1)}</div><p class="mission-tip">${n === 1 ? 'Loop vooruit en stuur tegelijk bij. Rem af voor windstoten, maar bereik elke vlag op tijd.' : n === 2 ? 'De sporen in je dagboek vertellen meer dan je denkt. Onderzoek de schoorstenen.' : n === 3 ? 'Rinus wacht rechts op het plein. Ontwijk zijn rode sprintbaan en grijp hem wanneer hij duizelig is.' : 'Je voortgang is veilig opgeslagen. Het Wilde Woud volgt in de volgende bouwfase.'}</p>`}</div>
      <div class="chapter-progress"><h3>Hoofdstukvoortgang</h3><div class="progress-track">${[1, 2, 3, 4].map((i) => `<button aria-label="Uitdaging ${i}: ${CHALLENGES[i - 1].name}${s.completed.includes(i) ? ', voltooid' : ''}" data-challenge-info="${i}" class="progress-step ${s.completed.includes(i) ? 'done' : current?.id === i ? 'current' : ''}">${s.completed.includes(i) ? icon('check') : i}</button>`).join('')}</div><span>${n} van 4 uitdagingen voltooid</span></div>
      <button class="journal-link" data-journal>${icon('book')} Bekijk je dagboek ${icon('arrow')}</button>`;
    document.querySelector('[data-journal]')!.addEventListener('click', () => this.open('journal'));
    document.querySelectorAll<HTMLButtonElement>('[data-challenge-info]').forEach(
      (b) =>
        (b.onclick = () => {
          const c = CHALLENGES[Number(b.dataset.challengeInfo) - 1];
          this.dialog({
            title: c.name,
            text: `${c.goal} Beloning: ${c.reward}.`,
            frame: c.id === 4 ? 6 : 17,
          });
        }),
    );
    const sound = document.querySelector('#sound-button')!;
    sound.innerHTML = icon(s.settings.muted ? 'mute' : 'sound');
    sound.setAttribute('aria-label', s.settings.muted ? 'Geluid aanzetten' : 'Geluid uitzetten');
    document.body.classList.toggle('force-touch', s.settings.mobileControls);
    document.body.classList.toggle('reduced-motion', s.settings.reducedMotion);
  }
  shell(name: string, title: string, content: string, wide = false) {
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
    const after = this.dialogAfter;
    this.dialogAfter = undefined;
    this.modal = null;
    document.querySelector('#modal-root')!.innerHTML = '';
    controls.blocked = false;
    controls.clear();
    this.previousFocus?.focus({ preventScroll: true });
    this.previousFocus = undefined;
    after?.();
  }
  open(name: string) {
    audio.unlock();
    audio.play('click');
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
    else if (name === 'chimneys') this.chimneys();
    else this.settings();
  }
  dialog(d: Dialog) {
    this.dialogAfter = d.after;
    this.shell(
      'dialog',
      escape(d.title),
      `<div class="dialog-art">${sprite(d.frame ?? 0, '', d.sheet)}</div><p class="dialog-text">${escape(d.text)}</p><button class="primary dialog-continue">${escape(d.button || 'Verder op pad')} ${icon('arrow')}</button>`,
    );
    document.querySelector('.dialog-continue')!.addEventListener('click', () => this.close());
  }
  intro() {
    this.dialog({
      title: 'Het cadeau is verdwenen.',
      text: 'Even rust na een lange stagedag. Dan: geritsel, kleine pootjes en een lege plek op tafel. Het cadeau is weg. Er ligt een briefje: “Vier kleuren wijzen de weg. Zoek ons maar op de daken! — Rinus.” Sander trekt rustig zijn laarzen aan. Tijd voor een muizenjacht.',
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
      body = `<p class="muted">Een goede speurder bewaart elk detail.</p><div class="journal-entries">${CLUES.map((c) => `<article class="journal-entry ${s.clues.includes(c.id) ? '' : 'undiscovered'}">${sprite(c.frame, '', c.sheet)}<div><h3>${s.clues.includes(c.id) ? c.name : 'Een spoor om te vinden'}</h3><p>${s.clues.includes(c.id) ? escape(c.note) : 'Verken het Dakendorp. Ook een slimme dief laat sporen achter.'}</p></div>${s.clues.includes(c.id) ? icon('check') : icon('lock')}</article>`).join('')}${s.completed.includes(3) ? '<article class="journal-entry"><div><h3>Codefragment 1</h3><p>Het blad wijst de weg. Bewaar dit voor de medaillonpuzzel in de Klokkentoren.</p></div></article>' : ''}</div>`;
    if (tab === 'wanted')
      body = `<div class="wanted-list">${CHAPTERS.map((c, i) => `<article>${sprite(i === 0 && s.medallions.includes(1) ? 8 : i === 2 ? 9 : 6)}<div><h3>${c.mouse}</h3><p>${c.name}</p><small>${s.medallions.includes(i + 1) ? 'Gevangen' : i === 0 ? 'Nog op vrije voeten' : 'In een volgend hoofdstuk'}</small></div>${s.medallions.includes(i + 1) ? icon('check') : ''}</article>`).join('')}</div>`;
    if (tab === 'records')
      body = `<div class="record-list"><div><span>Speeltijd</span><strong>${Math.floor(s.playSeconds / 60)} min</strong></div><div><span>Waslijnrecord</span><strong>${s.records.balanceV2 ? `${s.records.balanceV2.toFixed(1)} s` : 'Nog geen poging'}</strong></div><div><span>Rinus gevangen in</span><strong>${s.records.rinus ? `${s.records.rinus.toFixed(1)} s` : 'Nog op vrije voeten'}</strong></div><div><span>Voltooide uitdagingen</span><strong>${s.completed.length} / 24</strong></div><div><span>Ontdekte daken</span><strong>${Math.min(100, Math.round((s.explored.length / 180) * 100))}%</strong></div></div>`;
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
    const s = store.data;
    this.shell(
      'inventory',
      'Wat zit er in je tas?',
      `<div class="inventory-summary"><div>${sprite(14)}<strong>${s.fish}</strong><span>vissen</span></div><div>${sprite(15)}<strong>${s.medallions.length} / 6</strong><span>medaillons</span></div><div>${sprite(17)}<strong>${s.clues.length} / ${CLUES.length}</strong><span>sporen</span></div></div><h3>Jouw vaardigheden</h3><div class="skill-list">${Object.entries(
        SKILLS,
      )
        .map(
          ([k, v]) =>
            `<div>${icon(s.skills[k as Skill] ? 'check' : 'lock')}<span>${v}</span><small>${s.skills[k as Skill] ? 'Beschikbaar' : 'Later te ontdekken'}</small></div>`,
        )
        .join(
          '',
        )}</div><div class="hint-shop"><div><h3>Een duwtje in de goede richting?</h3><p>Een hint kost 3 vissen. Je kunt altijd zonder verder.</p></div><button id="buy-hint" class="secondary" ${s.fish < 3 ? 'disabled' : ''}>${sprite(14)} 3 · Vraag een hint</button></div>`,
    );
    document.querySelector('#buy-hint')!.addEventListener('click', () => {
      if (store.data.fish < 3) return;
      store.change((s) => (s.fish -= 3));
      const tips = [
        'Zoek het groene blad links op het plein, de blauwe knoop bij de middelste schoorstenen, de gele veer rechtsonder en de rode sjaal rechtsboven.',
        'W of ↑ laat je lopen; A/D of ←/→ houdt je in evenwicht. Laat vooruit los om te remmen bij een windstoot of een slap stuk. Blijf wel op tijd bij de volgende vlag. Op mobiel gebruik je dezelfde richtingen op de joystick.',
        'Het groene blad hoort bij groen, de blauwe knoop bij blauw, de gele veer bij geel en de rode sjaal bij rood. Combineer de briefjes: welk voorwerp staat aan een uiteinde, wat volgt direct op iets anders en wat komt als laatste?',
        'Ontwijk de rode baan met een sprong. Na de sprint is Rinus even duizelig. Ga dichtbij staan en druk op F.',
      ];
      this.dialog({
        title: 'Een kleine aanwijzing',
        text: tips[(activeChallenge(store.data.completed)?.id || 4) - 1],
        frame: 17,
      });
    });
  }
  settings() {
    this.shell(
      'settings',
      'Even op adem komen',
      `<p class="muted">Je avontuur staat op pauze. Je voortgang wordt automatisch bewaard.</p><div class="settings-list"><label><span>Geluid</span><input id="mute" type="checkbox" ${store.data.settings.muted ? '' : 'checked'} aria-label="Geluid ingeschakeld" /></label><label><span>Volume</span><input id="volume" type="range" min="0" max="100" value="${store.data.settings.volume * 100}" /></label><label><span>Een beetje hulp<small>Ruimere balanstolerantie en rustiger Rinus.</small></span><input id="assistance" type="checkbox" ${store.data.settings.assistance ? 'checked' : ''}/></label><label><span>Aanraakbesturing altijd tonen</span><input id="mobile-toggle" type="checkbox" ${store.data.settings.mobileControls ? 'checked' : ''}/></label><label><span>Minder beweging</span><input id="motion-toggle" type="checkbox" ${store.data.settings.reducedMotion ? 'checked' : ''}/></label></div><details class="help-details"><summary>Alle toetsen & tips</summary><p>WASD / pijltjes: bewegen · Spatie: springen · Shift: sprinten · Ctrl of C: sluipen · E: onderzoeken · F: vangen · Q: vaardigheid · I: inventaris · J: dagboek · M: kaart · Esc: pauze.</p><p>Op mobiel stuur je met de joystick links en gebruik je de actieknoppen rechts. Op de waslijn duw je omhoog om te lopen en opzij om bij te sturen. Loslaten remt af; snel lopen laat de lijn sterker wiebelen.</p></details><div class="modal-actions"><button class="primary" id="resume">Verder op pad ${icon('arrow')}</button><button class="text-button" id="restart">Nieuw avontuur</button></div>`,
    );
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
    bind('#assistance', (el) => (store.data.settings.assistance = el.checked));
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
    this.shell(
      'map',
      'Een wereld om te ontdekken',
      `<p class="muted">Zes gebieden. Zes muizen. Eén verdwenen cadeau.</p><div class="world-map-layout"><div class="local-map"><canvas id="large-map" width="600" height="400"></canvas><div class="map-legend"><span><i class="dot hero-dot"></i> Sander</span><span><i class="dot goal-dot"></i> Doel</span><span>Donker: nog niet verkend</span></div></div><ol class="world-chapters">${CHAPTERS.map((c, i) => `<li class="${i === 0 ? 'active' : ''}"><span class="world-node" style="--node-color:${c.color}">${i === 0 ? icon('location') : icon('lock')}</span><div><strong>${c.name}</strong><span>${i === 0 ? (store.data.completed.includes(4) ? 'Voltooid · 1 medaillon' : 'Je huidige avontuur') : 'Volgende bouwfase'}</span></div></li>`).join('')}</ol></div><p class="build-note">Deze eerste speelbare versie bevat de vier uitdagingen van Het Dakendorp. De rest van de wereld is voorbereid voor uitbreiding.</p>`,
      true,
    );
    this.drawMap(document.querySelector('#large-map')!);
  }
  chimneys() {
    if (!store.data.completed.includes(2)) return;
    const replay = store.data.completed.includes(3);
    let sequence: string[] = [];
    this.shell(
      'chimneys',
      'Het geheim van de schoorstenen',
      `<p>Vier kleuren. Vier tonen. Elke schoorsteen hoort bij een gekleurd voorwerp. Combineer hun aanwijzingen en speel de kleuren van links naar rechts.</p><div class="chimney-choices">${[2, 0, 3, 1].map((i) => `<button data-chimney="${CHIMNEYS[i].id}" aria-label="${CHIMNEYS[i].name}">${sprite(CHIMNEYS[i].frame)}<strong>${CHIMNEYS[i].name}</strong></button>`).join('')}</div><div class="sequence-slots" id="sequence-slots">${[1, 2, 3, 4].map((i) => `<span>${i}</span>`).join('')}</div><p class="puzzle-feedback" role="status" id="puzzle-feedback">Je gevonden aanwijzingen staan in je dagboek.</p><div class="modal-actions"><button class="secondary" id="puzzle-notes">${icon('book')} Bekijk de aanwijzingen</button><button class="text-button" id="puzzle-reset">Opnieuw</button></div>`,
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
          sequence.push(b.dataset.chimney!);
          audio.tone(60 + CHIMNEYS.findIndex((c) => c.id === b.dataset.chimney) * 4, 0.3);
          redraw();
          if (sequence.length === 4) {
            if (matchesClueHints(sequence)) {
              store.complete(3);
              audio.play('win');
              this.dialog({
                title: replay ? 'De volgorde klopt!' : 'Een verborgen doorgang!',
                text: replay
                  ? 'De schoorstenen laten opnieuw de juiste melodie horen. Je hebt de vier aanwijzingen goed gecombineerd.'
                  : 'De schoorstenen laten een melodie horen. Een dakpan schuift opzij en Rinus komt tevoorschijn. Je bewaart het codefragment: het blad wijst de weg.',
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
  admin() {
    const s = store.data;
    this.shell(
      'admin',
      'Werkbank van de maker',
      `<p class="muted">Ontwikkelmenu · eerste speelbare bouwfase</p><form id="admin-form"><label class="field">Start een uitdaging<select id="admin-challenge">${CHALLENGES.map((c) => `<option value="${c.id}" ${c.id > 4 ? 'disabled' : ''}>${c.id}. ${c.name}${c.id > 4 ? ' — gepland' : ''}</option>`).join('')}</select></label><button class="secondary" type="button" id="admin-start">Start bij dit checkpoint</button><div class="admin-fields"><label class="field">Vissen<input type="number" id="admin-fish" min="0" max="9999" value="${s.fish}"/></label><label class="field">Levens<input type="number" id="admin-health" min="1" max="3" value="${s.health}"/></label></div><div class="settings-list">${Object.entries(
        SKILLS,
      )
        .map(
          ([k, v]) =>
            `<label><span>${v}</span><input type="checkbox" data-skill="${k}" ${s.skills[k as Skill] ? 'checked' : ''}/></label>`,
        )
        .join(
          '',
        )}</div><label class="field">Cadeauhint (pas te tonen na de volledige finale)<textarea id="admin-hint" rows="2" maxlength="500">${escape(s.giftHint)}</textarea></label><p class="build-note">De eindpuzzel wordt later gebouwd. Dit menu toont de hint alleen aan de maker. Mobiele besturing en hulp zijn via Instellingen te testen.</p><button type="submit" class="primary">Instellingen bewaren ${icon('check')}</button></form>`,
    );
    document.querySelector('#admin-start')!.addEventListener('click', () => {
      const id = Number((document.querySelector('#admin-challenge') as HTMLSelectElement).value);
      store.change((s) => {
        s.completed = Array.from({ length: id - 1 }, (_, i) => i + 1);
        s.clues = id > 1 ? CLUES.map((c) => c.id) : [];
        s.medallions = [];
        s.health = 3;
        s.introSeen = true;
        s.checkpoint = { x: 725, y: 580 };
      });
      this.close();
      emit('restart-scene');
      this.toast(`Checkpoint voor uitdaging ${id} geladen.`);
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
