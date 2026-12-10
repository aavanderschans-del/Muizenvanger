import { emit } from './state';
import { audio } from './audio';
import { SecretCode } from './secret-code';

export type Action = 'jump' | 'interact' | 'attack' | 'special';
class Controls {
  keys = new Set<string>();
  actions = new Set<Action>();
  blocked = false;
  joystick = { x: 0, y: 0 };
  touchSprint = false;
  private readonly secretCode = new SecretCode();
  constructor() {
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyD') {
        e.preventDefault();
        this.clear();
        emit('open', 'admin');
        return;
      }
      if ((e.target as HTMLElement)?.closest('input, textarea, select, [contenteditable="true"]')) {
        this.secretCode.reset();
        if (e.code === 'Escape') emit('close');
        return;
      }
      if (
        !(e.target as HTMLElement)?.closest('[contenteditable="true"]') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.isComposing &&
        this.secretCode.feed(e.key, performance.now())
      ) {
        e.preventDefault();
        this.clear();
        emit('open', 'level-picker');
        return;
      }
      const menus: Record<string, string> = {
        KeyI: 'inventory',
        KeyJ: 'journal',
        KeyM: 'map',
        Escape: 'settings',
      };
      if (menus[e.code]) {
        e.preventDefault();
        if (!e.repeat) {
          this.clear();
          emit('open', menus[e.code]);
        }
        return;
      }
      if (
        [
          'Space',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'ControlLeft',
          'ControlRight',
        ].includes(e.code)
      )
        e.preventDefault();
      if (this.blocked) return;
      this.keys.add(e.code);
      audio.unlock();
      const actions: Record<string, Action> = {
        Space: 'jump',
        KeyE: 'interact',
        KeyF: 'attack',
        KeyQ: 'special',
      };
      if (actions[e.code] && !e.repeat) this.actions.add(actions[e.code]);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.clear();
        emit('autopause');
      }
    });
  }
  get vector() {
    let x =
      this.joystick.x +
      Number(this.keys.has('KeyD') || this.keys.has('ArrowRight')) -
      Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft'));
    let y =
      this.joystick.y +
      Number(this.keys.has('KeyS') || this.keys.has('ArrowDown')) -
      Number(this.keys.has('KeyW') || this.keys.has('ArrowUp'));
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    return { x, y };
  }
  get sprint() {
    return this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }
  get sneak() {
    return this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
  }
  take(action: Action) {
    const has = this.actions.has(action);
    this.actions.delete(action);
    return has;
  }
  clear() {
    this.keys.clear();
    this.actions.clear();
    this.joystick = { x: 0, y: 0 };
    this.touchSprint = false;
  }
  trigger(action: Action) {
    if (!this.blocked) {
      audio.unlock();
      this.actions.add(action);
    }
  }
}
export const controls = new Controls();
