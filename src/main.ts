import Phaser from 'phaser';
import './style.css';
import { GameUI } from './ui';
import { AdventureScene } from './AdventureScene';

new GameUI();
export const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  width: 1536,
  height: 1024,
  backgroundColor: '#b98660',
  render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [AdventureScene],
  input: { activePointers: 4, keyboard: false },
  banner: false,
});
