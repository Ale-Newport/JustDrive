import { width, type Network, type Point } from "./network.ts";

export const fallSpeed = 12.8;
export const maxSpans = 12;
type Span = {
  x: number;
  z: number;
  c: number;
  s: number;
  length: number;
  half: number;
  slope: number;
  base: number;
  edge: number;
};

// Trace a drop backwards along its atmospheric velocity, independent of
// the speed of the observing car. Height is measured in world coordinates.
// The GPU receives these same planes relative to the camera.
export function intercepted(span: Span, p: Point, height: number, wind: Point) {
  const x = p.x - span.x,
    z = p.z - span.z;
  const u = x * span.c + z * span.s,
    q = z * span.c - x * span.s;
  const along = wind.x * span.c + wind.z * span.s;
  const across = wind.z * span.c - wind.x * span.s;
  const t =
    (span.base + u * span.slope - height) / (fallSpeed + span.slope * along);
  const v = u - t * along;
  return (
    t > 0 && v >= 0 && v <= span.length && Math.abs(q - t * across) <= span.half
  );
}
export class RainCover {
  readonly spans: Span[] = [];
  private x = Infinity;
  private z = Infinity;
  private first?: number[];
  update(net: Network, p: Point) {
    const old = this.spans[0];
    if (
      Math.hypot(p.x - this.x, p.z - this.z) < 8 &&
      (!old || this.first === net.decks.get(old.edge))
    )
      return;
    this.x = p.x;
    this.z = p.z;
    this.spans.length = 0;
    const candidates = [];
    for (const i of net.near(p.x, p.z, 64)) {
      if (net.way(i)[8] <= 0 || !net.decks.has(i) || net.len(i) < 0.1) continue;
      const d = net.project(p, i).d;
      if (d < 62) candidates.push({ i, d });
    }
    candidates.sort((a, b) => a.d - b.d);
    for (const { i } of candidates.slice(0, maxSpans)) {
      const { a, yaw } = net.segment(i),
        length = net.len(i),
        [base, top] = net.decks.get(i)!;
      this.spans.push({
        edge: i,
        x: a.x,
        z: a.z,
        base,
        c: Math.cos(yaw),
        s: Math.sin(yaw),
        slope: (top - base) / length,
        length,
        half: net.ramp.bridges.has(i) ? 4.2 : width(net.way(i)) * 0.5,
      });
    }
    this.first = this.spans.length
      ? net.decks.get(this.spans[0].edge)
      : undefined;
  }
  covered(p: Point, h: number, wind: Point) {
    return this.spans.some((span) => intercepted(span, p, h, wind));
  }
}
