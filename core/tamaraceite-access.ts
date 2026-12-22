import { blend, ease, interpolate } from "./profile.ts";
import type { Network, Point } from "./network.ts";

// The OSM way starts on the centre of GC-340. Distances are increasing
// towards the return bend, including on the parallel uphill leg.
export class HillsideDrive {
  readonly spans = new Map<number, [number, number]>();
  readonly length: number;
  private x: number[][] = [];
  private z: number[][] = [];
  private grade: number[][] = [];
  private samples: Point[] = [];
  constructor(net: Network, near: Set<number>) {
    const edges = [...near].filter((i) => net.way(i)[0] === 428420530);
    const points: Point[] = [];
    let d = 0;
    let e = edges.find((i) => net.segment(i).a.z === 11663.9);
    while (e && !this.spans.has(e)) {
      const { a, b } = net.segment(e);
      if (!d) points.push(a);
      points.push(b);
      this.spans.set(e, [d, d + net.len(e)]);
      d += net.len(e);
      e = net.choices(e).find((i) => edges.includes(i));
    }
    this.length = d;
    if (this.spans.size !== 7 || Math.abs(d - 98) > 0.5) {
      this.spans.clear();
      return;
    }
    const u = [0, ...[...this.spans.values()].map((s) => s[1])];
    // Unit derivatives at each join give a common tangent, even where
    // one span is 15 times longer than its neighbour.
    for (let j = 0; j < u.length; j++) {
      const p = points[j],
        a = points[j - 1] ?? p,
        b = points[j + 1] ?? p;
      const l = Math.max(0.01, Math.hypot(p.x - a.x, p.z - a.z)),
        r = Math.max(0.01, Math.hypot(p.x - b.x, p.z - b.z));
      const dx = (p.x - a.x) / l + (b.x - p.x) / r,
        dz = (p.z - a.z) / l + (b.z - p.z) / r;
      const n = Math.hypot(dx, dz);
      this.x.push([u[j], p.x, dx / n]);
      this.z.push([u[j], p.z, dz / n]);
    }
    // The long straight has no intermediate OSM vertex. Retain its own
    // alignment so the corner tangents cannot pull it onto the main road.
    for (const t of [0.12, 0.5, 0.88]) {
      const s = blend(u[2], u[3], t);
      for (const list of [this.x, this.z]) {
        const a = list[2][1],
          b = list.find((x) => x[0] === u[3])![1];
        list.push([s, blend(a, b, t), (b - a) / (u[3] - u[2])]);
      }
    }
    // Likewise, straighten the final approach to the upper landing.
    for (const list of [this.x, this.z]) {
      const a = list[6][1],
        b = list[7][1];
      list.push([
        blend(u[6], u[7], 0.23),
        blend(a, b, 0.23),
        (b - a) / (u[7] - u[6]),
      ]);
    }
    for (const list of [this.x, this.z]) list.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.ceil(2 * (d + 4.5)) + 1; i++)
      this.samples.push(this.point(i * 0.5));
  }
  prepare(net: Network) {
    if (!this.spans.size) return;
    const start = this.point(4),
      last = this.point(this.length);
    const from = net.bends.height(net, start.x, start.z);
    const to = net.height(last.x, last.z);
    // Keep the crossing of the main lanes level. Interpolating directly
    // across the steep bank gave a 66% ramp between the first two bends.
    this.grade = [
      [4, from, 0],
      [22, blend(from, to, 0.22), 0.09],
      [51, blend(from, to, 0.435), 0.086],
      [76, blend(from, to, 0.847), 0.104],
      [this.length, to, 0],
    ];
  }
  point(u: number) {
    return { x: interpolate(this.x, u), z: interpolate(this.z, u) };
  }
  pose(edge: number, t: number) {
    const [a, b] = this.spans.get(Math.abs(edge))!;
    const u = blend(a, b, edge > 0 ? t : 1 - t),
      p = this.point(u - 0.1),
      q = this.point(u + 0.1);
    return {
      ...this.point(u),
      yaw: Math.atan2(
        (q.z - p.z) * Math.sign(edge),
        (q.x - p.x) * Math.sign(edge),
      ),
    };
  }
  project(p: Point) {
    let best = Infinity,
      station = 0;
    for (let j = 1; j < this.samples.length; j++) {
      const a = this.samples[j - 1],
        b = this.samples[j],
        dx = b.x - a.x,
        dz = b.z - a.z;
      const t = Math.max(
        0,
        Math.min(
          1,
          ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz),
        ),
      );
      const d = (p.x - a.x - t * dx) ** 2 + (p.z - a.z - t * dz) ** 2;
      if (d < best) {
        best = d;
        station = (j - 1 + t) * 0.5;
      }
    }
    return { station, d: Math.sqrt(best) };
  }
  height(net: Network, p: Point) {
    if (!this.grade.length) return net.height(p.x, p.z);
    const { station: u } = this.project(p);
    const h = interpolate(this.grade, u);
    return u < 5.4
      ? blend(net.bends.height(net, p.x, p.z), h, ease(u, 3.8, 5.4))
      : h;
  }
  get landing() {
    return this.grade.at(-1)?.[1];
  }
  wall(p: Point) {
    const { station, d } = this.project(p);
    if (station < 7 || station > this.length + 4 || d <= 1.85 || d > 4.5)
      return;
    const a = this.point(station - 0.1),
      b = this.point(station + 0.1);
    const m = this.point(station),
      l = Math.hypot(b.x - a.x, b.z - a.z);
    const x = (a.z - b.z) / l,
      z = (b.x - a.x) / l;
    const gap = (p.x - m.x) * x + (p.z - m.z) * z;
    const depth = Math.abs(gap) - 1.85;
    if (depth > 0)
      return { depth, nx: -Math.sign(gap) * x, nz: -Math.sign(gap) * z };
  }
  terrain(p: Point, original: number) {
    if (
      !this.grade.length ||
      p.x < 44616 ||
      p.x > 44671 ||
      p.z < 11649 ||
      p.z > 11725
    )
      return original;
    if (p.x >= 44635 && p.x <= 44665 && p.z >= 11655 && p.z <= 11685)
      original = Math.min(original, this.landing! - 0.04);
    if (p.x > 44653) return original;
    const { station: u, d } = this.project(p);
    return d > 6.2 || u < 3.6
      ? original
      : Math.min(
          original,
          interpolate(this.grade, u) - 0.26 + Math.max(0, d - 4.9) * 0.54,
        );
  }
}
