import type { Pose } from "./network.ts";

// Free-drive STOP assessment is local to each approach. A halt on an
// upstream link (for a parked car or a queue) does not count at the bar.
// Called with the body centre, not the centre of mass, at 10 Hz.
type Clearance = (p: Pose, length: number, width: number) => number;
export class MarkedStop {
  constructor(
    private approaches: number[],
    private clearance: Clearance,
  ) {}
  private before = false;
  private held = false;
  private crossed = false;
  check(edge: number, p: Pose, length: number, width: number, kph: number) {
    if (!this.approaches.includes(edge)) {
      this.before = this.held = this.crossed = false;
      return false;
    }
    const gap = this.clearance(p, length, width);
    if (gap > 2.15) this.held = this.crossed = false;
    if (gap >= 0) {
      this.before = true;
      if (gap <= 1.66 && kph < 0.5) this.held = true;
      return false;
    }
    const missed = this.before && !this.held && !this.crossed && kph > 3;
    this.before = false;
    this.crossed = true;
    return missed;
  }
}
