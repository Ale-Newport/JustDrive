import plan from "./gc23.json";
import type { Network, Point } from "./network.ts";
import type { Volume } from "./tunnel.ts";

export type Section = (typeof plan.sections)[number];
export const southbound = (s: Section) => s.end[1] > s.start[1];
export const firstZ = (s: Section) => Math.min(s.start[1], s.end[1]);
export const lastZ = (s: Section) => Math.max(s.start[1], s.end[1]);
export const axis = (s: Section, z: number) =>
  s.start[0] +
  ((z - s.start[1]) * (s.end[0] - s.start[0])) / (s.end[1] - s.start[1]);
function ease(t: number) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}

// Continuous two-to-three lane transition, inferred where the viaduct hides the paint.
export function strip(s: Section, z: number) {
  const south = southbound(s);
  const [a, b, c] = plan.survey;
  const merge = south ? 1 : ease((z - 11440) / 51.7);
  const lane = south
    ? a / 3 + ((c - a) / 3) * ease((z - 11245) / 489)
    : b / 2 + (c / 3 - b / 2) * merge;
  const half = (1 + merge / 2) * lane;
  const right = south ? -1 : 1;
  return { lane, half, merge, right };
}

export function edgeX(s: Section, z: number, sign: number) {
  const { half, right } = strip(s, z);
  return axis(s, z) + sign * (half + (right === sign ? 1.55 : 0.88));
}

export function rightX(s: Section, z: number) {
  const { half, lane, right } = strip(s, z);
  return axis(s, z) + right * (half - lane * 0.5);
}

export function markings(s: Section, z: number) {
  const { half, lane, right, merge } = strip(s, z);
  const lines = [-half, half];
  if (z % 15 < 5) {
    lines.push(right * (half - lane));
    if (merge > 0.15) lines.push(right * (half - 2 * lane));
  }
  return lines;
}
// The covered deck dries progressively away from both mouths. Retain
// residual wheel spray. Never dry the open road on the same plan coordinates.
export function exposure(s: Section, z: number) {
  const south = southbound(s);
  for (const bore of plan.sections) {
    if (!bore.covered || southbound(bore) !== south) continue;
    const inset = Math.min(z - firstZ(bore), lastZ(bore) - z);
    if (inset > 0) return 1 - 0.86 * ease(inset / 24);
  }
  return 1;
}
export function gcPaint(s: Section, p: Point) {
  const q = p.x - axis(s, p.z);
  return markings(s, p.z).some(
    (offset, i) => Math.abs(q - offset) < (i < 2 ? 0.1 : 0.075),
  );
}

// Hermite profile over open-road MDT5 samples. Do not query the terrain at
// wheels under the roundabouts or the upper decks of the longitudinal viaduct.
function cubic(a: number[], b: number[], z: number) {
  const l = b[0] - a[0],
    t = (z - a[0]) / l;
  return (
    a[1] +
    (b[1] - a[1]) * t * t * (3 - 2 * t) +
    l * t * (1 - t) * ((1 - t) * a[2] - t * b[2])
  );
}
export class GC23 {
  byEdge = new Map<number, Section>();
  private profiles: number[][][] = [];
  constructor(net: Network) {
    for (const i of net.near(46412, 11420, 410)) {
      const s = plan.sections.find((s) => s.way === net.way(i)[0]);
      if (!s) continue;
      const { a, b } = net.segment(i);
      if (
        a.x === s.start[0] &&
        a.z === s.start[1] &&
        b.x === s.end[0] &&
        b.z === s.end[1]
      )
        this.byEdge.set(i, s);
    }
    // A changed graph must fall back as a whole, not leave half a tube.
    if (this.byEdge.size !== plan.sections.length) this.byEdge.clear();
  }
  prepare(net: Network) {
    if (!this.byEdge.size) return;
    for (const south of [true, false]) {
      const list = [...this.byEdge.values()]
        .filter((s) => southbound(s) === south)
        .sort((a, b) => firstZ(a) - firstZ(b));
      const anchor = (s: Section, z: number, slope: number) => [
        z,
        net.height(axis(s, z), z),
        slope,
      ];
      this.profiles[+south] = [
        anchor(list[0], firstZ(list[0]), -0.032),
        ...plan.profile,
        anchor(list.at(-1)!, lastZ(list.at(-1)!), 0.048),
      ];
    }
    for (const [i, s] of this.byEdge)
      if (s.covered)
        net.decks.set(i, [
          this.height(s, s.start[1]),
          this.height(s, s.end[1]),
        ]);
  }
  height(s: Section, z: number) {
    const p = this.profiles[+southbound(s)];
    if (!p) return 0;
    for (let i = 1; i < p.length; i++)
      if (z <= p[i][0]) return cubic(p[i - 1], p[i], z);
    const [x, y, m] = p.at(-1)!;
    return y + m * (z - x);
  }
  // There are no intermediate ramps on these twelve one-way sections.
  // Never capture a car on the upper roundabout, or the opposite carriageway.
  tracking(p: Point, prev: number) {
    if (!prev || p.x < 46365 || p.x > 46454 || p.z < 11039 || p.z > 11799)
      return;
    const s = this.byEdge.get(Math.abs(prev));
    return s ? (southbound(s) ? 1 : -1) : 0;
  }
  cuts(nearby: Iterable<number>, terrain = false) {
    const result: Volume[] = [];
    for (const i of nearby) {
      const s = this.byEdge.get(i);
      if (!s) continue;
      const minZ = firstZ(s) - 0.03,
        maxZ = lastZ(s) + 0.03;
      const volume: Volume = {
        minZ,
        maxZ,
        minX: Math.min(s.start[0], s.end[0]) - 8,
        maxX: Math.max(s.start[0], s.end[0]) + 8,
        planes: [
          (p) => p[2] - minZ,
          (p) => maxZ - p[2],
          (p) => p[0] - edgeX(s, p[2], -1) + 0.04,
          (p) => edgeX(s, p[2], 1) - p[0] + 0.04,
        ],
      };
      // Keep the entire upper street on the surface layer. The terrain is
      // removed across the open cut, even where it follows the elevated road.
      if (s.covered || !terrain)
        volume.planes.push((p) => this.height(s, p[2]) + 5.32 - p[1]);
      result.push(volume);
    }
    if (terrain && result.length) {
      const s = [...this.byEdge.values()].find((s) => s.way === 700496098);
      if (s)
        result.push({
          minX: 46399,
          maxX: 46438,
          minZ: 11401.6,
          maxZ: 11593,
          planes: [
            (p) => p[2] - 11401.6,
            (p) => 11593 - p[2],
            (p) => p[0] - axis(s, p[2]) - 5.7,
            (p) => axis(s, p[2]) + 17.9 - p[0],
          ],
        });
    }
    return result;
  }
}
