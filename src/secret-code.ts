/** Keyboard-only maker shortcut; deliberately not an authentication boundary. */
export class SecretCode {
  private buffer = '';
  private lastKey = -Infinity;
  private readonly code: string;
  constructor(code = 'snellekat') {
    this.code = code;
  }
  reset() {
    this.buffer = '';
    this.lastKey = -Infinity;
  }
  feed(key: string, now: number) {
    if (key === 'Shift') return false;
    if (key.length !== 1 || now - this.lastKey > 3000) this.buffer = '';
    if (key.length !== 1) return false;
    this.lastKey = now;
    this.buffer += key.toLowerCase();
    while (this.buffer && !this.code.startsWith(this.buffer)) this.buffer = this.buffer.slice(1);
    if (this.buffer !== this.code) return false;
    this.reset();
    return true;
  }
}
