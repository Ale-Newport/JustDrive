// Motor time is independent of the scene clock. Each switch-off lets the
// linkage travel back to its mechanical stop before the motor is disconnected.
export const sweepRate = 5,
  sweepLimit = 1.713,
  sweepBase = 0.026;
export const cycle = (2 * Math.PI) / sweepRate;
export const pivots = [-0.31, 0.342],
  tip = 0.603,
  heel = 0.092;
export class Wipers {
  private last = -1;
  private running = false;
  private complete = false;
  phase = 0;
  idle = 0;
  previous = -1;
  flow = 0;
  soak = 1;
  mist = 0;
  sheltered = 0;
  side = 0;
  get angle() {
    return (
      sweepBase + 0.5 * sweepLimit * (1 - Math.cos(this.phase * sweepRate))
    );
  }
  update(
    time: number,
    enabled: boolean,
    covered: boolean,
    speed: number,
    across: number,
    plume = 0,
  ) {
    if (time < this.last) Object.assign(this, new Wipers());
    const dt = this.last < 0 ? 0 : time - this.last;
    if (this.last < 0 && covered) this.soak = 0;
    this.last = time;
    this.soak = covered
      ? this.soak * Math.exp(-dt * (0.053 + 0.008 * speed))
      : 1 - (1 - this.soak) * Math.exp(-dt * 1.52);
    // Impact of suspended spray and slower drainage between strokes.
    const impact = covered
      ? 0
      : Math.min(1, Math.max(0, plume) * Math.min(1, speed / 7));
    this.mist +=
      (impact - this.mist) * -Math.expm1(-dt * (impact > this.mist ? 8 : 1.55));
    this.sheltered = covered ? this.sheltered + dt : 0;
    this.flow += dt * (1 + 0.012 * speed) * (covered ? 0.12 : 1);
    this.side +=
      (Math.tanh(across / 12) - this.side) * (1 - Math.exp(-dt * 1.8));

    if (this.running || this.phase > 0) {
      this.phase += dt;
      if (this.phase >= cycle - 1e-10) {
        this.complete = true;
        this.previous = 0;
        if (this.running) this.phase = Math.max(0, this.phase % cycle);
        else {
          this.idle = Math.max(0, this.phase - cycle);
          this.phase = 0;
        }
      }
    } else this.idle += dt;
    if (enabled && this.phase === 0) {
      this.previous = this.complete ? this.idle : -1;
      this.idle = 0;
    }
    this.running = enabled;
  }
}
