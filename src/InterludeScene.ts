import Phaser from 'phaser';
import { INTERLUDES, isInterludeId, type InterludeId } from './interludes';
import { store, emit, hasInterludeHelp } from './state';
import { controls } from './controls';
import { audio } from './audio';
import { CRANE, advanceCrane, createCraneState, craneHook, craneDock, craneWeather } from './crane';

const CARGO_COLORS = [0xe3b767, 0x7d9d65, 0x72a3bd, 0xc37962];

/** Physical crane host and a shared world entry point for the three DOM interludes. */
export class InterludeScene extends Phaser.Scene {
  interludeId: InterludeId = 'crane';
  crane = createCraneState();
  graphics!: Phaser.GameObjects.Graphics;
  focus!: Phaser.GameObjects.Ellipse;
  cargo!: Phaser.GameObjects.Image;
  boat!: Phaser.GameObjects.Image;
  driver!: Phaser.GameObjects.Image;
  destination!: Phaser.GameObjects.Text;
  lastHud = -1;
  completed = false;
  constructor() {
    super('interlude');
  }
  init(data: { id?: InterludeId }) {
    this.interludeId = isInterludeId(data.id) ? data.id : 'crane';
  }
  create() {
    this.crane = createCraneState();
    this.lastHud = -1;
    this.completed = false;
    const meta = INTERLUDES.find((item) => item.id === this.interludeId)!;
    store.change((state) => {
      state.chapter = meta.chapter;
      state.health = 3;
    });
    const frame = document.querySelector('.game-frame')!;
    frame.classList.remove('is-balancing', 'is-campaign', 'is-diving', 'is-dark-hunt');
    frame.classList.add('is-interlude');
    emit('interlude-active', this.interludeId);
    emit('challenge-hud', null);
    emit(
      'prompt',
      this.interludeId === 'crane' ? 'Vracht grijpen / loslaten' : 'Extra proef openen',
    );
    document
      .querySelector('[data-action="interact"]')!
      .setAttribute(
        'aria-label',
        this.interludeId === 'crane' ? 'Vracht grijpen of loslaten' : 'Extra proef openen',
      );
    this.add
      .image(768, 450, 'regions', meta.chapter - 1)
      .setDisplaySize(1536, 900)
      .setAlpha(0.7);
    this.add.rectangle(768, 450, 1536, 900, 0x203b39, 0.18);
    this.focus = this.add.ellipse(235, 450, 1, 1, 0xffffff, 0);
    if (this.interludeId === 'crane') this.createCrane();
    else {
      const art = { mirrors: 1, warehouse: 3, factory: 2 }[this.interludeId];
      if (this.textures.exists('interludeArt'))
        this.add.image(768, 500, 'interludeArt', art).setDisplaySize(600, 600);
      this.add
        .text(768, 240, meta.name, {
          fontFamily: 'Fraunces',
          fontSize: '42px',
          color: '#fff4d8',
          stroke: '#324637',
          strokeThickness: 5,
        })
        .setOrigin(0.5);
    }
    this.configureCamera();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.configureCamera, this);
    const reset = () => this.scene.start('adventure');
    store.addEventListener('reset', reset);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      store.removeEventListener('reset', reset);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.configureCamera, this);
      frame.classList.remove('is-interlude');
      document.querySelector('[data-action="interact"]')!.setAttribute('aria-label', 'Onderzoeken');
      emit('challenge-hud', null);
      emit('prompt', '');
    });
    this.game.canvas.setAttribute('aria-label', `${meta.name}. ${meta.goal}`);
    emit('ready');
    this.publishHud();
    if (this.interludeId === 'crane') {
      emit('dialog', {
        title: meta.name,
        text: 'Vier kwetsbare vrachten wachten links op de kade. A/D verplaatst de kraan; W haalt de haak op en S laat hem zakken. Op mobiel stuur je met de joystick. E grijpt of laat los. Kom langzaam bij de kist, hijs ruim boven de stapels en rem vóór het verlichte dek. Laat pas los als de last laag, gecentreerd en rustig hangt. De laatste twee boten bewegen. Windstoten worden aangekondigd. Een botsing of harde landing breekt de vracht; na drie fouten krijg je drie nieuwe levens. Afgeleverde vrachten blijven bewaard tijdens je poging.',
        frame: 22,
        button: 'Aan de kraan',
      });
    } else emit('open-interlude-puzzle', this.interludeId);
  }
  createCrane() {
    if (this.textures.exists('interludeArt'))
      this.add.image(768, 365, 'interludeArt', 0).setDisplaySize(1420, 730).setAlpha(0.9);
    this.graphics = this.add.graphics().setDepth(20);
    this.add
      .image(CRANE.source.x, CRANE.source.y + 16, 'trialCreatures', 3)
      .setDisplaySize(CRANE.source.width + 28, 110)
      .setDepth(25);
    for (const box of CRANE.obstacles) {
      this.add
        .rectangle(
          box.x + box.width / 2,
          box.y + box.height / 2,
          box.width,
          box.height,
          0x62503b,
          0.65,
        )
        .setDepth(15);
      for (let y = box.y + 35; y < box.y + box.height; y += 70)
        for (let x = box.x + 36; x < box.x + box.width; x += 70)
          this.add.image(x, y, 'sprites', 22).setDisplaySize(76, 76).setDepth(16);
    }
    this.boat = this.add.image(0, 0, 'trialCreatures', 3).setDisplaySize(132, 110).setDepth(25);
    this.cargo = this.add
      .image(CRANE.source.x, CRANE.source.y - CRANE.cargoHalf, 'sprites', 22)
      .setDisplaySize(68, 68)
      .setDepth(45);
    this.driver = this.add
      .image(this.crane.trolley, CRANE.anchorY - 28, 'sprites', 0)
      .setDisplaySize(72, 72)
      .setOrigin(0.5, 0.85)
      .setDepth(42);
    this.destination = this.add
      .text(0, 0, '', {
        fontFamily: 'DM Sans',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#fff3ce',
        backgroundColor: '#314d41',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(50);
    this.drawCrane();
  }
  configureCamera() {
    const camera = this.cameras.main,
      width = this.scale.width,
      height = this.scale.height;
    if (width < 650 && this.interludeId === 'crane') {
      camera.setZoom(Math.max(width / 900, height / 900));
      camera.setBounds(0, 0, 1536, 900);
      camera.startFollow(this.focus, true, 0.15, 0.15);
    } else {
      camera.stopFollow();
      camera.setZoom(Math.min(width / 1536, height / 900));
      camera.setBounds(0, 0, 1536, 900);
      camera.centerOn(768, 450);
    }
  }
  update(_time: number, delta: number) {
    if (controls.blocked || this.completed) return;
    if (this.interludeId !== 'crane') {
      if (controls.take('interact')) emit('open-interlude-puzzle', this.interludeId);
      return;
    }
    const dt = Math.min(delta / 1000, 0.1),
      vector = controls.vector;
    controls.take('jump');
    controls.take('attack');
    controls.take('special');
    const event = advanceCrane(
      this.crane,
      { horizontal: vector.x, vertical: vector.y, interact: controls.take('interact') },
      dt,
      hasInterludeHelp('crane'),
    );
    store.data.playSeconds += dt;
    if (store.data.health !== this.crane.health)
      store.change((state) => {
        state.health = this.crane.health;
      });
    this.drawCrane();
    if (event === 'pickup') {
      audio.play('item');
      emit('toast', 'Vracht vast. Eerst omhoog, dan pas over de stapels.');
    }
    if (event === 'delivery') {
      audio.play('item');
      emit(
        'toast',
        `Vracht ${this.crane.delivered} veilig afgeleverd. De volgende kist wacht links.`,
      );
    }
    if (event === 'broken' || event === 'retry') {
      audio.play('hurt');
      emit(
        'toast',
        event === 'retry'
          ? 'Drie fouten. Nieuwe levens; afgeleverde vrachten blijven staan.'
          : 'Vracht gebroken. Hijs hoger, rem eerder en zet rustig neer.',
      );
    }
    if (event === 'miss')
      emit('toast', 'Breng de lege haak rustig tot vlak bij de kist op het linkerdok.');
    if (this.crane.elapsed - this.lastHud > 0.1 || event) {
      this.lastHud = this.crane.elapsed;
      this.publishHud();
    }
    if (event === 'complete') this.finishCrane();
  }
  drawCrane() {
    const state = this.crane,
      hook = craneHook(state),
      dock = craneDock(state),
      g = this.graphics;
    g.clear();
    g.lineStyle(12, 0x765741, 1);
    g.lineBetween(130, CRANE.anchorY - 12, 1390, CRANE.anchorY - 12);
    g.lineStyle(3, 0xe6cc8b, 1);
    g.lineBetween(state.trolley, CRANE.anchorY, hook.x, hook.y);
    g.fillStyle(0x596750, 1);
    g.fillRoundedRect(state.trolley - 30, CRANE.anchorY - 23, 60, 30, 7);
    g.lineStyle(6, 0xdac393, 1);
    g.strokeCircle(hook.x, hook.y + 5, 10);
    g.lineStyle(4, CARGO_COLORS[state.delivered % 4], 1);
    g.lineBetween(dock.x - dock.width / 2, dock.y, dock.x + dock.width / 2, dock.y);
    g.lineStyle(2, 0xf5df9a, 0.8);
    g.strokeRect(dock.x - 22, dock.y - CRANE.cargoHalf * 2, 44, CRANE.cargoHalf * 2);
    g.fillStyle(0xf6d88c, 1);
    g.fillTriangle(dock.x - 13, dock.y - 94, dock.x + 13, dock.y - 94, dock.x, dock.y - 77);
    this.boat.setPosition(dock.x, dock.y + 16).setDisplaySize(dock.width + 28, 110);
    this.cargo
      .setPosition(
        state.attached ? hook.x : CRANE.source.x,
        state.attached ? hook.y : CRANE.source.y - CRANE.cargoHalf,
      )
      .setTint(CARGO_COLORS[state.delivered % 4])
      .setVisible(!state.finished);
    this.driver.setX(state.trolley);
    this.destination
      .setText(`Losplaats ${Math.min(4, state.delivered + 1)} / 4`)
      .setPosition(dock.x, dock.y + 62);
    this.focus.setPosition(hook.x, 450);
  }
  publishHud() {
    const meta = INTERLUDES.find((item) => item.id === this.interludeId)!;
    if (this.interludeId !== 'crane') {
      emit(
        'challenge-hud',
        `<strong>${meta.name}</strong><p>Onderzoek het werktuig. E opent de extra proef.</p>`,
      );
      return;
    }
    const weather = craneWeather(this.crane.elapsed),
      helped = hasInterludeHelp('crane');
    const wind =
      weather.stage === 'warning'
        ? `Windstoot naar ${weather.direction} op komst`
        : weather.stage === 'gust'
          ? `Windstoot naar ${weather.direction} — rustig sturen`
          : 'Hijs boven de stapels; rem vóór het dek';
    emit(
      'challenge-hud',
      `<strong>${meta.name}</strong><p>Vracht ${this.crane.delivered} / 4 · ${this.crane.health} levens · ${this.crane.attached ? 'Last vast' : 'Lege haak'}</p><small>${wind}</small><p>A/D rijden · W/S hijsen · E grijpen/loslaten${helped ? ' · Gekochte hulp actief' : ''}</p>`,
    );
    const dock = craneDock(this.crane);
    emit('map', {
      x: craneHook(this.crane).x,
      y: (craneHook(this.crane).y / 900) * 1024,
      explored: Array.from({ length: 32 }, (_, x) =>
        Array.from({ length: 22 }, (_, y) => `${x},${y}`),
      ).flat(),
      markers: [
        { x: CRANE.source.x, y: (CRANE.source.y / 900) * 1024, color: '#e6c27b' },
        { x: dock.x, y: (dock.y / 900) * 1024, color: '#83b591' },
      ],
    });
  }
  finishCrane() {
    this.completed = true;
    controls.clear();
    store.completeInterlude('crane');
    audio.play('win');
    const meta = INTERLUDES.find((item) => item.id === 'crane')!;
    emit('dialog', {
      title: 'Vier vrachten veilig aan wal!',
      text: 'De havenmeester overhandigt de kraanbrief en één visje. Je hebt de wind en de slingerende lasten getemd. De route naar de visdieven is vrij.',
      frame: 22,
      button: 'Verder op jacht',
      after: () => emit('travel', { id: meta.before }),
    });
  }
}
