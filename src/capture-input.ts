/** Keep a deliberate press across a short frame/phase boundary; never auto-repeat catches. */
export class CaptureBuffer {
  static readonly seconds = 0.16;
  private until = -Infinity;
  press(now: number) {
    this.until = now + CaptureBuffer.seconds;
  }
  pending(now: number) {
    return now <= this.until;
  }
  clear() {
    this.until = -Infinity;
  }
}
