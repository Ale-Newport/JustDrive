import { clamp } from "./network.ts";
import {
  adjustment,
  example,
  frameError,
  mirrors,
  settingsPair,
  type Adjustment,
  type FittingSite,
  type Position,
} from "./mirrors.ts";

export type FitResult = {
  initial: Adjustment;
  references: { side: number; x: number; y: number }[];
};

export const dials = {
  seat: ["Altura", "cm", -20, 20],
  seatBack: ["Hacia atrás", "cm", -12, 18],
  fov: ["Campo visual", "°", 42, 100],
  mirrorL: ["Hacia fuera", "°", -10, 46],
  mirrorR: ["Hacia fuera", "°", -10, 46],
  mirrorCenter: ["Giro", "°", -24, 24],
  mirrorPitch: ["Inclinación", "°", -32, 32],
  mirrorPitchR: ["Inclinación", "°", -32, 32],
  mirrorPitchCenter: ["Inclinación", "°", -32, 32],
} as const;
export type Dial = keyof Adjustment;
export const names = [
  "Puesto de conducción",
  "Espejo central",
  "Espejo izquierdo",
  "Espejo derecho",
  "Vista de conjunto",
];

export class Fitting {
  readonly initial: Adjustment;
  readonly draft: Adjustment;
  step = 0;
  private aim?: Adjustment;
  constructor(
    readonly site: FittingSite,
    settings: Position,
  ) {
    this.initial = adjustment(settings);
    this.draft = { ...this.initial };
    // Start the exercise out of alignment even on subsequent attempts.
    for (const side of mirrors) {
      const [x, y] = settingsPair[side];
      this.draft[x] = side ? 34 : -17;
      this.draft[y] = 8;
    }
  }
  get side() {
    return this.step > 0 ? mirrors.at(this.step - 1) : undefined;
  }
  get fields(): readonly Dial[] {
    return this.step === 0
      ? ["seat", "seatBack", "fov"]
      : this.side === undefined
        ? []
        : settingsPair[this.side];
  }
  get error() {
    return this.side === undefined
      ? undefined
      : frameError(this.site, this.draft, this.step - 1);
  }
  get ready() {
    return this.error?.aligned ?? true;
  }
  change(k: Dial, v: number) {
    if (!this.fields.includes(k) || !Number.isFinite(v)) return;
    const [, , lo, hi] = dials[k];
    this.draft[k] = clamp(Math.round(v), lo, hi);
  }
  hint() {
    if (!this.aim || this.side === undefined || this.ready) return;
    const [x, y] = settingsPair[this.side];
    const delta = (key: Dial) => this.aim![key] - this.draft[key];
    const k = Math.abs(delta(x)) >= Math.abs(delta(y)) ? x : y;
    return { key: k, increase: delta(k) > 0 };
  }
  private go(step: number) {
    this.step = step;
    this.aim =
      this.side === undefined
        ? undefined
        : example(this.site, this.draft, this.step - 1);
  }
  next() {
    if (this.ready && this.step < 4) this.go(this.step + 1);
  }
  back() {
    this.go(Math.max(0, this.step - 1));
  }
  result(): FitResult | undefined {
    if (this.step !== 4) return;
    const references = mirrors.map((side, i) => ({
      side,
      ...frameError(this.site, this.draft, i),
    }));
    if (references.every((r) => r.aligned))
      return { initial: this.initial, references };
  }
}

export const duration = 19;
export function walkthrough(site: FittingSite, position: Position) {
  const practice = new Fitting(site, position);
  const frames = [{ ...practice.draft }];
  practice.change("seat", 4);
  practice.change("seatBack", 2);
  practice.change("fov", 66);
  for (let i = 0; i < 4; i++) {
    if (i > 0)
      Object.assign(practice.draft, example(site, practice.draft, i - 1));
    frames.push({ ...practice.draft });
    practice.next();
  }
  // Seek from snapshots. Never integrate elapsed wall time into dial values.
  const lesson = new Fitting(site, position);
  return (time: number) => {
    const step = clamp(Math.floor(time / 4), 0, 4);
    while (lesson.step > step) lesson.back();
    while (lesson.step < step) {
      Object.assign(lesson.draft, frames[lesson.step + 1]);
      if (!lesson.ready) throw new Error("Referencia fuera del espejo");
      lesson.next();
    }
    const a = frames[step],
      b = frames[step + 1] ?? a;
    Object.assign(lesson.draft, a);
    for (const [i, key] of lesson.fields.entries()) {
      const x = clamp((time - step * 4 - 0.42 - i * 0.52) / 1.69, 0, 1);
      lesson.change(key, a[key] + x * x * (3 - 2 * x) * (b[key] - a[key]));
    }
    return lesson;
  };
}
