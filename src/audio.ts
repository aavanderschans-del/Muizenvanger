import { store } from './state';
class AudioSystem {
  ctx?: AudioContext;
  master?: GainNode;
  timer?: number;
  index = 0;
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.sync();
  }
  sync() {
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(
      store.data.settings.muted ? 0 : store.data.settings.volume * 0.18,
      this.ctx.currentTime,
      0.1,
    );
    if (!this.timer)
      this.timer = window.setInterval(() => {
        if (store.data.settings.muted || document.hidden) return;
        const melody = [64, 67, 71, 74, 71, 67, 62, 67, 69, 72, 76, 72, 69, 67, 62, 59];
        this.tone(melody[this.index++ % melody.length], 0.6, 'sine', 0.35);
      }, 420);
  }
  tone(note: number, duration = 0.14, type: OscillatorType = 'sine', volume = 1, delay = 0) {
    if (!this.ctx || !this.master || store.data.settings.muted) return;
    const now = this.ctx.currentTime + delay,
      osc = this.ctx.createOscillator(),
      gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
  play(kind: 'item' | 'jump' | 'hurt' | 'win' | 'click' | 'attack') {
    if (kind === 'win')
      [60, 64, 67, 72].forEach((n, i) => this.tone(n, 0.4, 'triangle', 0.7, i * 0.12));
    else if (kind === 'item') {
      this.tone(79);
      this.tone(86, 0.25, 'sine', 0.8, 0.1);
    } else if (kind === 'jump') this.tone(76, 0.12, 'sine', 0.4);
    else if (kind === 'hurt') this.tone(43, 0.22, 'triangle', 0.5);
    else if (kind === 'attack') this.tone(62, 0.08, 'triangle', 0.4);
    else this.tone(72, 0.07, 'sine', 0.3);
  }
}
export const audio = new AudioSystem();
