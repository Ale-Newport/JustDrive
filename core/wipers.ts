import type { GlassCover } from "./rainfall.ts";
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
  doorLeft = 1;
  doorRight = 1;
  mirrorLeft = 1;
  mirrorRight = 1;
  leftSoak = 1;
  rightSoak = 1;
  leftSheltered = 0;
  rightSheltered = 0;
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
    covered: boolean | number | GlassCover,
    speed: number,
    across: number,
    plume = 0,
    left = plume,
    right = plume,
    doors?: readonly [number, number],
    mirrors?: readonly [number, number],
  ) {
    if (time < this.last) Object.assign(this, new Wipers());
    const dt = this.last < 0 ? 0 : time - this.last;
    const portion = (i: number) =>
      Math.min(
        1,
        Math.max(0, typeof covered === "object" ? covered[i] : Number(covered)),
      );
    const l = portion(0),
      roof = portion(1),
      r = portion(2);
    const film = (level: number, cover: number) => {
      if (this.last < 0) return 1 - cover;
      const feed = 1.52 * (1 - cover);
      const decay = feed + cover * (0.053 + 0.008 * Math.abs(speed));
      return level + (feed / decay - level) * -Math.expm1(-dt * decay);
    };
    this.leftSoak = film(this.leftSoak, l);
    this.soak = film(this.soak, roof);
    this.rightSoak = film(this.rightSoak, r);
    this.doorLeft = film(this.doorLeft, doors?.[0] ?? l);
    this.doorRight = film(this.doorRight, doors?.[1] ?? r);
    this.mirrorLeft = film(this.mirrorLeft, mirrors?.[0] ?? l);
    this.mirrorRight = film(this.mirrorRight, mirrors?.[1] ?? r);
    this.last = time;
    const impact = Math.min(1, Math.max(0, speed / 7));
    const deposit = (film: number, density: number, cover: number) => {
      const target = (1 - cover) * impact * Math.min(1, Math.max(0, density));
      return (
        film + (target - film) * -Math.expm1(-dt * (target > film ? 8 : 1.55))
      );
    };
    this.mist = deposit(this.mist, plume, roof);
    this.leftMist = deposit(this.leftMist, left, l);
    this.rightMist = deposit(this.rightMist, right, r);
    const duration = (seconds: number, cover: number) =>
      cover > 0 ? seconds + dt * cover : 0;
    this.leftSheltered = duration(this.leftSheltered, l);
    this.sheltered = duration(this.sheltered, roof);
    this.rightSheltered = duration(this.rightSheltered, r);
    // Keep a single droplet clock so beads do not shear at either join.
    this.flow += dt * (1 + 0.012 * speed) * (1 - (0.88 * (l + roof + r)) / 3);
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
