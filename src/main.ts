import Phaser from 'phaser';
import './style.css';
import { GameUI } from './ui';
import { AdventureScene } from './AdventureScene';
import { CampaignScene } from './CampaignScene';
import { events, store, emit } from './state';
import { canStart, CHAPTERS, CHALLENGES, challengeChapter } from './data';
import { controls } from './controls';
import { InterludeScene } from './InterludeScene';
import { INTERLUDES, pendingInterlude, isInterludeId, type InterludeId } from './interludes';

new GameUI();
export const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  width: 1536,
  height: 1024,
  backgroundColor: '#b98660',
  render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [AdventureScene, CampaignScene, InterludeScene],
  input: { activePointers: 4, keyboard: false },
  banner: false,
});

function travel(id: number) {
  if (!Number.isInteger(id) || !canStart(id, store.data.completed)) return;
  const extra = pendingInterlude(id, store.data.completed, store.data.interludes.completed);
  if (extra) {
    startInterlude(extra.id);
    return;
  }
  emit('interlude-active', null);
  controls.clear();
  emit('challenge-hud', null);
  emit('prompt', '');
  store.change((s) => {
    s.chapter = challengeChapter(id);
    s.health = 3;
  });
  for (const key of ['adventure', 'campaign', 'interlude'])
    if (game.scene.isActive(key)) game.scene.stop(key);
  if (id <= 4) {
    game.scene.start('adventure');
    // The village remains explorable. Its trials are entered at their world markers.
    emit('toast', 'Terug in het Dakendorp. Bezoek de proef bij de markering op de kaart.');
  } else game.scene.start('campaign', { id });
}
function startInterlude(id: InterludeId) {
  const meta = INTERLUDES.find((item) => item.id === id);
  if (!meta || !store.data.completed.includes(meta.before - 1)) return;
  controls.clear();
  emit('challenge-hud', null);
  emit('prompt', '');
  store.change((s) => {
    s.chapter = meta.chapter;
    s.health = 3;
  });
  for (const key of ['adventure', 'campaign', 'interlude'])
    if (game.scene.isActive(key)) game.scene.stop(key);
  game.scene.start('interlude', { id });
}
events.addEventListener('start-interlude', (e) => {
  const id = (e as CustomEvent).detail;
  if (isInterludeId(id)) startInterlude(id);
});
// The local maker selector can revisit any trial, including completed rooftop games.
events.addEventListener('maker-travel', (e) => {
  const id = (e as CustomEvent<number>).detail;
  if (!Number.isInteger(id) || id < 1 || id > 24) return;
  emit('interlude-active', null);
  controls.clear();
  emit('challenge-hud', null);
  emit('prompt', '');
  for (const key of ['adventure', 'campaign', 'interlude'])
    if (game.scene.isActive(key)) game.scene.stop(key);
  if (id > 4) game.scene.start('campaign', { id });
  else {
    const scene = game.scene.getScene('adventure') as AdventureScene;
    scene.events.once(Phaser.Scenes.Events.CREATE, () => {
      emit('campaign-active', id);
      if (id === 2) scene.startBalance();
      else if (id === 3) emit('open', 'chimneys');
      else if (id === 4) scene.startBoss();
    });
    game.scene.start('adventure');
  }
});
events.addEventListener('travel', (e) => travel((e as CustomEvent<{ id: number }>).detail.id));
store.addEventListener('reset', () => {
  emit('interlude-active', null);
  if (game.scene.isActive('interlude')) game.scene.stop('interlude');
  if (game.scene.isActive('campaign')) game.scene.stop('campaign');
  if (!game.scene.isActive('adventure')) game.scene.start('adventure');
});
let restored = false;
events.addEventListener('ready', () => {
  if (restored) return;
  restored = true;
  if (store.data.chapter > 0) {
    const chapter = CHAPTERS[store.data.chapter];
    const next = CHALLENGES.find(
      (c) => c.id >= chapter.start && c.id <= chapter.end && !store.data.completed.includes(c.id),
    );
    queueMicrotask(() => travel(next?.id || chapter.end));
  }
});
