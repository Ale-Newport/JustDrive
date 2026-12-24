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
  leftMist = 0;
  rightMist = 0;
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
    covered: boolean | number,
    speed: number,
    across: number,
    plume = 0,
    left = plume,
    right = plume,
  ) {
    if (time < this.last) Object.assign(this, new Wipers());
    const dt = this.last < 0 ? 0 : time - this.last;
    const roof = Math.min(1, Math.max(0, Number(covered)));
    if (this.last < 0) this.soak = 1 - roof;
    this.last = time;
    const feed = 1.52 * (1 - roof),
      decay = feed + roof * (0.053 + 0.008 * Math.abs(speed));
    this.soak += (feed / decay - this.soak) * -Math.expm1(-dt * decay);
    // Keep an independent film on either side while crossing the edge
    // of a plume. Only the rubber footprint clears the beads at draw time.
    const impact = (1 - roof) * Math.min(1, Math.max(0, speed / 7));
    const deposit = (film: number, density: number) => {
      const target = impact * Math.min(1, Math.max(0, density));
      return (
        film + (target - film) * -Math.expm1(-dt * (target > film ? 8 : 1.55))
      );
    };
    this.mist = deposit(this.mist, plume);
    this.leftMist = deposit(this.leftMist, left);
    this.rightMist = deposit(this.rightMist, right);
    this.sheltered = roof > 0 ? this.sheltered + dt * roof : 0;
    this.flow += dt * (1 + 0.012 * speed) * (1 - 0.88 * roof);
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
