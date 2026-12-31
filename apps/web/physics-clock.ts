// Simulation runs on complete steps. Display timestamps can straddle
// the same step boundary on successive frames (8.3, 8.4, 8.3 ms). A
// plain floor then produces 0, 2, 0 steps despite steady presentation.
// Keep the extra step in the accumulator if it has only just become
// due. Never predict motion or change the duration of a physics step.
export class PhysicsClock {
  private remaining = 0;
  constructor(private readonly step: number) {}
  take(dt: number) {
    if (!(dt > 0)) return 0;
    this.remaining += dt;
    const h = this.step;
    // Resolve floating-point ties at exact step boundaries. Keep the
    // signed rounding residual so the tolerance never accumulates.
    let count = Math.floor((this.remaining + 1e-12) / h);
    if (
      count > 1 &&
      Math.abs(dt - (count - 1) * h) < 0.5 * h &&
      this.remaining - count * h < 0.0005
    )
      count--;
    this.remaining -= count * h;
    return count;
  }
}
