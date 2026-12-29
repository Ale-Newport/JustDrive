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
        at = net.project(p, i).t * length,
        // The part of the curve that is next to the car.
        near = Math.max(0, at - 10),
        far = Math.min(length, Math.max(at + 10, 0.1)),
        [low, high] = [near, far].map((u) =>
          net.roadHeight(
            { x: a.x + u * Math.cos(yaw), z: a.z + u * Math.sin(yaw) },
            i,
          ),
        ),
        slope = (high - low) / Math.max(0.1, far - near);
      this.spans.push({
        edge: i,
        x: a.x,
        z: a.z,
        base: low - slope * near,
        c: Math.cos(yaw),
        s: Math.sin(yaw),
        slope,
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

// The glass is 1.65 m wide. Clip the line through its centre against the
// projection of every deck, then integrate the union. Adjacent spans can
// overlap under crosswinds. A shared seam must not count twice.
export type GlassCover = readonly [number, number, number];
const open: GlassCover = [0, 0, 0],
  closed: GlassCover = [1, 1, 1];
export function glassCover(
  spans: readonly Span[],
  p: Point,
  c: number,
  s: number,
  height: number,
  wind: Point,
  portals?: Network["portals"],
  edge = 0,
  width = 1.65,
): GlassCover {
  const halfGlass = width * 0.5,
    strip = width / 3;
  const mouth = !!edge && portals?.has(edge);
  if (!mouth && portals?.glass(p, edge) === 0) return closed;
  if (!spans.length && !mouth) return open;
  const intervals: [number, number][] = [];
  for (const a of spans) {
    const x = p.x - a.x,
      z = p.z - a.z;
    const u = x * a.c + z * a.s,
      q = z * a.c - x * a.s;
    // Projection of the unit vector to the vehicle's right.
    const du = c * a.s - s * a.c,
      dq = c * a.c + s * a.s;
    const along = wind.x * a.c + wind.z * a.s,
      across = wind.z * a.c - wind.x * a.s;
    const rate = fallSpeed + a.slope * along;
    if (Math.abs(rate) < 1e-8) continue;
    const t = (a.base + u * a.slope - height) / rate,
      dt = (du * a.slope) / rate;
    let lo = -halfGlass,
      hi = halfGlass;
    const clip = (v: number, d: number, from: number, to: number) => {
      if (Math.abs(d) < 1e-12) return v >= from && v <= to;
      const l = (from - v) / d,
        r = (to - v) / d;
      lo = Math.max(lo, Math.min(l, r));
      hi = Math.min(hi, Math.max(l, r));
      return hi > lo;
    };
    if (
      clip(t, dt, 1e-10, Infinity) &&
      clip(u - t * along, du - dt * along, 0, a.length) &&
      clip(q - t * across, dq - dt * across, -a.half, a.half)
    )
      intervals.push([lo, hi]);
  }
  intervals.sort((a, b) => a[0] - b[0]);
  if (!intervals.length && !mouth) return open;
  // Integrate the exposure to the tunnel portal only in the open
  // intervals. Three-point quadrature also handles an oblique entry.
  const exposed = (a: number, b: number) => {
    if (!mouth) return b - a;
    const middle = (a + b) * 0.5,
      h = (b - a) * 0.5;
    const sample = (q: number) =>
      portals!.glass({ x: p.x - q * s, z: p.z + q * c }, edge);
    const r = h * Math.sqrt(0.6);
    return (
      (h *
        (5 * sample(middle - r) +
          8 * sample(middle) +
          5 * sample(middle + r))) /
      9
    );
  };
  const measure = (mid: number) => {
    let start = mid - strip / 2,
      wet = 0;
    const end = mid + strip / 2;
    for (const [a, b] of intervals) {
      if (a >= end) break;
      if (b <= start) continue;
      if (a > start) wet += exposed(start, a);
      start = b;
      if (start >= end) break;
    }
    if (start < end) wet += exposed(start, end);
    return wet >= strip - 1e-9 ? 0 : wet < 1e-9 ? 1 : 1 - wet / strip;
  };
  return [measure(-strip), measure(0), measure(strip)];
}
