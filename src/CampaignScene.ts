import Phaser from 'phaser';
import { CHALLENGES, CHAPTERS, challengeChapter } from './data';
import { store, events, emit, hasAssistance } from './state';
import { controls } from './controls';
import { audio } from './audio';
import { CaptureBuffer } from './capture-input';
import {
  campaignPlatformLevel,
  createRunner,
  advanceRunner,
  resetRunner,
  platformPosition,
  platformWalkerPosition,
  platformChaseSpeed,
  platformChaseGap,
  platformChaseCaught,
  platformRuntime,
  type PlatformLevel,
  type Runner,
} from './platform';
import {
  readPlatformAttempt,
  losePlatformAttempt,
  writePlatformAttempt,
  clearPlatformAttempt,
} from './platform-attempt';

type Kind = 'platform' | 'stealth' | 'intercept' | 'arena' | 'dark' | 'traps' | 'dive' | 'puzzle';
type Enemy = {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  aimX: number;
  aimY: number;
  phase: 'warning' | 'dash' | 'rest';
  time: number;
  alive: boolean;
  captain: boolean;
  capturable: boolean;
  following: boolean;
};
type Collectable = { sprite: Phaser.GameObjects.Image; x: number; y: number; id: number };
const PUZZLES = new Set([7, 11, 15, 17, 21]);
const PLATFORM_IDS = new Set([5, 8, 9, 18, 19, 20, 23, 24]);
const INSTRUCTIONS: Record<number, string> = {
  5: 'Een echt springparcours! Loop met A/D of de joystick, spring met spatie en sprint met Shift. Spring over de gaten en wacht tot de slingerende obstakels voorbij zijn. De enige gele vlag bewaart je plek tot je derde verloren leven. Eerst leer je het met één sprong; de dubbele sprong verdien je aan de overkant.',
  6: 'De hond slaapt licht. Loop naar de vlag rechtsboven. Bewegen maakt geluid; sprinten maakt veel meer geluid. Houd C of Ctrl vast om te sluipen, of beweeg de joystick voorzichtig. Tijdens de luisterfase moet je stilstaan. Laat de geluidsmeter zakken voordat je verdergaat.',
  8: 'De rode achtervolgingslijn is sneller. Sommige boomstammen liggen te hoog voor één sprong: gebruik verplicht je tweede sprong. Meer stammen schuiven heen en weer. Victor neemt de hoge route. Blijf zijn schaduw voor en gebruik je dubbele sprong: druk tijdens je sprong nogmaals op spatie. Aan het einde moet je Victor met F vangen. Hij blijft daar heen en weer rennen, dus snijd zijn bocht af.',
  9: 'Muizen patrouilleren op de stammen en vleermuizen kruisen je sprong. Spring over de muizen heen en wacht op een vrije aanvliegroute. Spring van boot naar boot. De boten deinen en schuiven: kijk eerst waar je gaat landen. Spatie tweemaal geeft een dubbele sprong. De gele vlag is het enige checkpoint. De eerste twee fouten mag je daar hervatten; de derde zet je terug bij het begin.',
  10: 'Vang de vier visdieven met F als je dichtbij bent. Ze maken een schijnbeweging, sprinten langs je heen en komen even op adem. Hun rode sprintbaan doet pijn: spring eroverheen en vang ze tijdens hun herstel.',
  12: 'Sander duikt! Stuur met A/D of de joystick tussen de balken door en verzamel minstens vijf gouden alfabetstukjes. Spatie remt je val kort af. Raak je een balk, dan begint de hele duik opnieuw en verlies je alle alfabetstukjes van die poging. Je moet foutloos beneden aankomen met minstens vijf stukjes.',
  13: 'Simon stuurt drie golven muizen op je af. Rode banen kondigen hun sprint aan. Spring om botsingen te ontwijken en gebruik F van dichtbij wanneer een muis op adem komt. Na iedere golf herstel je één hartje.',
  14: 'Vang de vier muizen in het donker. Q geeft drie seconden nachtzicht; daarna moet het even opladen. Ga naast een muis staan en druk op F, of gebruik de vangknop op het scherm. Ook een lopende muis kun je van dichtbij vangen. Hun sprint blijft gevaarlijk.',
  16: 'De rollen zijn omgedraaid. Lok drie muizen in de koperen vallen. Ga achter een val staan, wacht op de rode sprintbaan en spring opzij zodra de muis aanvalt. F houdt een muis kort bezig, maar alleen de vallen rekenen hem in.',
  18: 'Elke laag is verplicht: de stammen staan te hoog om een laag over te slaan. Ontsnap via de smalle richels omhoog. Je dubbele sprong is onmisbaar. Er is één veilige vlag halverwege. Ontwijk de slingerende obstakels en bereik het luik bovenaan. Daar leer je muurklimmen voor de laatste gebieden.',
  19: 'Negen hindernissecties achter elkaar, met maar één checkpoint halverwege de volledige route. Spring, rem en kies het juiste moment bij bewegende stammen. Na drie verloren levens moet je alle negen secties opnieuw doen. De klok blijft meetellen.',
  20: 'Gammele stammen herken je aan hun barsten en aftelklok. Eén seconde na je eerste landing vallen ze omlaag (1,5 seconde met gekochte hulp). Start, eindplatform en het enige checkpoint blijven staan. Dit parcours combineert alles: kleine landingen, bewegende platforms, dubbele sprongen en snelle obstakels. Bereik het checkpoint halverwege en kies je moment. Muurklimmen helpt je bij de randen: druk Q dicht bij een platformrand en spring nogmaals voor één reddingssprong.',
  22: 'Knaagtand vecht in drie fases. Lok hem naar het midden van de arena: langs de rand kan hij buiten je vangbereik uitlopen. Vang hem zes keer met F na zijn sprint. Elke tweede vangst maakt hem sneller en roept een extra wachter op. Spring over rode sprintbanen. De drie koperen vallen geven elk één keer per poging een langer vangmoment als je hem erdoorheen lokt.',
  23: 'Je moet iedere genummerde laag gebruiken en echt op de bovenste laag landen. Ook met muurklimmen kun je geen laag overslaan. Klim langs tandwielen en slingerende gewichten. Gebruik de dubbele sprong. Druk Q dicht bij een platformrand en spring nogmaals voor één reddingssprong met je muurklimvaardigheid. De toren heeft één checkpoint halverwege. Het uurwerk wacht niet op overhaaste katten.',
  24: 'Houd Shift of de sprintknop vast: gewoon lopen is te langzaam voor de rode laser. Die start zodra je horizontaal beweegt. Gammele stammen vallen één seconde na je landing en vleermuizen kruisen je sprongen. De Grote Pieper vlucht over de klokbalken. Houd zijn schaduw achter je, spring zo laag als nodig en bereik het laatste balkon. Daar vang je hem met F, na zijn korte omkeer. Eén laatste sprong, één laatste muis!',
};

