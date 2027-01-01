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
  private windowMs = 0;
  private late = 0;
  private consecutive = 0;
  private clean = 0;
  private stressed = false;
  get limitReflections() {
    return this.stressed || this.level > 0;
  }
  // A burst of two-to-three skipped vblanks can hide in a good mean
  // on a 120 Hz panel. Ease the secondary cameras first. Do not resize
  // targets or lower texture detail on the evidence of a short burst.
  private pressure(dt: number) {
    this.windowMs += Math.min(dt, 40);
    if (dt > 18.5) this.late++;
    if (this.windowMs < 240) return;
    this.consecutive = this.late >= 2 ? this.consecutive + 1 : 0;
    if (this.late >= 5 || this.consecutive >= 2) this.stressed = true;
    if (this.stressed) {
      this.clean = this.late >= 2 ? 0 : this.clean + this.windowMs;
      if (this.clean >= 3000) {
        this.stressed = false;
        this.clean = 0;
      }
    }
    this.late = 0;
    this.windowMs = 0;
  }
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
      this.windowMs = this.late = this.consecutive = this.clean = 0;
      if (dt <= 0) this.stressed = false;
      return this.scale;
    }
    this.pressure(dt);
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
  private starts = new Float64Array(256);
  private first = 0;
  private size = 0;
  private minRate = Infinity;
  private count = 0;
  private overBudget = 0;
  private over33 = 0;
  private over50 = 0;
  private peak = 0;

  interrupt() {
    this.last = -1;
    this.first = this.size = 0;
  }

  // Finish each sliding window at the first frame spanning at least
  // 1 s. A late frame closes every affected window, even after a stall.
  private observe(now: number) {
    while (this.size && now - this.starts[this.first] >= 1000) {
      const dt = now - this.starts[this.first];
      this.minRate = Math.min(this.minRate, (1000 * this.size) / dt);
      this.first = (this.first + 1) % this.starts.length;
      this.size--;
    }
    if (this.size === this.starts.length) {
      const next = new Float64Array(2 * this.size);
      next.set(this.starts.subarray(this.first));
      next.set(this.starts.subarray(0, this.first), this.size - this.first);
      this.starts = next;
      this.first = 0;
    }
    this.starts[(this.first + this.size++) % this.starts.length] = now;
  }

  session() {
    return {
      count: this.count,
      minRate: Number.isFinite(this.minRate) ? this.minRate : undefined,
      overBudget: this.overBudget,
      over33: this.over33,
      over50: this.over50,
      longest: this.peak,
    };
  }

  frame(now: number) {
    if (!Number.isFinite(now) || now < 0 || now === this.last) return;
    if (now < this.last) this.interrupt();
    this.observe(now);
    if (this.last >= 0) {
      const dt = now - this.last;
      this.peak = Math.max(this.peak, dt);
      this.count++;
      // Same 0.1 ms timestamp tolerance as the desktop benchmark.
      if (dt > 1000 / 60 + 0.1) this.overBudget++;
      if (dt > 1000 / 30 + 0.1) this.over33++;
      if (dt > 50) this.over50++;
      this.intervals[this.cursor++] = dt;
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
      " ms · Sesión" +
      (Number.isFinite(this.minRate)
        ? " · Peor segundo " + value(this.minRate) + " FPS"
        : "") +
      " · >16,77 ms " +
      this.overBudget +
      "/" +
      this.count +
      " · >33,43 ms " +
      this.over33 +
      " · >50 ms " +
      this.over50 +
      " · Pico " +
      value(this.peak) +
      " ms"
    );
  }
}
