// Sample the animation clock, independent of simulation speed. Coarse
// levels avoid reallocating the HDR and depth targets on every frame.
const scales = [1, 0.9, 0.8, 0.72] as const;
export class FrameBudget {
  private level = 0;
  private elapsed = 0;
  private samples = 0;
  private slow = 0;
  private recovery = 0;
  private sinceChange = 0;
  private last = -1;
  interrupt() {
    this.last = -1;
  }
  get scale() {
    return scales[this.level];
  }
  frame(now: number) {
    const dt = this.last < 0 ? 0 : now - this.last;
    this.last = now;
    if (dt <= 0 || dt >= 125) {
      this.samples = this.slow = this.elapsed = this.recovery = 0;
      return this.scale;
    }
    this.sinceChange += dt;
    // A single compiler or streaming stall is not a GPU load estimate.
    this.elapsed += Math.min(dt, 40);
    this.samples++;
    if (dt > 18.5) this.slow++;
    if (this.elapsed < 900) return this.scale;
    const mean = this.elapsed / this.samples;
    if (
      mean > 17.55 &&
      this.slow >= this.samples * 0.14 &&
      this.level < scales.length - 1
    ) {
      this.level = Math.min(
        scales.length - 1,
        this.level + (mean > 20 ? 2 : 1),
      );
      this.sinceChange = this.recovery = 0;
    } else if (mean < 16.98 && this.level > 0) {
      this.recovery += this.elapsed;
      // At a 60 Hz cap spare GPU time isn't reflected in the interval.
      // Probe the next level sparingly, or sooner on faster displays.
      if (
        this.recovery >= (mean < 14 ? 2700 : 10000) &&
        this.sinceChange > 2600
      ) {
        this.level--;
        this.sinceChange = this.recovery = 0;
      }
    } else this.recovery = 0;
    this.samples = this.elapsed = this.slow = 0;
    return this.scale;
  }
}

export function sceneScale(w: number, h: number, requested: number) {
  return Math.min(1, Math.max(requested, 720 / Math.min(w, h)));
}

// Retain stalls for the driver's measurement, even when the resolution
// controller ignores them. Sort a copy only when opening the pause menu.
export class FrameHistory {
  private intervals = new Float64Array(240);
  private filled = 0;
  private cursor = 0;
  private last = -1;
  interrupt() {
    this.last = -1;
  }
  frame(now: number) {
    if (this.last >= 0 && now > this.last) {
      this.intervals[this.cursor++] = now - this.last;
      if (this.cursor === this.intervals.length) this.cursor = 0;
      if (this.filled < this.intervals.length) this.filled++;
    }
    this.last = now;
  }
  read() {
    if (!this.filled) return;
    const data = this.intervals.slice(0, this.filled).sort();
    return {
      count: data.length,
      rate: (1000 * data.length) / data.reduce((sum, d) => sum + d, 0),
      p95: data[Math.ceil(0.95 * data.length) - 1],
      longest: data[data.length - 1],
    };
  }
  label() {
    const sample = this.read();
    if (!sample) return "Sin muestras de fluidez";
    const value = (n: number) => n.toFixed(1).replace(".", ",");
    return (
      value(sample.rate) +
      " FPS en " +
      sample.count +
      " intervalos · P95 " +
      value(sample.p95) +
      " ms · Máx. " +
      value(sample.longest) +
      " ms"
    );
  }
}