/** Hosts reusable action rules; puzzle content stays in the DOM puzzle module. */
export class CampaignScene extends Phaser.Scene {
  id = 5;
  kind: Kind = 'platform';
  hero!: Phaser.GameObjects.Image;
  shadow!: Phaser.GameObjects.Ellipse;
  worldArt!: Phaser.GameObjects.Graphics;
  background!: Phaser.GameObjects.Image;
  veil!: Phaser.GameObjects.Rectangle;
  overlay!: Phaser.GameObjects.Graphics;
  runner?: Runner;
  level?: PlatformLevel;
  x = 170;
  y = 720;
  clock = 0;
  elapsed = 0;
  invulnerable = 0;
  jumpUntil = 0;
  lastJump = -10;
  lastAttack = -10;
  captureInput = new CaptureBuffer();
  noise = 0;
  checkpoint = { x: 170, y: 720 };
  enemies: Enemy[] = [];
  targets: { x: number; y: number; sprite: Phaser.GameObjects.Image; found: boolean }[] = [];
  fish: Collectable[] = [];
  traps = [
    { x: 440, y: 390 },
    { x: 790, y: 680 },
    { x: 1130, y: 410 },
  ];
  usedBossTraps = new Set<number>();
  caught = 0;
  wave = 0;
  bossHits = 0;
  completed = false;
  lastHud = 0;
  nightUntil = 0;
  nightReady = 0;
  diveTokens = 0;
  diveFailures = 0;
  diverBrake = 0;
  ghost = 0;
  warningText = '';
  wallRescueUsed = false;
  savedCheckpoint = 0;
  platformArt: Phaser.GameObjects.Image[] = [];
  platformLabels: (Phaser.GameObjects.Text | undefined)[] = [];
  chaseStarted = false;
  highestLayer = 0;
  walkerArt: Phaser.GameObjects.Image[] = [];
  batArt: Phaser.GameObjects.Image[] = [];
  bindings: { name: string; fn: EventListener }[] = [];
  constructor() {
    super('campaign');
  }
  init(data: { id?: number }) {
    this.id = Math.max(5, Math.min(24, Math.floor(data.id || 5)));
  }
  create() {
    this.kind = PUZZLES.has(this.id)
      ? 'puzzle'
      : PLATFORM_IDS.has(this.id)
        ? 'platform'
        : this.id === 6
          ? 'stealth'
          : this.id === 10
            ? 'intercept'
            : this.id === 12
              ? 'dive'
              : this.id === 14
                ? 'dark'
                : this.id === 16
                  ? 'traps'
                  : 'arena';
    this.clock = this.elapsed = this.invulnerable = this.jumpUntil = 0;
    this.lastJump = this.lastAttack = -10;
    this.captureInput.clear();
    this.noise = this.caught = this.wave = this.bossHits = this.diveTokens = this.diveFailures = 0;
    this.completed = false;
    this.nightUntil = this.nightReady = this.lastHud = this.diverBrake = 0;
    this.runner = undefined;
    this.level = undefined;
    this.usedBossTraps.clear();
    this.targets = [];
    this.enemies = [];
    this.fish = [];
    this.platformArt = [];
    this.platformLabels = [];
    this.chaseStarted = false;
    this.highestLayer = 0;
    this.walkerArt = [];
    this.batArt = [];
    this.bindings = [];
    this.checkpoint = { x: 170, y: 720 };
    this.x = 170;
    this.y = 720;
    const chapter = challengeChapter(this.id);
    store.change((s) => {
      s.chapter = chapter;
      s.health = 3;
    });
    document.querySelector('.game-frame')!.classList.remove('is-balancing');
    document.querySelector('[data-action="interact"]')!.setAttribute('aria-label', 'Onderzoeken');
    document.querySelector('.game-frame')!.classList.add('is-campaign');
    document.querySelector('.game-frame')!.classList.toggle('is-diving', this.kind === 'dive');
    document.querySelector('.game-frame')!.classList.toggle('is-dark-hunt', this.kind === 'dark');
    emit('campaign-active', this.id);
    emit(
      'prompt',
      this.kind === 'puzzle'
        ? this.id === 7
          ? 'Start het muizendoolhof'
          : 'De puzzel openen'
        : '',
    );
    const backdrop = this.textures.exists('regions') ? 'regions' : 'village';
    this.background = this.add
      .image(768, 512, backdrop, backdrop === 'regions' ? chapter - 1 : undefined)
      .setDisplaySize(1536, 1024)
      .setScrollFactor(0)
      .setAlpha(0.82);
    this.veil = this.add
      .rectangle(768, 512, 1536, 1024, 0x182a24, this.kind === 'platform' ? 0.22 : 0.06)
      .setScrollFactor(0);
    this.worldArt = this.add.graphics().setDepth(10);
    this.shadow = this.add.ellipse(this.x, this.y + 2, 45, 13, 0x15251d, 0.3).setDepth(60);
    this.hero = this.add
      .image(this.x, this.y, 'sprites', 0)
      .setDisplaySize(96, 96)
      .setOrigin(0.5, 0.86)
      .setDepth(80);
    this.overlay = this.add.graphics().setDepth(100);
    if (this.kind === 'platform') this.setupPlatform();
    else if (this.kind === 'dive') this.setupDive();
    else this.setupGround();
    this.configureCamera();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.configureCamera, this);
    const reset = () => this.scene.start('adventure');
    store.addEventListener('reset', reset);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.bindings.forEach(({ name, fn }) => events.removeEventListener(name, fn));
      store.removeEventListener('reset', reset);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.configureCamera, this);
      document
        .querySelector('.game-frame')
        ?.classList.remove('is-campaign', 'is-diving', 'is-dark-hunt');
      emit('challenge-hud', null);
      emit('prompt', '');
    });
    this.game.canvas.setAttribute(
      'aria-label',
      `${CHAPTERS[chapter].name}. ${CHALLENGES[this.id - 1].name}. Beweeg met WASD. Spatie springt, F vangt, Q is een vaardigheid.`,
    );
    emit('ready');
    this.publishMap();
    this.publishHud();
    if (this.kind === 'puzzle') emit('open', 'trial-puzzle');
    else
      emit('dialog', {
        title: CHALLENGES[this.id - 1].name,
        text:
          INSTRUCTIONS[this.id] +
          (this.kind === 'platform'
            ? ' Elk springlevel heeft één checkpoint halverwege. Elke val, botsing of verlopen klok kost één leven. De eerste twee keer hervat je bij het checkpoint als je dat hebt bereikt. Na drie verloren levens begint dit level helemaal opnieuw, met drie nieuwe levens. Je visjes en gekochte hulp blijven bewaard.'
            : ''),
        frame: [8, 10, 13, 22, 24].includes(this.id) ? 9 : 1,
        button: 'Ik ga ervoor',
      });
  }
  configureCamera() {
    const camera = this.cameras.main;
    const w = this.scale.width,
      h = this.scale.height;
    if (this.kind === 'platform' || this.kind === 'dive') {
      camera.setZoom(w < 650 ? Math.max(w / 880, h / 860) : Math.min(w / 1320, h / 900));
      camera.setBounds(0, 0, this.level?.width || 1536, this.level?.height || 4200);
      camera.startFollow(this.hero, true, 0.12, 0.12, -130, 100);
    } else {
      camera.setZoom(w < 650 ? Math.max(w / 900, h / 800) : Math.min(w / 1536, h / 1024));
      camera.setBounds(0, 0, 1536, 1024);
      if (w < 650) camera.startFollow(this.hero, true, 0.12, 0.12);
      else {
        camera.stopFollow();
        camera.centerOn(768, 512);
      }
    }
    const cover = Math.max(w, h) / camera.zoom;
    this.background.setPosition(w / 2, h / 2).setDisplaySize(cover, cover);
    this.veil.setPosition(w / 2, h / 2).setDisplaySize(w / camera.zoom, h / camera.zoom);
  }
  setupPlatform() {
    this.level = campaignPlatformLevel(this.id);
    this.runner = createRunner(this.level);
    const attempt = readPlatformAttempt(
      this.level,
      store.data.records,
      this.id,
      store.data.completed.includes(this.id),
    );
    this.savedCheckpoint = attempt.checkpoint;
    store.change((state) => {
      state.health = attempt.lives;
      writePlatformAttempt(state.records, this.id, attempt);
    });
    this.runner.checkpoint = this.savedCheckpoint;
    if (this.savedCheckpoint > 0) {
      resetRunner(this.runner, this.level);
      this.runner.falls = 0;
    }
    this.wallRescueUsed = false;
    this.x = this.runner.x;
    this.y = this.runner.y;
    this.hero.setPosition(this.x, this.y);
    this.ghost = this.runner.x - platformChaseGap(this.id);
    this.chaseStarted = this.id !== 24;
    this.highestLayer = this.savedCheckpoint;
    for (const p of this.level.platforms.filter((p) => p.checkpoint)) {
      this.add
        .image(p.x - 35, p.y - 29, 'props', 4)
        .setDisplaySize(65, 65)
        .setDepth(25);
    }
    const goal = this.level.goal;
    this.add
      .image(goal.x, goal.y - 40, 'props', 4)
      .setDisplaySize(112, 112)
      .setDepth(25);
    if ([8, 24].includes(this.id)) {
      const sprite = this.add
        .image(goal.x, goal.y, 'sprites', 7)
        .setDisplaySize(88, 88)
        .setOrigin(0.5, 0.85)
        .setDepth(70);
      this.targets.push({ x: goal.x, y: goal.y, sprite, found: false });
    }
    if ([8, 9, 18, 20, 23, 24].includes(this.id)) {
      this.platformArt = this.level.platforms.map((p, i) =>
        this.add
          .image(p.x, p.y + 16, 'trialCreatures', this.id === 9 && i % 2 === 0 ? 3 : 2)
          .setDisplaySize(p.width + 28, 110)
          .setDepth(20),
      );
    }
    this.platformLabels = this.level.platforms.map((p, i) =>
      p.crumbleAfter || [18, 23].includes(this.id)
        ? this.add
            .text(p.x, p.y - 24, p.crumbleAfter ? '1,0 s' : `Laag ${i + 1}`, {
              fontFamily: 'DM Sans',
              fontSize: '14px',
              color: '#fff8dc',
              stroke: '#493c2a',
              strokeThickness: 3,
            })
            .setOrigin(0.5)
            .setDepth(50)
        : undefined,
    );
    this.walkerArt = (this.level.walkers || []).map(() =>
      this.add.image(0, 0, 'sprites', 7).setDisplaySize(76, 76).setOrigin(0.5, 0.85).setDepth(65),
    );
    this.batArt = (this.level.bats || []).map(() =>
      this.add.image(0, 0, 'trialCreatures', 0).setDisplaySize(88, 76).setDepth(75),
    );
    this.addRegionFish([
      { x: this.level.platforms[2].x, y: this.level.platforms[2].y - 40 },
      { x: this.level.platforms[8].x, y: this.level.platforms[8].y - 50 },
    ]);
  }
  setupGround() {
    const g = this.worldArt;
    g.fillStyle(0xf4dfb1, 0.42);
    g.fillRoundedRect(160, 280, 1210, 520, 80);
    g.lineStyle(3, 0xfff1cc, 0.45);
    g.strokeRoundedRect(160, 280, 1210, 520, 80);
    this.addRegionFish([
      { x: 390, y: 695 },
      { x: 1215, y: 355 },
    ]);
    if (this.kind === 'stealth') {
      this.add.image(780, 500, 'sprites', 10).setDisplaySize(240, 240).setDepth(35);
      this.add.image(1320, 330, 'props', 4).setDisplaySize(100, 100).setDepth(30);
      g.lineStyle(4, 0xb9b96d, 0.7);
      g.strokeCircle(780, 500, 300);
    }
    if (this.kind === 'intercept') this.spawnWave(4);
    if (this.kind === 'arena') this.spawnWave(this.id === 22 ? 1 : 2);
    if (this.kind === 'traps') {
      this.spawnWave(3);
      this.traps.forEach((trap) => {
        g.fillStyle(0xa86c35, 1);
        g.fillCircle(trap.x, trap.y, 52);
        g.lineStyle(5, 0xe9c57b, 1);
        g.strokeCircle(trap.x, trap.y, 43);
        g.lineStyle(3, 0xf8e4ae, 0.8);
        g.lineBetween(trap.x - 22, trap.y, trap.x + 22, trap.y);
        g.lineBetween(trap.x, trap.y - 22, trap.x, trap.y + 22);
      });
    }
    if (this.kind === 'dark') this.spawnWave(4);
  }
  setupDive() {
    this.x = 768;
    this.y = 100;
    this.hero.setPosition(this.x, this.y);
    for (let i = 0; i < 10; i++) {
      const x = i % 2 === 0 ? 1000 : 560,
        y = 580 + i * 340;
      this.targets.push({
        x,
        y,
        found: false,
        sprite: this.add.image(x, y, 'sprites', 15).setDisplaySize(67, 67).setDepth(30),
      });
    }
    this.addRegionFish([
      { x: 760, y: 820 },
      { x: 620, y: 2900 },
    ]);
  }
  addRegionFish(positions: { x: number; y: number }[]) {
    const chapter = challengeChapter(this.id);
    positions.forEach((p, index) => {
      const id = 100 + chapter * 2 + index;
      if (!store.data.collectedFish.includes(id))
        this.fish.push({
          ...p,
          id,
          sprite: this.add.image(p.x, p.y, 'sprites', 14).setDisplaySize(58, 58).setDepth(45),
        });
    });
  }
  spawnWave(count: number) {
    this.wave++;
    for (let i = 0; i < count; i++) {
      const x = i % 2 === 0 ? 1120 - i * 90 : 420 + i * 70;
      const y = 350 + (i % 3) * 140;
      const captain =
        (this.id === 22 && this.enemies.length === 0) ||
        (this.id === 13 && this.wave === 3 && i === count - 1);
      this.enemies.push({
        x,
        y,
        fromX: x,
        fromY: y,
        aimX: x,
        aimY: y,
        phase: 'rest',
        time: 0.9 + i * 0.65,
        alive: true,
        captain,
        capturable: false,
        following: false,
        sprite: this.add
          .image(x, y, 'sprites', captain ? 9 : 6)
          .setDisplaySize(captain ? 120 : 83, captain ? 120 : 83)
          .setOrigin(0.5, 0.82)
          .setDepth(65),
      });
    }
  }
  get jumpHeight() {
    return this.jumpUntil > this.clock
      ? Math.sin(Math.PI * (1 - (this.jumpUntil - this.clock) / 0.65)) * 85
      : 0;
  }
  update(_time: number, delta: number) {
    if (controls.blocked || this.completed) {
      this.captureInput.clear();
      return;
    }
    const dt = Math.min(delta / 1000, 0.05);
    this.clock += dt;
    this.elapsed += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    store.data.playSeconds += dt;
    const helped = hasAssistance(this.id);
    this.overlay.clear();
    if (this.kind === 'platform') this.updatePlatform(dt, helped);
    else if (this.kind === 'dive') this.updateDive(dt, helped);
    else if (this.kind === 'puzzle') {
      if (controls.take('interact')) emit('open', 'trial-puzzle');
    } else this.updateGround(dt, helped);
    this.fish = this.fish.filter((fish) => {
      if (Math.hypot(this.x - fish.x, this.y - fish.y) > 65) return true;
      store.collectFish(fish.id);
      fish.sprite.destroy();
      audio.play('item');
      return false;
    });
    this.hero.setPosition(this.x, this.y - this.jumpHeight);
    this.hero.setAlpha(this.invulnerable > 0 && Math.floor(this.clock * 12) % 2 === 0 ? 0.4 : 1);
    this.shadow.setPosition(this.x, this.y + 3);
    if (this.clock - this.lastHud > 0.1) {
      this.lastHud = this.clock;
      this.publishHud();
      this.publishMap();
    }
  }
  updatePlatform(dt: number, helped: boolean) {
    const level = this.level!,
      runner = this.runner!;
    if ([8, 24].includes(this.id) && controls.take('attack')) {
      this.captureInput.press(this.clock);
      audio.play('attack');
    }
    if (this.tryPlatformCapture(helped)) return;
    const falls = runner.falls;
    const recovering = this.id === 24 && runner.invulnerable > 0.9;
    const jump = controls.take('jump') && !recovering;
    if (jump) audio.play('jump');
    if (
      controls.take('special') &&
      !this.wallRescueUsed &&
      store.data.skills.wallClimb &&
      runner.jumps >= 2 &&
      level.platforms.some((p, i) => {
        const at = platformRuntime(p, i, runner, helped);
        return (
          !at.falling &&
          Math.abs(runner.x - at.x) < p.width / 2 + 35 &&
          Math.abs(runner.y - at.y) < 140
        );
      })
    ) {
      runner.jumps = 1;
      this.wallRescueUsed = true;
      emit('toast', 'Muurklim: nog één sprong!');
    }
    advanceRunner(
      runner,
      level,
      { x: recovering ? 0 : controls.vector.x, sprint: controls.sprint, jump },
      dt,
      helped,
    );
    if (runner.grounded >= 0) {
      this.wallRescueUsed = false;
      this.highestLayer = Math.max(this.highestLayer, runner.grounded);
    }
    if (runner.checkpoint !== this.savedCheckpoint) {
      this.savedCheckpoint = runner.checkpoint;
      store.change((s) => {
        writePlatformAttempt(s.records, this.id, {
          checkpoint: runner.checkpoint,
          lives: s.health,
        });
      });
    }
    this.x = runner.x;
    this.y = runner.y;
    this.hero
      .setFrame(runner.grounded < 0 ? 4 : Math.abs(runner.vx) > 20 ? 1 : 0)
      .setFlipX(runner.vx < -5);
    this.shadow.setVisible(runner.grounded >= 0);
    const sectionDeadline = level.timeLimit * (helped ? 1.5 : 1);
    if (runner.falls > falls) {
      if (this.elapsed > sectionDeadline) this.elapsed = 0;
      this.losePlatformLife('Een val of botsing');
      return;
    }
    if (this.elapsed > sectionDeadline) {
      this.elapsed = 0;
      resetRunner(runner, level);
      this.losePlatformLife('De klok liep af');
      return;
    }
    const g = this.worldArt;
    g.clear();
    for (let i = 0; i < level.platforms.length; i++) {
      const p = level.platforms[i],
        at = platformRuntime(p, i, runner, helped);
      const duration = (p.crumbleAfter || 1) * (helped ? 1.5 : 1);
      const wobble =
        p.crumbleAfter && at.remaining !== null && !at.falling && !store.data.settings.reducedMotion
          ? Math.sin(runner.elapsed * 40) * (1 - at.remaining / duration) * 5
          : 0;
      const label = this.platformLabels[i];
      if (label)
        label
          .setPosition(at.x, at.y - 24)
          .setVisible(!at.falling)
          .setText(
            p.crumbleAfter
              ? `${(at.remaining ?? duration).toFixed(1).replace('.', ',')} s`
              : `Laag ${i + 1}`,
          );
      if (this.platformArt[i]) {
        this.platformArt[i]
          .setPosition(at.x, at.y + 16)
          .setAngle(wobble)
          .setAlpha(at.falling ? 0.6 : 1)
          .setVisible(at.y < level.height + 300)
          .setTint(
            p.crumbleAfter
              ? at.remaining !== null && at.remaining < 0.35
                ? 0xffa07a
                : 0xe9c999
              : 0xffffff,
          );
        // A thin deck edge makes the exact landing surface readable.
        g.lineStyle(4, this.id === 8 ? 0xa9bb79 : 0xe1bd83, 1);
        if (!at.falling) g.lineBetween(at.x - p.width / 2, at.y, at.x + p.width / 2, at.y);
      } else {
        g.fillStyle(0x67503b, 1);
        g.fillRoundedRect(at.x - p.width / 2, at.y, p.width, 27, 8);
        g.fillStyle(0x91a36a, 1);
        g.fillRoundedRect(at.x - p.width / 2, at.y, p.width, 9, 4);
        g.lineStyle(1, 0xe9c89b, 0.4);
        for (let xx = at.x - p.width / 2 + 18; xx < at.x + p.width / 2; xx += 24)
          g.lineBetween(xx, at.y + 10, xx, at.y + 24);
      }
      if (p.crumbleAfter) {
        g.lineStyle(2, 0x68432e, 0.9);
        g.beginPath();
        g.moveTo(at.x - 9, at.y + 4);
        g.lineTo(at.x + 3, at.y + 12);
        g.lineTo(at.x - 4, at.y + 20);
        g.lineTo(at.x + 8, at.y + 27);
        g.strokePath();
      }
      if (p.checkpoint && runner.checkpoint === i) {
        g.lineStyle(3, 0xf7de91, 0.8);
        g.strokeRoundedRect(at.x - p.width / 2, at.y - 3, p.width, 34, 8);
      }
    }
    for (const h of level.hazards) {
      const at = platformPosition(h, runner.elapsed * (helped ? 0.7 : 1));
      g.lineStyle(3, 0xcfa777, 0.7);
      g.lineBetween(h.x, h.y - 135, at.x, at.y);
      g.fillStyle(0x9a5142, 1);
      g.fillCircle(at.x, at.y, h.radius);
      g.lineStyle(4, 0xf0c294, 1);
      g.strokeCircle(at.x, at.y, h.radius - 6);
    }
    (level.walkers || []).forEach((walker, i) => {
      const at = platformWalkerPosition(walker, level, runner.elapsed, helped),
        art = this.walkerArt[i];
      art.setFlipX(at.x < art.x).setPosition(at.x, at.y + 24);
    });
    (level.bats || []).forEach((bat, i) => {
      const at = platformPosition(bat, runner.elapsed * (helped ? 0.7 : 1)),
        art = this.batArt[i];
      art
        .setFlipX(at.x > art.x)
        .setPosition(at.x, at.y)
        .setFrame(store.data.settings.reducedMotion ? 0 : Math.floor(runner.elapsed * 7) % 2);
    });
    if ([8, 24].includes(this.id)) {
      const chaseSpeed = platformChaseSpeed(this.id, helped);
      if (
        this.id === 24 &&
        !recovering &&
        runner.falls === falls &&
        Math.abs(controls.vector.x) > 0.05
      )
        this.chaseStarted = true;
      if (this.chaseStarted) this.ghost += chaseSpeed * dt;
      g.fillStyle(0xa05348, 0.2);
      g.fillRect(this.ghost - 600, 0, 600, level.height);
      g.lineStyle(5, 0xcf6956, 0.8);
      g.lineBetween(this.ghost, 0, this.ghost, level.height);
      if (platformChaseCaught(this.id, runner.x, this.ghost)) {
        resetRunner(runner, level);
        this.losePlatformLife('De achtervolging haalde je in');
        return;
      }
      const mouse = this.targets[0];
      mouse.x = level.goal.x + Math.sin(this.clock * (helped ? 2.5 : 4.2)) * (helped ? 55 : 100);
      mouse.sprite.setPosition(mouse.x, mouse.y).setFlipX(Math.cos(this.clock * 4.2) < 0);
      if (runner.reached) {
        this.ghost = Math.min(this.ghost, level.goal.x - 500);
        emit('prompt', 'F · Vang de muis');
      }
      this.tryPlatformCapture(helped);
    } else if (runner.reached) this.finish();
  }
  tryPlatformCapture(helped: boolean) {
    const mouse = this.targets[0];
    if (![8, 24].includes(this.id) || !mouse || !this.captureInput.pending(this.clock))
      return false;
    if (Math.hypot(this.x - mouse.x, this.y - mouse.y) >= (helped ? 110 : 77)) return false;
    this.captureInput.clear();
    this.finish();
    return true;
  }
  updateGround(dt: number, helped: boolean) {
    const vector = controls.vector;
    const sneak = controls.sneak || Math.hypot(vector.x, vector.y) < 0.5;
    const speed = sneak ? 88 : controls.sprint ? 310 : 205;
    this.x = Phaser.Math.Clamp(this.x + vector.x * speed * dt, 190, 1330);
    this.y = Phaser.Math.Clamp(this.y + vector.y * speed * dt, 300, 780);
    this.hero.setFrame(Math.hypot(vector.x, vector.y) > 0.1 ? 1 : 0).setFlipX(vector.x < 0);
    if (controls.take('jump') && this.clock - this.lastJump > 0.86) {
      this.lastJump = this.clock;
      this.jumpUntil = this.clock + 0.65;
      audio.play('jump');
    }
    if (this.kind === 'stealth')
      this.updateStealth(dt, helped, speed, Math.hypot(vector.x, vector.y));
    else if (this.kind === 'dark') this.updateDark(helped);
    const requestedAttack =
      controls.take('attack') || (this.kind === 'dark' && controls.take('interact'));
    if (requestedAttack) {
      this.captureInput.press(this.clock);
      this.lastAttack = this.clock;
      audio.play('attack');
      this.overlay.lineStyle(5, 0xf4df8a, 0.8);
      this.overlay.strokeCircle(this.x, this.y, helped ? 110 : 82);
    }
    this.updateEnemies(dt, helped);
    if ((this.kind === 'intercept' || this.kind === 'dark') && this.caught >= 4) this.finish();
    if (this.kind === 'traps' && this.caught >= 3) this.finish();
    if (this.kind === 'arena' && this.id !== 22 && !this.enemies.some((e) => e.alive)) {
      if (this.wave >= 3) this.finish();
      else {
        store.change((s) => {
          s.health = Math.min(3, s.health + 1);
        });
        this.spawnWave(this.wave + 2);
        emit('toast', `Golf ${this.wave} — let op de rode banen!`);
      }
    }
  }
  updateStealth(dt: number, helped: boolean, speed: number, movement: number) {
    const listening = this.clock % 7 > 4.4;
    const nearby = Math.hypot(this.x - 780, this.y - 500) < 470;
    const gain =
      movement > 0.12 && nearby
        ? (speed > 250 ? 68 : speed < 100 ? 8 : 32) * (listening ? 2.2 : 1)
        : -32;
    this.noise = Phaser.Math.Clamp(
      this.noise + gain * dt * (helped && gain > 0 ? 0.55 : 1),
      0,
      100,
    );
    this.warningText = listening
      ? 'De hond luistert… blijf even stil.'
      : 'De hond droomt. Beweeg rustig.';
    if (listening) {
      this.overlay.lineStyle(5, 0xd4a15b, 0.65);
      this.overlay.strokeCircle(780, 500, 270 + Math.sin(this.clock * 8) * 12);
    }
    if (this.noise >= 100) {
      this.noise = 15;
      this.damage();
      emit('toast', 'Waf! Te veel lawaai. Probeer kortere stukjes.');
    }
    if (this.x > 790) this.checkpoint = { x: 820, y: 720 };
    if (Math.hypot(this.x - 1310, this.y - 330) < 72) this.finish();
  }
  updateDark(helped: boolean) {
    if (controls.take('special') && this.clock >= this.nightReady) {
      this.nightUntil = this.clock + (helped ? 5 : 3);
      this.nightReady = this.nightUntil + (helped ? 0.7 : 1.5);
    }
    const lit = this.clock < this.nightUntil;
    this.overlay.fillStyle(0x0b1720, lit ? 0.12 : 0.84);
    this.overlay.fillRect(0, 0, 1536, 1024);
    this.overlay.lineStyle(4, 0xc5deaa, 0.7);
    this.overlay.strokeCircle(this.x, this.y, lit ? 250 : 95);
    for (const enemy of this.enemies) {
      enemy.sprite.setVisible(
        enemy.alive && (lit || Math.hypot(this.x - enemy.x, this.y - enemy.y) < 110),
      );
    }
    const nearby = this.enemies.some(
      (enemy) =>
        enemy.alive && Math.hypot(this.x - enemy.x, this.y - enemy.y) < (helped ? 110 : 82),
    );
    emit('prompt', nearby ? 'Vang de muis' : '');
  }
  updateEnemies(dt: number, helped: boolean) {
    const distance = (enemy: Enemy) => Math.hypot(this.x - enemy.x, this.y - enemy.y);
    const live = this.enemies.filter((enemy) => enemy.alive);
    const attack = this.captureInput.pending(this.clock);
    for (const enemy of live) {
      // Honour a valid press before the rest timer expires or the mouse moves away.
      if (this.tryEnemyCapture(enemy, helped, attack)) {
        if (this.completed) return;
        continue;
      }
      enemy.time -= dt;
      const boss = this.id === 22 && enemy === this.enemies[0];
      const phaseSpeed = boss ? 1 + Math.floor(this.bossHits / 2) * 0.22 : enemy.captain ? 1.15 : 1;
      if (enemy.phase === 'rest' && enemy.time <= 0) {
        this.warnEnemy(enemy, helped);
      } else if (enemy.phase === 'warning') {
        this.overlay.lineStyle(20, 0xb7453d, 0.22);
        this.overlay.lineBetween(enemy.fromX, enemy.fromY, enemy.aimX, enemy.aimY);
        this.overlay.lineStyle(3, 0xf4a17c, 0.9);
        this.overlay.lineBetween(enemy.fromX, enemy.fromY, enemy.aimX, enemy.aimY);
        if (enemy.time <= 0) {
          enemy.phase = 'dash';
          enemy.time = (helped ? 0.56 : 0.29) / phaseSpeed;
        }
      } else if (enemy.phase === 'dash') {
        const duration = (helped ? 0.56 : 0.29) / phaseSpeed;
        const fraction = Math.min(1, 1 - enemy.time / duration);
        const oldX = enemy.x,
          oldY = enemy.y;
        enemy.x = Phaser.Math.Linear(enemy.fromX, enemy.aimX, fraction);
        enemy.y = Phaser.Math.Linear(enemy.fromY, enemy.aimY, fraction);
        const dx = enemy.x - oldX,
          dy = enemy.y - oldY;
        const t = Phaser.Math.Clamp(
          ((this.x - oldX) * dx + (this.y - oldY) * dy) / (dx * dx + dy * dy || 1),
          0,
          1,
        );
        const nearest = { x: oldX + dx * t, y: oldY + dy * t };
        if (this.jumpHeight < 25 && Math.hypot(nearest.x - this.x, nearest.y - this.y) < 45)
          this.damage();
        if (controls.blocked) return;
        if (
          this.kind === 'traps' &&
          this.traps.some((trap) => Math.hypot(enemy.x - trap.x, enemy.y - trap.y) < 56)
        )
          this.capture(enemy);
        const bossTrap = boss
          ? this.traps.findIndex(
              (trap, index) =>
                !this.usedBossTraps.has(index) &&
                Math.hypot(enemy.fromX - trap.x, enemy.fromY - trap.y) > 70 &&
                Math.hypot(enemy.x - trap.x, enemy.y - trap.y) < 56,
            )
          : -1;
        if (bossTrap >= 0) {
          this.usedBossTraps.add(bossTrap);
          enemy.phase = 'rest';
          enemy.capturable = true;
          enemy.time = helped ? 2.3 : 1.6;
        }
        if (enemy.time <= 0) {
          if (boss && this.bossHits >= 2 && !enemy.following) this.warnEnemy(enemy, helped, true);
          else {
            enemy.phase = 'rest';
            enemy.capturable = true;
            enemy.following = false;
            enemy.time = (helped ? 1.65 : 0.78) / phaseSpeed;
          }
        }
      }
      enemy.sprite
        .setPosition(enemy.x, enemy.y)
        .setFrame(enemy.phase === 'dash' ? 7 : enemy.captain ? 9 : 6)
        .setTint(enemy.phase === 'rest' ? 0xffffff : 0xffd5c2);
      // A buffered press just before a sprint ends is checked again after the transition.
      this.tryEnemyCapture(enemy, helped, attack);
      if (this.completed) return;
      if (enemy.alive && enemy.phase === 'rest' && enemy.capturable) {
        this.overlay.lineStyle(3, 0xf3da85, 0.9);
        this.overlay.strokeCircle(enemy.x, enemy.y, helped ? 110 : 82);
      }
    }
    if (['intercept', 'dark', 'traps', 'arena'].includes(this.kind)) {
      const available = live.some(
        (enemy) =>
          enemy.alive &&
          (this.kind === 'dark' || (enemy.phase === 'rest' && enemy.capturable)) &&
          distance(enemy) < (helped ? 110 : 82),
      );
      emit('prompt', available ? 'F · Vang de muis' : '');
    }
    if (this.id === 22) {
      for (const [index, trap] of this.traps.entries()) {
        this.overlay.lineStyle(
          5,
          this.usedBossTraps.has(index) ? 0x7e8174 : 0xd6ac60,
          this.usedBossTraps.has(index) ? 0.35 : 0.7,
        );
        this.overlay.strokeCircle(trap.x, trap.y, 42);
      }
    }
  }
  tryEnemyCapture(enemy: Enemy, helped: boolean, attack: boolean) {
    if (!enemy.alive || !attack) return false;
    if (Math.hypot(this.x - enemy.x, this.y - enemy.y) >= (helped ? 110 : 82)) return false;
    if (
      this.kind !== 'dark' &&
      (enemy.phase !== 'rest' || (!enemy.capturable && this.kind !== 'traps'))
    )
      return false;
    this.captureInput.clear();
    if (this.kind === 'traps') enemy.time = Math.max(enemy.time, 1.2);
    else if (this.id === 22 && enemy === this.enemies[0]) {
      this.bossHits++;
      audio.play('item');
      this.warnEnemy(enemy, helped);
      if (this.bossHits >= 6) this.finish();
      else if (this.bossHits % 2 === 0) {
        this.spawnWave(1);
        emit('toast', 'Knaagtand versnelt en roept een wachter!');
      }
    } else this.capture(enemy);
    return true;
  }
  warnEnemy(enemy: Enemy, helped: boolean, following = false) {
    const boss = this.id === 22 && enemy === this.enemies[0];
    const phaseSpeed = boss ? 1 + Math.floor(this.bossHits / 2) * 0.22 : enemy.captain ? 1.15 : 1;
    enemy.phase = 'warning';
    enemy.capturable = false;
    enemy.following = following;
    enemy.time = (following ? (helped ? 0.85 : 0.58) : helped ? 1.05 : 0.75) / phaseSpeed;
    enemy.fromX = enemy.x;
    enemy.fromY = enemy.y;
    const dx = this.x - enemy.x,
      dy = this.y - enemy.y,
      distance = Math.hypot(dx, dy) || 1;
    enemy.aimX = Phaser.Math.Clamp(this.x + (dx / distance) * 150, 80, 1450);
    enemy.aimY = Phaser.Math.Clamp(this.y + (dy / distance) * 150, 180, 925);
  }
  capture(enemy: Enemy) {
    enemy.alive = false;
    enemy.sprite.setVisible(false);
    this.caught++;
    audio.play('item');
  }
  updateDive(dt: number, helped: boolean) {
    if (controls.take('jump') && this.clock - this.lastJump > 1.1) {
      this.lastJump = this.clock;
      this.diverBrake = this.clock + 0.5;
    }
    this.x = Phaser.Math.Clamp(this.x + controls.vector.x * (helped ? 340 : 305) * dt, 260, 1270);
    this.y += (this.clock < this.diverBrake ? 100 : helped ? 210 : 260) * dt;
    this.hero.setFrame(4).setAngle(8);
    const g = this.worldArt;
    g.clear();
    for (let i = 0; i < 10; i++) {
      const y = 580 + i * 340,
        safeX = i % 2 === 0 ? 1000 : 560;
      const gap = helped ? 450 : 340;
      g.fillStyle(0x665040, 1);
      g.fillRoundedRect(190, y, safeX - gap / 2 - 190, 25, 7);
      g.fillRoundedRect(safeX + gap / 2, y, 1370 - safeX - gap / 2, 25, 7);
      g.lineStyle(4, 0xd6ad72, 0.9);
      g.lineBetween(190, y, safeX - gap / 2, y);
      g.lineBetween(safeX + gap / 2, y, 1370, y);
      if (
        Math.abs(this.y - y) < 35 &&
        Math.abs(this.x - safeX) > gap / 2 - 20 &&
        this.invulnerable === 0
      ) {
        this.restartDive(
          'Balk geraakt. De hele duik begint opnieuw; alle alfabetstukjes zijn teruggezet.',
        );
        return;
      }
    }
    this.targets.forEach((target) => {
      if (!target.found && Math.hypot(this.x - target.x, this.y - target.y) < 100) {
        target.found = true;
        target.sprite.setVisible(false);
        this.diveTokens++;
        audio.play('item');
      }
    });
    if (this.y > 4080) {
      if (this.diveTokens >= 5) this.finish();
      else
        this.restartDive(
          'Je hebt vijf alfabetstukjes nodig. Begin opnieuw en richt je val op de gouden tekens.',
        );
    }
  }
  restartDive(message: string) {
    this.diveFailures++;
    this.x = 768;
    this.y = 100;
    this.diveTokens = 0;
    this.diverBrake = 0;
    this.lastJump = -10;
    this.invulnerable = 0;
    this.targets.forEach((target) => {
      target.found = false;
      target.sprite.setVisible(true);
    });
    this.hero.setPosition(this.x, this.y);
    this.cameras.main.centerOn(this.x, this.y);
    audio.play('hurt');
    emit('toast', message);
  }
  losePlatformLife(reason: string) {
    this.captureInput.clear();
    if (this.completed || !this.runner || !this.level) return;
    const runner = this.runner,
      level = this.level;
    const { attempt, restart } = losePlatformAttempt({
      checkpoint: runner.checkpoint,
      lives: store.data.health,
    });
    const falls = runner.falls;
    runner.checkpoint = attempt.checkpoint;
    if (restart) {
      runner.elapsed = 0;
      this.elapsed = 0;
    }
    this.highestLayer = attempt.checkpoint;
    resetRunner(runner, level);
    runner.falls = falls;
    this.savedCheckpoint = attempt.checkpoint;
    this.wallRescueUsed = false;
    this.invulnerable = 1.25;
    this.x = runner.x;
    this.y = runner.y;
    this.hero.setPosition(this.x, this.y);
    this.shadow.setPosition(this.x, this.y + 3);
    this.ghost = runner.x - platformChaseGap(this.id, true);
    this.chaseStarted = this.id !== 24;
    store.change((state) => {
      state.health = attempt.lives;
      writePlatformAttempt(state.records, this.id, attempt);
    });
    audio.play('hurt');
    if (!store.data.settings.reducedMotion) this.cameras.main.shake(100, 0.005);
    this.publishHud();
    if (restart)
      emit('dialog', {
        title: 'Drie levens verloren',
        text: `${reason}. Je begint dit level helemaal opnieuw: het checkpoint is gewist. Je krijgt drie nieuwe levens. Je visjes, voltooide proeven en gekochte hulp blijven bewaard.`,
        frame: 0,
        button: 'Opnieuw proberen',
      });
    else
      emit(
        'toast',
        `${reason}. Nog ${attempt.lives} ${attempt.lives === 1 ? 'leven' : 'levens'}. ${attempt.checkpoint ? 'Terug bij het enige checkpoint.' : 'Terug naar de start.'}`,
      );
  }
  damage(reset = true) {
    if (this.kind === 'platform' && this.runner && this.level) {
      if (this.completed) return;
      resetRunner(this.runner, this.level);
      this.losePlatformLife('Een botsing');
      return;
    }
    if (this.invulnerable > 0 || this.completed) return;
    if (this.kind === 'dive') {
      this.restartDive('De hele duik begint opnieuw; alle alfabetstukjes zijn teruggezet.');
      return;
    }
    this.invulnerable = 1.25;
    audio.play('hurt');
    if (!store.data.settings.reducedMotion) this.cameras.main.shake(100, 0.005);
    const remaining = store.data.health - 1;
    store.change((s) => {
      s.health = remaining > 0 ? remaining : 3;
    });
    if (reset) {
      this.x = this.checkpoint.x;
      this.y = this.checkpoint.y;
    }
    if (remaining <= 0) {
      this.noise = 0;
      if (this.id === 22) {
        this.bossHits = 0;
        this.usedBossTraps.clear();
      }
      emit('dialog', {
        title: 'Even de snorharen rechtzetten',
        text: 'Drie hartjes op. Je laatste checkpoint blijft bewaard en je krijgt drie nieuwe hartjes. Bekijk zo nodig de hulp in je inventaris; die kost visjes en blijft voor deze proef actief.',
        frame: 0,
        button: 'Opnieuw proberen',
        after: () => {
          if (this.kind !== 'arena' && this.kind !== 'intercept') return;
          const wave = this.id === 22 || this.kind === 'intercept' ? 1 : this.wave;
          this.enemies.forEach((enemy) => enemy.sprite.destroy());
          this.enemies = [];
          this.wave = wave - 1;
          this.caught = 0;
          this.spawnWave(this.id === 22 ? 1 : this.kind === 'intercept' ? 4 : wave + 1);
        },
      });
    }
  }
  publishHud() {
    const helped = hasAssistance(this.id),
      name = CHALLENGES[this.id - 1].name;
    let detail = '';
    if (this.kind === 'puzzle')
      detail = 'Druk op E of gebruik de startknop om de puzzel te openen.';
    else if (this.kind === 'platform' && this.runner && this.level) {
      const index = this.runner.checkpoint;
      detail = `${this.id === 19 ? `Proef ${Math.min(9, Math.floor(this.highestLayer / 3) + 1)} van 9 · ` : ''}Checkpoint ${index > 0 ? '1/1' : '0/1'} · ${store.data.health}/3 levens · ${Math.max(0, Math.ceil(this.level.timeLimit * (helped ? 1.5 : 1) - this.elapsed))} sec · ${this.runner.falls} ${this.runner.falls === 1 ? 'misstap' : 'misstappen'}${[18, 23].includes(this.id) ? ` · laag ${this.highestLayer + 1}/${this.level.platforms.length}` : this.id === 24 ? ' · Sprint nodig!' : ''}`;
    } else if (this.kind === 'stealth')
      detail = `Geluid: ${Math.round(this.noise)}% · ${this.warningText}`;
    else if (this.kind === 'intercept')
      detail = `Visdieven gevangen: ${this.caught} / 4 · F tijdens hun rust`;
    else if (this.kind === 'traps')
      detail = `Muizen in de val: ${this.caught} / 3 · lok, wacht, spring opzij`;
    else if (this.kind === 'dark')
      detail = `Muizen ${this.caught} / 4 · F vangen<br>Q: ${this.clock < this.nightUntil ? 'nachtzicht actief' : this.clock < this.nightReady ? 'opladen…' : 'nachtzicht klaar'}`;
    else if (this.kind === 'dive')
      detail = `Foutloos · poging ${this.diveFailures + 1} · stukjes ${this.diveTokens} / 5 · spatie remt · ${Math.min(100, Math.max(0, Math.floor((this.y - 100) / 39.8)))}%`;
    else if (this.id === 22)
      detail = `Knaagtand: ${this.bossHits} / 6 · fase ${Math.min(3, Math.floor(this.bossHits / 2) + 1)}`;
    else if (this.kind === 'arena')
      detail = `Golf ${this.wave} / 3 · nog ${this.enemies.filter((e) => e.alive).length} muizen`;
    emit(
      'challenge-hud',
      `<strong>${name}</strong><p class="${this.kind === 'platform' ? 'platform-status' : ''}">${detail}</p><small>${helped ? 'Gekochte hulp actief' : 'Hulp en hints: open je inventaris met I'}</small>`,
    );
  }
  publishMap() {
    const scaleX = this.level ? 1536 / this.level.width : 1;
    const scaleY = this.level ? 1024 / this.level.height : this.kind === 'dive' ? 1024 / 4200 : 1;
    emit('map', {
      x: this.x * scaleX,
      y: this.y * scaleY,
      explored: Array.from({ length: 32 }, (_, i) =>
        Array.from({ length: 22 }, (_, j) => `${i},${j}`),
      ).flat(),
      chapter: challengeChapter(this.id),
      path: this.level?.platforms.map((p) => ({
        x: p.x * scaleX,
        y: p.y * scaleY,
        width: p.width * scaleX,
      })),
      goal: this.level
        ? { x: this.level.goal.x * scaleX, y: this.level.goal.y * scaleY }
        : undefined,
      markers: this.fish.map((fish) => ({
        x: fish.x * scaleX,
        y: fish.y * scaleY,
        color: '#e5c46f',
      })),
    });
  }
  finish() {
    if (this.completed) return;
    this.captureInput.clear();
    this.completed = true;
    controls.clear();
    const key = `challenge-${this.id}`;
    store.change((s) => {
      s.records[key] = Math.min(s.records[key] || Infinity, this.elapsed);
      if (this.kind === 'platform') {
        clearPlatformAttempt(s.records, this.id);
        s.health = 3;
      }
    });
    store.complete(this.id);
    audio.play('win');
    emit('prompt', '');
    const reward = CHALLENGES[this.id - 1].reward;
    emit('dialog', {
      title: `${CHALLENGES[this.id - 1].name} — gelukt!`,
      text: `${this.id === 18 ? 'Bij het luik trekt Sander de deur dicht. Sjors zit veilig opgesloten en geeft het vierde medaillon af.' : 'Sander poetst zijn snorharen.'} ${reward}. Je beloning en voortgang zijn opgeslagen. Visjes kun je sparen voor je eindscore of uitgeven aan hulp en hints.`,
      frame: [8, 13, 18, 22, 24].includes(this.id) ? 15 : 0,
      button: this.id === 24 ? 'Leg de medaillons neer' : 'Verder op muizenjacht',
      after: () => {
        if (this.id === 24) emit('open', 'finale');
        else emit('travel', { id: this.id + 1 });
      },
    });
  }
}
