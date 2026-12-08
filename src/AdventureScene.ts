import Phaser from 'phaser';
import { CONFIG, CLUES, activeChallenge } from './data';
import { store, events, emit } from './state';
import { controls } from './controls';
import { audio } from './audio';

type Target = {
  x: number;
  y: number;
  name: string;
  type: string;
  id?: string;
  sprite?: Phaser.GameObjects.Image;
};
type BossPhase = 'warning' | 'dash' | 'stunned' | 'recover';

export class AdventureScene extends Phaser.Scene {
  hero!: Phaser.GameObjects.Image;
  shadow!: Phaser.GameObjects.Ellipse;
  decor!: Phaser.GameObjects.Container;
  fog!: Phaser.GameObjects.Graphics;
  fx!: Phaser.GameObjects.Graphics;
  balanceArt!: Phaser.GameObjects.Container;
  lasso!: Phaser.GameObjects.Image;
  targets: Target[] = [];
  nearest?: Target;
  explored = new Set<string>();
  obstacles: { x: number; y: number; r: number }[] = [];
  x = 725;
  y = 580;
  clock = 0;
  lastJump = -10000;
  jumpStart = -10000;
  airJumps = 0;
  lastAttack = -10000;
  lastHit = -10000;
  mode: 'explore' | 'balance' | 'boss' = 'explore';
  balanceTime = 0;
  balanceElapsed = 0;
  balancePosition = 0;
  balanceVelocity = 0;
  balanceProgress = 0;
  boss?: Phaser.GameObjects.Image;
  bossPhase: BossPhase = 'warning';
  bossTimer = 0;
  bossHits = 0;
  bossTime = 0;
  bossAim = { x: 0, y: 0 };
  bossFrom = { x: 0, y: 0 };
  checkpoint = { x: 725, y: 580 };
  lastMap = 0;
  lastSave = 0;
  lastPrompt = '';
  worldBindings: { name: string; fn: EventListener }[] = [];
  constructor() {
    super('adventure');
  }
  preload() {
    this.load.image('village', '/assets/dakendorp.png');
    this.load.spritesheet('sprites', '/assets/sprites.png', { frameWidth: 256, frameHeight: 256 });
    this.load.spritesheet('props', '/assets/props.png', { frameWidth: 512, frameHeight: 512 });
  }
  create() {
    emit('challenge-hud', null);
    emit('prompt', '');
    this.x = store.data.checkpoint.x;
    this.y = store.data.checkpoint.y;
    this.checkpoint = { ...store.data.checkpoint };
    this.clock = 0;
    this.lastSave = 0;
    this.lastMap = 0;
    this.jumpStart = -10000;
    this.lastJump = -10000;
    this.lastHit = -10000;
    this.lastAttack = -10000;
    this.mode = 'explore';
    this.explored = new Set(store.data.explored);
    this.targets = [];
    this.obstacles = [];
    this.lastPrompt = '';
    this.add.image(768, 512, 'village');
    this.decor = this.add.container(0, 0);
    this.shadow = this.add.ellipse(this.x, this.y + 7, 51, 17, 0x423e21, 0.25).setDepth(1999);
    this.hero = this.add
      .image(this.x, this.y, 'sprites', 0)
      .setDisplaySize(116, 116)
      .setOrigin(0.5, 0.85)
      .setDepth(2000);
    this.fog = this.add.graphics().setDepth(1500);
    this.fx = this.add.graphics().setDepth(1900);
    this.balanceArt = this.add.container(0, 0).setDepth(1800).setVisible(false);
    for (const x of [480, 770, 1060])
      this.balanceArt.add(this.add.image(x, 505, 'props', 0).setDisplaySize(370, 170));
    for (const x of [330, 1210])
      this.balanceArt.add(this.add.image(x, 505, 'props', 1).setDisplaySize(155, 155));
    this.lasso = this.add
      .image(0, 0, 'props', 2)
      .setDisplaySize(135, 135)
      .setDepth(1901)
      .setVisible(false);
    this.configureCamera();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.configureCamera, this);
    this.refreshWorld();
    this.reveal();
    this.listen('refresh-world', () => this.refreshWorld());
    this.listen('restart-scene', () => this.scene.restart());
    const reset = () => this.scene.restart();
    store.addEventListener('reset', reset);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.worldBindings.forEach(({ name, fn }) => events.removeEventListener(name, fn));
      this.worldBindings = [];
      store.removeEventListener('reset', reset);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.configureCamera, this);
    });
    this.input.on('pointerdown', () => audio.unlock());
    this.game.canvas.setAttribute(
      'aria-label',
      'Het Dakendorp. Beweeg met WASD of pijltjes, E voor onderzoeken, spatie om te springen.',
    );
    this.game.canvas.setAttribute('role', 'img');
    emit('ready');
    this.publishMap();
  }
  listen(name: string, fn: () => void) {
    events.addEventListener(name, fn);
    this.worldBindings.push({ name, fn });
  }
  configureCamera() {
    const camera = this.cameras.main,
      w = this.scale.width,
      h = this.scale.height;
    const compact = w < 650 || w / h > 2.2;
    camera.setZoom(compact ? Math.max(w / 900, h / 800) : Math.min(w / 1536, h / 1024));
    camera.setBounds(0, 0, 1536, 1024);
    if (compact) camera.startFollow(this.shadow, true, 0.12, 0.12);
    else {
      camera.stopFollow();
      camera.centerOn(768, 512);
    }
  }
  addArt(x: number, y: number, frame: number, size: number, key = 'sprites') {
    const image = this.add
      .image(x, y, key, frame)
      .setDisplaySize(size, size)
      .setOrigin(0.5, 0.82)
      .setDepth(Math.round(y));
    this.decor.add(image);
    return image;
  }
  label(x: number, y: number, text: string, color = '#fff9e9') {
    const l = this.add
      .text(x, y, text, {
        fontFamily: 'DM Sans, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color,
        backgroundColor: '#38452acb',
        padding: { x: 12, y: 7 },
      })
      .setOrigin(0.5)
      .setDepth(1450);
    this.decor.add(l);
    return l;
  }
  refreshWorld() {
    this.tweens.killTweensOf(this.decor.getAll());
    this.decor.removeAll(true);
    this.targets = [];
    this.obstacles = [];
    const s = store.data,
      n = activeChallenge(s.completed)?.id;
    // Physical props share geometry with their illustrated footprints.
    for (const [x, y, f, sz, r] of [
      [565, 650, 22, 100, 29],
      [940, 715, 23, 100, 23],
      [1240, 490, 22, 95, 28],
      [310, 360, 23, 95, 24],
    ] as number[][]) {
      this.addArt(x, y, f, sz);
      this.obstacles.push({ x, y: y - 14, r });
    }
    // An inspectable plate in Sander's home corner; its sole inspection line is specified in the brief.
    this.addArt(295, 730, 5, 85, 'props');
    this.targets.push({ x: 295, y: 730, type: 'meal', name: 'Inspecteren' });
    // The laundry challenge is part of this same rooftop, not an unrelated minigame menu.
    this.addArt(410, 320, 3, 200, 'props');
    this.addArt(315, 410, 4, 95, 'props');
    this.targets.push({
      x: 345,
      y: 405,
      type: 'balance',
      name: s.completed.includes(2) ? 'Waslijn opnieuw proberen' : 'De waslijn onderzoeken',
    });
    this.addArt(920, 330, 4, 100, 'props');
    for (const [i, x] of [680, 825, 970, 1115].entries()) this.addArt(x, 293, 18 + i, 102);
    this.targets.push({ x: 900, y: 340, type: 'chimneys', name: 'Schoorstenen onderzoeken' });
    CLUES.forEach((c) => {
      if (s.clues.includes(c.id)) return;
      const art = this.addArt(c.x, c.y, c.frame, c.id === 'paw' ? 85 : 74);
      this.targets.push({ x: c.x, y: c.y, name: c.name, type: 'clue', id: c.id, sprite: art });
      const glow = this.add.circle(c.x, c.y - 24, 29, 0xffedb5, 0.13).setDepth(c.y - 2);
      this.decor.add(glow);
      if (!s.settings.reducedMotion)
        this.tweens.add({
          targets: glow,
          alpha: { from: 0.15, to: 0.6 },
          scale: { from: 0.8, to: 1.2 },
          duration: 1300,
          repeat: -1,
          yoyo: true,
        });
    });
    const fishPos = [
      [555, 445],
      [660, 385],
      [790, 740],
      [1015, 540],
      [1190, 585],
      [850, 470],
      [420, 740],
      [1040, 380],
      [600, 710],
    ];
    fishPos.forEach(([x, y], i) => {
      if (!s.collectedFish.includes(i)) {
        const art = this.addArt(x, y, 14, 49);
        this.targets.push({ x, y, type: 'fish', id: String(i), name: 'Vis', sprite: art });
      }
    });
    if (n === 2) this.label(362, 452, 'De waslijn', '#fff2cd');
    if (n === 3) this.label(900, 370, 'Vier schoorstenen. Eén geheim.');
    if (n === 4) {
      this.addArt(1100, 530, 6, 102);
      this.label(1100, 560, 'Razende Rinus');
      this.targets.push({ x: 1100, y: 530, type: 'boss', name: 'Rinus uitdagen' });
    }
    if (s.completed.includes(4)) {
      this.addArt(1110, 530, 8, 105);
      this.addArt(1250, 735, 15, 85);
      this.targets.push({ x: 1250, y: 735, type: 'next', name: 'Naar Het Wilde Woud' });
      this.label(1200, 790, 'Het Wilde Woud →');
    }
    this.drawFog();
    this.publishMap();
  }
  update(_time: number, delta: number) {
    if (controls.blocked) {
      controls.actions.clear();
      return;
    }
    const dt = Math.min(delta / 1000, 0.1);
    this.clock += dt * 1000;
    if (this.mode === 'balance') {
      this.updateBalance(dt);
      return;
    }
    const v = controls.vector,
      moving = Math.hypot(v.x, v.y) > 0.05;
    const speed =
      (controls.sneak
        ? CONFIG.movement.sneak
        : controls.sprint
          ? CONFIG.movement.sprint
          : CONFIG.movement.walk) * (store.data.skills.speed ? 1.18 : 1);
    const jumping = this.clock - this.jumpStart < CONFIG.movement.jumpDuration;
    if (controls.take('jump')) {
      if (!jumping && this.clock - this.lastJump > CONFIG.movement.jumpCooldown) {
        this.jumpStart = this.clock;
        this.lastJump = this.clock;
        this.airJumps = 1;
        audio.play('jump');
      } else if (jumping && this.airJumps === 1 && store.data.skills.doubleJump) {
        this.jumpStart = this.clock;
        this.airJumps = 2;
        audio.play('jump');
      }
    }
    const oldX = this.x,
      oldY = this.y;
    this.x = Phaser.Math.Clamp(this.x + v.x * speed * dt, CONFIG.world.left, CONFIG.world.right);
    this.y = Phaser.Math.Clamp(
      this.y + v.y * speed * dt,
      CONFIG.world.top + 45,
      CONFIG.world.bottom,
    );
    if (!jumping) {
      for (const o of this.obstacles) {
        const distance = Math.hypot(this.x - o.x, this.y - o.y);
        if (distance < o.r + 19 && distance < Math.hypot(oldX - o.x, oldY - o.y)) {
          this.x = oldX;
          this.y = oldY;
        }
      }
    }
    let frame = 0;
    if (moving) frame = v.y < -0.4 ? 2 : v.x < -0.2 ? 3 : 1;
    const jumpT = (this.clock - this.jumpStart) / CONFIG.movement.jumpDuration;
    const elevation = jumpT >= 0 && jumpT < 1 ? Math.sin(jumpT * Math.PI) * 62 : 0;
    if (elevation > 2) frame = 4;
    if (this.clock - this.lastAttack < 220) frame = 5;
    this.hero.setFrame(frame).setPosition(this.x, this.y - elevation);
    this.hero.setAngle(
      store.data.settings.reducedMotion
        ? 0
        : moving && elevation === 0
          ? Math.sin(this.clock / 85) * 2
          : 0,
    );
    this.shadow.setPosition(this.x, this.y + 7).setScale(1 - elevation / 180);
    if (controls.take('attack')) this.attack();
    if (controls.take('special')) {
      if (store.data.skills.doubleJump) {
        controls.actions.add('jump');
      } else emit('toast', 'Nieuwe vaardigheden ontdek je in de volgende gebieden.');
    }
    if (this.mode === 'boss') this.updateBoss(dt);
    else {
      this.updateTargets();
      if (controls.take('interact') && this.nearest) this.interact(this.nearest);
    }
    if (this.clock - this.lastMap > 160) {
      this.lastMap = this.clock;
      this.reveal();
      this.publishMap();
    }
    if (this.clock - this.lastSave > 2500) {
      store.change((s) => {
        s.checkpoint = { x: this.x, y: this.y };
        s.explored = [...this.explored];
        s.playSeconds += 2.5;
      }, false);
      this.lastSave = this.clock;
    }
  }
  updateTargets() {
    for (const t of this.targets) {
      if (t.type === 'fish' && t.sprite?.active && Math.hypot(this.x - t.x, this.y - t.y) < 44) {
        t.sprite.destroy();
        store.change((s) => {
          s.collectedFish.push(Number(t.id));
          s.fish++;
        });
        audio.play('item');
        this.floatText(t.x, t.y, '+1 vis');
      }
    }
    this.nearest = this.targets
      .filter((t) => t.type !== 'fish' && (!t.sprite || t.sprite.active))
      .filter((t) => Math.hypot(this.x - t.x, this.y - t.y) < 105)
      .sort(
        (a, b) => Math.hypot(this.x - a.x, this.y - a.y) - Math.hypot(this.x - b.x, this.y - b.y),
      )[0];
    const text = this.nearest?.name || '';
    if (text !== this.lastPrompt) {
      emit('prompt', text);
      this.lastPrompt = text;
    }
    this.fx.clear();
    if (this.nearest) {
      this.fx.lineStyle(2, 0xfff0bc, 0.7);
      this.fx.strokeEllipse(this.nearest.x, this.nearest.y + 5, 73, 28);
    }
  }
  interact(target: Target) {
    audio.play('click');
    if (target.type === 'clue') {
      const c = CLUES.find((c) => c.id === target.id)!;
      store.change((s) => {
        if (!s.clues.includes(c.id)) {
          s.clues.push(c.id);
          s.fish += 2;
        }
      });
      audio.play('item');
      const all = CLUES.every((clue) => store.data.clues.includes(clue.id));
      if (all) store.complete(1);
      this.refreshWorld();
      emit('dialog', {
        title: c.name,
        text:
          c.text +
          (all
            ? ' De drie sporen zijn compleet. Je opsporingsdagboek is bijgewerkt. Bij de waslijn zie je een nieuwe route.'
            : ''),
        frame: c.frame,
        after: () => {
          if (all) {
            audio.play('win');
            emit('toast', 'Uitdaging voltooid · +5 vissen · Checkpoint opgeslagen');
          }
        },
      });
    }
    if (target.type === 'meal')
      emit('dialog', { title: 'Onderzoeken', text: 'Een uitstekend avondmaal.', frame: undefined });
    if (target.type === 'balance') {
      if (!store.data.completed.includes(1)) {
        emit('toast', 'Eerst de drie sporen vinden. Die muizen zijn niet ver weg.');
        return;
      }
      emit('dialog', {
        title: 'De wiebelende waslijnen',
        text: 'De wind trekt aan je laarzen. Houd de poot in het groene midden met A/D of de pijltjes. Op mobiel gebruik je de joystick. Blijf 18 seconden in evenwicht. Druk op E om een poging te verlaten. Halverwege wacht een checkpoint.',
        frame: 4,
        button: 'Op de waslijn',
        after: () => this.startBalance(),
      });
    }
    if (target.type === 'chimneys') {
      if (!store.data.completed.includes(2)) {
        emit('toast', 'De geheime toegang ligt hoger. Probeer eerst de wiebelende waslijnen.');
        return;
      }
      if (store.data.completed.includes(3)) {
        emit('toast', 'De schoorstenen zingen nog na. Rinus wacht rechts op het plein.');
        return;
      }
      emit('open', 'chimneys');
    }
    if (target.type === 'boss')
      emit('dialog', {
        title: '“Vang me dan, sportkat!”',
        text: 'Rinus springt in een rechte lijn. De rode baan verklapt waar hij landt: stap opzij of spring. Na zijn sprint is hij even duizelig. Ga dichtbij staan en druk op F om hem te vangen. Drie goede vangmomenten zijn genoeg.',
        frame: 6,
        button: 'De jacht begint',
        after: () => this.startBoss(),
      });
    if (target.type === 'next')
      emit('dialog', {
        title: 'Een medaillon rijker.',
        text: 'Rinus is ingerekend en de route naar Het Wilde Woud is gevonden. Hier eindigt de eerste speelbare versie. Je medaillon, sporen en records zijn opgeslagen. Het vervolg wordt in de volgende bouwfase toegevoegd.',
        frame: 15,
        button: 'Nog even de daken op',
      });
  }
  floatText(x: number, y: number, text: string) {
    const label = this.add
      .text(x, y - 65, text, {
        fontFamily: 'DM Sans',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#fff8d8',
        stroke: '#59603c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(2200);
    this.tweens.add({
      targets: label,
      y: y - 115,
      alpha: 0,
      duration: 1100,
      onComplete: () => label.destroy(),
    });
  }
  reveal() {
    const cx = Math.floor(this.x / 48),
      cy = Math.floor(this.y / 48);
    let changed = false;
    for (let dx = -6; dx <= 6; dx++)
      for (let dy = -6; dy <= 6; dy++)
        if (dx * dx + dy * dy <= 40) {
          const x = cx + dx,
            y = cy + dy;
          if (x >= 0 && x < 32 && y >= 0 && y < 22) {
            const key = `${x},${y}`;
            if (!this.explored.has(key)) {
              changed = true;
              this.explored.add(key);
            }
          }
        }
    if (changed) this.drawFog();
  }
  drawFog() {
    this.fog.clear();
    for (let x = 4; x < 28; x++)
      for (let y = 5; y < 18; y++) {
        const discovered = this.explored.has(`${x},${y}`);
        if (!discovered) {
          this.fog.fillStyle(0x424e34, 0.38);
          this.fog.fillRect(x * 48, y * 48, 48, 48);
        }
      }
  }
  publishMap() {
    emit('map', {
      x: this.x,
      y: this.y,
      explored: [...this.explored],
      markers: this.targets
        .filter(
          (t) =>
            (t.type !== 'fish' && t.type !== 'meal' && t.type !== 'clue') ||
            (t.type === 'clue' && !store.data.clues.includes(t.id!)),
        )
        .map((t) => ({
          x: t.x,
          y: t.y,
          color: t.type === 'clue' ? '#f7cf70' : t.type === 'next' ? '#719658' : '#e36e49',
        })),
    });
  }
  startBalance() {
    this.mode = 'balance';
    this.balanceTime = 0;
    this.balanceElapsed = 0;
    this.balancePosition = 0;
    this.balanceVelocity = 0;
    this.balanceProgress = 0;
    this.checkpoint = { x: this.x, y: this.y };
    this.x = 360;
    this.y = 500;
    emit('prompt', 'De waslijn verlaten');
    this.lastPrompt = 'De waslijn verlaten';
    this.decor.setAlpha(0.45);
    this.fog.setAlpha(0.25);
    this.fx.clear();
    this.balanceArt.setVisible(true);
  }
  updateBalance(dt: number) {
    if (controls.take('interact')) {
      this.endBalance();
      emit('toast', 'Even terug op vaste grond. Je kunt altijd opnieuw proberen.');
      return;
    }
    controls.take('jump');
    controls.take('attack');
    controls.take('special');
    this.balanceTime += dt;
    this.balanceElapsed += dt;
    const v = controls.vector;
    const wind = Math.sin(this.balanceTime * 1.6) * 0.2 + Math.sin(this.balanceTime * 3.1) * 0.075;
    this.balanceVelocity += (wind + v.x * 0.85 + this.balancePosition * 0.48) * dt;
    this.balanceVelocity *= Math.pow(0.12, dt);
    this.balancePosition += this.balanceVelocity * dt;
    this.balanceProgress += dt / 18;
    const limit = store.data.settings.assistance ? 0.72 : 0.46;
    this.fx.clear();
    this.x = 350 + this.balanceProgress * 850;
    this.y = 510 + this.balancePosition * 55;
    this.hero
      .setPosition(this.x, this.y)
      .setFrame(1)
      .setAngle(this.balancePosition * 25);
    this.shadow.setPosition(this.x, this.y + 9);
    emit(
      'challenge-hud',
      `<strong>De wiebelende waslijnen</strong><div class="balance-meter"><span class="balance-safe" style="width:${limit * 100}%"></span><i style="left:${50 + this.balancePosition * 50}%"></i></div><div class="challenge-details"><span>A / D · Houd het midden</span><b>${Math.min(18, this.balanceTime).toFixed(1)} / 18 s</b></div><div class="time-track"><i style="width:${Math.min(100, this.balanceProgress * 100)}%"></i></div>`,
    );
    if (Math.abs(this.balancePosition) > limit) {
      const checkpoint = this.balanceProgress >= 0.5;
      audio.play('hurt');
      this.balancePosition = 0;
      this.balanceVelocity = 0;
      this.balanceProgress = checkpoint ? 0.5 : 0;
      this.balanceTime = checkpoint ? 9 : 0;
      emit(
        'toast',
        checkpoint
          ? 'Bijna, Sander! Je hervat vanaf het midden.'
          : 'Bijna, Sander! Kleine correcties houden je op de lijn.',
      );
    }
    if (this.balanceProgress >= 1) {
      const record = this.balanceElapsed;
      store.change((s) => (s.records.balance = Math.min(s.records.balance || Infinity, record)));
      store.complete(2);
      this.endBalance();
      audio.play('win');
      emit('dialog', {
        title: 'Op vier stevige pootjes.',
        text: 'De overkant! Je kunt nu bij de schoorstenen. Vier kleuren wachten op je. Misschien vertellen de gevonden sporen in welke volgorde ze moeten zingen.',
        frame: 4,
        button: 'Op naar de schoorstenen',
      });
    }
  }
  endBalance() {
    this.mode = 'explore';
    this.x = this.checkpoint.x;
    this.y = this.checkpoint.y;
    this.hero.setAngle(0);
    this.decor.setAlpha(1);
    this.fog.setAlpha(1);
    this.balanceArt.setVisible(false);
    this.fx.clear();
    emit('challenge-hud', null);
    this.refreshWorld();
  }
  startBoss() {
    this.mode = 'boss';
    this.checkpoint = { x: this.x, y: this.y };
    this.x = 650;
    this.y = 650;
    this.decor.setAlpha(0.22);
    this.targets = [];
    this.boss = this.add
      .image(1100, 420, 'sprites', 6)
      .setDisplaySize(110, 110)
      .setOrigin(0.5, 0.82)
      .setDepth(2050);
    this.bossHits = 0;
    this.bossTime = 0;
    this.bossPhase = 'recover';
    this.bossTimer = 1.6;
    this.fx.clear();
    emit('prompt', '');
    this.lastPrompt = '';
    store.change((s) => (s.health = 3));
  }
  updateBoss(dt: number) {
    this.bossTime += dt;
    this.bossTimer -= dt;
    const b = this.boss!;
    this.fx.clear();
    const easier = store.data.settings.assistance;
    if (this.bossPhase === 'warning') {
      this.fx.lineStyle(64, 0xd54732, 0.24);
      this.fx.beginPath();
      this.fx.moveTo(b.x, b.y);
      this.fx.lineTo(this.bossAim.x, this.bossAim.y);
      this.fx.strokePath();
      this.fx.lineStyle(3, 0xffefd0, 0.8);
      this.fx.strokeCircle(this.bossAim.x, this.bossAim.y, 48);
      if (this.bossTimer <= 0) {
        this.bossFrom = { x: b.x, y: b.y };
        this.bossPhase = 'dash';
        this.bossTimer = easier ? 0.7 : 0.46;
        b.setFrame(7);
      }
    } else if (this.bossPhase === 'dash') {
      const d = easier ? 0.7 : 0.46,
        p = Phaser.Math.Clamp(1 - this.bossTimer / d, 0, 1);
      b.setPosition(
        Phaser.Math.Linear(this.bossFrom.x, this.bossAim.x, p),
        Phaser.Math.Linear(this.bossFrom.y, this.bossAim.y, p),
      );
      if (
        Math.hypot(this.x - b.x, this.y - b.y) < 60 &&
        this.clock - this.jumpStart > CONFIG.movement.jumpDuration
      )
        this.hurt();
      if (this.mode !== 'boss') return;
      if (this.bossTimer <= 0) {
        this.bossPhase = 'stunned';
        this.bossTimer = easier ? 2.8 : 1.85;
        b.setFrame(6);
        audio.tone(80, 0.12);
      }
    } else if (this.bossPhase === 'stunned') {
      this.lasso.setVisible(true).setPosition(b.x, b.y - 10);
      b.setAngle(Math.sin(this.bossTime * 18) * 8);
      this.fx.lineStyle(3, 0xf5df85, 0.8);
      this.fx.strokeCircle(b.x, b.y - 30, 65);
      const near = Math.hypot(this.x - b.x, this.y - b.y) < 125;
      emit('prompt', near ? 'F · Vang Rinus!' : '');
      if (this.bossTimer <= 0) {
        this.bossPhase = 'recover';
        this.bossTimer = 0.8;
        b.setAngle(0);
        emit('prompt', '');
      }
    } else if (this.bossTimer <= 0) {
      this.bossPhase = 'warning';
      this.bossTimer = easier ? 1.55 : 1.1;
      // An announced, locked aim is fair: the player has time to evade it.
      this.bossAim = { x: this.x, y: this.y };
      b.setFrame(6);
      b.setAngle(0);
    }
    if (this.bossPhase !== 'stunned') this.lasso.setVisible(false);
    emit(
      'challenge-hud',
      `<strong>Razende Rinus</strong><div class="boss-pips">${[0, 1, 2].map((i) => `<span class="${i < this.bossHits ? 'caught' : ''}"></span>`).join('')}</div><div class="challenge-details"><span>${this.bossPhase === 'warning' ? 'Kijk uit · hij maakt zich klaar!' : this.bossPhase === 'dash' ? 'Spring of stap opzij!' : this.bossPhase === 'stunned' ? 'Nu! Ga dichtbij en druk op F.' : 'Blijf in beweging.'}</span></div>`,
    );
    controls.take('interact');
  }
  attack() {
    if (this.clock - this.lastAttack < 420) return;
    this.lastAttack = this.clock;
    audio.play('attack');
    if (
      this.mode === 'boss' &&
      this.bossPhase === 'stunned' &&
      Math.hypot(this.x - this.boss!.x, this.y - this.boss!.y) < 125
    ) {
      this.bossHits++;
      this.floatText(this.boss!.x, this.boss!.y, `${this.bossHits} / 3`);
      audio.play('item');
      if (this.bossHits >= 3) {
        this.winBoss();
        return;
      }
      this.bossPhase = 'recover';
      this.bossTimer = 1.1;
      this.boss!.setAngle(0).setPosition(
        this.bossHits % 2 ? 1150 : 400,
        this.bossHits % 2 ? 390 : 420,
      );
      emit('prompt', '');
    }
  }
  hurt() {
    if (this.clock - this.lastHit < 1300) return;
    this.lastHit = this.clock;
    audio.play('hurt');
    this.tweens.add({ targets: this.hero, alpha: 0.35, duration: 100, yoyo: true, repeat: 4 });
    if (!store.data.settings.reducedMotion) this.cameras.main.shake(120, 0.003);
    if (store.data.health <= 1) {
      this.endBoss();
      store.change((s) => (s.health = 3));
      emit('dialog', {
        title: 'Bijna, Sander!',
        text: 'Zelfs topkatten hebben oefening nodig. Rinus verraadt zijn richting met de rode baan. Ontwijk die en gebruik het korte vangmoment erna. Je eerdere voortgang blijft bewaard.',
        frame: 0,
        button: 'Nog een poging',
        after: () => this.startBoss(),
      });
    } else store.change((s) => s.health--);
  }
  endBoss() {
    this.mode = 'explore';
    this.boss?.destroy();
    this.boss = undefined;
    this.lasso.setVisible(false);
    this.x = this.checkpoint.x;
    this.y = this.checkpoint.y;
    this.decor.setAlpha(1);
    this.fx.clear();
    emit('challenge-hud', null);
    this.refreshWorld();
  }
  winBoss() {
    const time = this.bossTime;
    store.change((s) => (s.records.rinus = Math.min(s.records.rinus || Infinity, time)));
    store.complete(4);
    this.endBoss();
    audio.play('win');
    emit('dialog', {
      title: 'Rinus in de kraag gevat!',
      text: '“Goed dan. Jij wint deze ronde.” Rinus overhandigt het eerste medaillon. Achter de daken ligt Het Wilde Woud. Voor nu zit je eerste avontuur erop; je voortgang blijft bewaard voor het vervolg.',
      frame: 15,
      button: 'Mijn eerste medaillon!',
    });
  }
}
