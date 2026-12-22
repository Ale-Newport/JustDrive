import { HillsideDrive } from "./tamaraceite-access.ts";
import plan from "./tamaraceite.json";
import { blend, ease, interpolate } from "./profile.ts";
import { indexPaint, type Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import type { Network, Point } from "./network.ts";
import { patchAt, type Patch } from "./surface.ts";

export const north = 11437.4,
  south = 11805.8;
export const way = 193352294;
export const hillside = plan.buildings,
  towers = plan.towers;
export const lamps = [
  ...plan.lamps,
  11605,
  11629,
  11654,
  11702,
  11749,
  11775,
  11800,
].sort((a, b) => a - b);
// Taper only the outer metres into the unsurveyed OSM segments.
function trace(line: number[][], z: number, side: number) {
  const v = interpolate(line, z);
  if (z >= north + 15 && z <= south - 15) return v;
  const entry = z < north + 15,
    m = entry ? 0.8 / 5.1 : 1.9 / 24;
  const x = (entry ? 44555.3 : 44621.1) + m * (z - (entry ? north : south));
  return blend(
    x + side * 3.31 * Math.hypot(1, m),
    v,
    entry ? ease(z, north, north + 15) : 1 - ease(z, south - 15, south),
  );
}
export const axis = (z: number) => trace(plan.axis, z, 0);
export const border = (z: number, east: number) =>
  trace(east > 0 ? plan.east : plan.west, z, east);
const rate = (z: number) => (axis(z + 0.25) - axis(z - 0.25)) * 2;
export const scale = (z: number) => Math.hypot(1, rate(z));
export function lane(z: number, dir = 1) {
  const at = (u: number) => (axis(u) + border(u, -dir)) / 2;
  return {
    x: at(z),
    z,
    yaw: Math.atan2(dir * 0.2, dir * (at(z + 0.1) - at(z - 0.1))),
  };
}
// Positive curvature is a bend towards the eastern hillside. Average the
// change of tangent over a wheelbase to reject individual paint pixels.
export function curvature(z: number) {
  const a = rate(z - 1.6),
    b = rate(z + 1.6);
  return (Math.atan(b) - Math.atan(a)) / (3.2 * scale(z));
}
export function sideRoad(z: number) {
  return (z >= 11600 && z <= 11616) || (z >= 11659 && z <= 11669);
}
export function barrier(z: number, side: number) {
  return z >= 11456 && z <= 11778 && !(side === 1 && sideRoad(z));
}
export const shoulder = (z: number, side: number) =>
  border(z, side) + side * scale(z) * (side === 1 ? 0.36 : 0.4);
export const railing = (z: number, side: number) =>
  shoulder(z, side) + side * scale(z) * (side === 1 ? 0.57 : 0.76);

const strokes: Mark[] = [];
function line(f: (z: number) => number, a: number, b: number, width: number) {
  for (let u = a; u < b; u += 1) {
    const v = Math.min(u + 1, b);
    strokes.push({ a: [f(u), u], b: [f(v), v], width });
  }
}
line(axis, north, south, 0.123);
line((z) => border(z, 1), north, south, 0.138);
line((z) => border(z, -1), north, 11787, 0.139);
for (let z = 11788; z < south; z += 4)
  line((u) => border(u, -1), z, Math.min(z + 2.35, south), 0.139);
for (const z of plan.bars)
  strokes.push({
    a: [border(z, -1) + 0.16, z],
    b: [axis(z) - 0.14, z + 0.18],
    width: 0.38,
  });
// Paired chevrons and bicycle outlines in the two opposing lanes. The
// numbers in the faded roundels are left out pending identification.
function symbol(z: number, dir: number, bike: boolean, oval: boolean) {
  const p = lane(z, dir),
    c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  const at = (u: number, q: number): [number, number] => [
    p.x + u * c - q * s,
    z + u * s + q * c,
  ];
  const path = (pts: number[][], width: number) => {
    for (let j = 1; j < pts.length; j++) {
      const [a, b] = pts[j - 1],
        [x, y] = pts[j];
      strokes.push({ a: at(a, b), b: at(x, y), width });
    }
  };
  function ring(u: number, q: number, r: number, w: number) {
    path(
      Array.from({ length: 25 }, (_, i) => [
        u + Math.sin((i * Math.PI) / 12) * r,
        q + Math.cos((i * Math.PI) / 12) * w,
      ]),
      0.116,
    );
  }
  if (oval) ring(0, 0, 1.14, 0.72);
  if (!bike) return;
  for (const d of [2.4, 3.35])
    path(
      [
        [d, -0.83],
        [d + 0.41, 0],
        [d, 0.83],
      ],
      0.19,
    );
  ring(0, -0.55, 0.47, 0.29);
  ring(0, 0.55, 0.47, 0.29);
  path(
    [
      [0, -0.55],
      [0.54, -0.27],
      [0.06, 0.04],
      [0, -0.55],
    ],
    0.105,
  );
  path(
    [
      [0.06, 0.04],
      [0.52, 0.32],
      [0.54, -0.27],
      [0.76, -0.38],
    ],
    0.105,
  );
  path(
    [
      [0, 0.55],
      [0.78, 0.23],
      [0.81, 0.5],
    ],
    0.105,
  );
}
symbol(11460.4, 1, true, false);
symbol(11608.1, -1, true, false);
for (const [z, d] of [
  [11610.8, -1],
  [11775.1, 1],
  [11791.2, 1],
])
  symbol(z, d, false, true);
export const roadMarks = strokes;
export const onPaint = indexPaint(strokes);
export const paintArea = coverage(strokes);

// Exact area of a rectangle beyond the local tangent of the asphalt edge.
// Project its half axes on the normal. Their sum has a trapezoidal density.
export function beyond(d: number, halfA: number, halfB: number) {
  const a = Math.max(halfA, halfB),
    b = Math.min(halfA, halfB),
    u = Math.abs(d);
  if (u >= a + b) return d >= 0 ? 1 : 0;
  const tail = u <= a - b ? (a - u) / (2 * a) : (a + b - u) ** 2 / (8 * a * b);
  return d >= 0 ? 1 - tail : tail;
}
export function verge(p: Point, yaw: number, tread: number, patch: Patch) {
  const { x, z } = p,
    side = x > axis(z) ? 1 : -1;
  if (!barrier(z, side)) return;
  const dist = side * (x - shoulder(z, side));
  if (dist < -0.46) return;
  const m = 5 * (shoulder(z + 0.1, side) - shoulder(z - 0.1, side)),
    n = Math.hypot(1, m);
  const a = yaw + Math.atan(m);
  const ratio = beyond(
    dist / n,
    0.35 * tread * Math.abs(Math.cos(a)),
    0.5 * tread * Math.abs(Math.sin(a)),
  );
  if (!ratio) return;
  patch.gravelShare = ratio;
  patch.height += ratio * (patchAt("gravel", p, false).height - 0.012);
  if (ratio >= 0.5) patch.material = "gravel";
}

type Section = { edge: number; a: number; b: number };
export class Tamaraceite {
  readonly byEdge = new Map<number, Section>();
  private profile: number[][] = [];
  readonly access: HillsideDrive;
  constructor(net: Network) {
    const points = [
      north,
      11485.6,
      11550.9,
      11571.9,
      11586.1,
      11631.9,
      11648.4,
      11663.9,
      11692.7,
      11745.2,
      south,
    ];
    const near = net.near(44598, 11620, 228);
    for (const edge of near) {
      const id = net.way(edge)[0];
      if (id !== way) continue;
      const { a, b } = net.segment(edge);
      const j = points.indexOf(b.z);
      if (j >= 0 && points[j + 1] === a.z)
        this.byEdge.set(edge, { edge, a: b.z, b: a.z });
    }
    if (this.byEdge.size !== points.length - 1) {
      this.byEdge.clear();
    }
    this.access = new HillsideDrive(net, this.byEdge.size ? near : new Set());
  }
  at(z: number, dir: number) {
    for (const s of this.byEdge.values())
      if (z >= s.a && z <= s.b) {
        const t = (z - s.a) / (s.b - s.a);
        return { edge: dir > 0 ? -s.edge : s.edge, t: dir > 0 ? t : 1 - t };
      }
  }
  pose(net: Network, s: Section, i: number, t: number) {
    const dir = i < 0 ? 1 : -1,
      z = blend(s.a, s.b, dir === 1 ? t : 1 - t);
    const p = lane(z, dir);
    const northEnd = z < north + 17;
    const w = northEnd
      ? ease(z, north, north + 17)
      : 1 - ease(z, south - 17, south);
    if (w === 1) return p;
    // Preserve both neighbouring right-hand lane offsets at the two joins.
    const neighbour = net
      .choices(northEnd ? s.edge : -s.edge)
      .find((k) => net.way(k)[0] === way);
    if (!neighbour) return p;
    const out = northEnd === dir < 0;
    const ref = net.point(out ? neighbour : -neighbour, out ? 0 : 1, true);
    const q = lane(northEnd ? north : south, dir);
    return {
      x: p.x + (ref.x - q.x) * (1 - w),
      z: p.z + (ref.z - q.z) * (1 - w),
      yaw: blend(ref.yaw, p.yaw, w),
    };
  }
  prepare(net: Network) {
    this.profile = [];
    if (!this.byEdge.size) return;
    const h = (u: number) => net.height(axis(u), u);
    for (let z = 11439; z <= 11811; z += 12) {
      const y = (h(z - 5) + 2 * h(z) + h(z + 5)) * 0.25;
      const slope = (h(z + 7) - h(z - 7)) / 14;
      // Transverse fall is a model, not recoverable from the orthoimage.
      const k = (curvature(z - 5) + 2 * curvature(z) + curvature(z + 5)) * 0.25;
      this.profile.push([
        z,
        y,
        slope,
        Math.max(-0.033, Math.min(0.033, -k * 2.7)),
      ]);
    }
    this.roll = this.profile.map(([z, , , v], j, a) => [
      z,
      v,
      ((a[j + 1]?.[3] ?? v) - (a[j - 1]?.[3] ?? v)) / 24,
    ]);
    this.access.prepare(net);
  }
  private roll: number[][] = [];
  accessRoad(i: number) {
    return this.access.spans.has(i);
  }
  height(net: Network, x: number, z: number) {
    if (!this.profile.length || z <= north || z >= south)
      return net.height(x, z);
    const m = rate(z),
      n = Math.hypot(m, 1),
      q = (x - axis(z)) / n;
    const u = z + (q * m) / n;
    const bank = interpolate(this.roll, u);
    const crown = 0.017 * (1 - ease(Math.abs(bank), 0.002, 0.027));
    const y =
      interpolate(this.profile, u) +
      q * bank -
      crown * (Math.hypot(0.16, q) - 0.16);
    const w =
      ease(z, north, north + 15) *
      (1 - ease(z, south - 15, south)) *
      (1 - ease(Math.abs(q), 4.6, 6.35));
    return w === 1 ? y : blend(net.height(x, z), y, w);
  }
  terrain(net: Network, x: number, z: number, h: number) {
    h = this.access.terrain({ x, z }, h);
    if (
      !this.profile.length ||
      x < 44539 ||
      x > 44641 ||
      z < north ||
      z > south
    )
      return h;
    const q = (x - axis(z)) / scale(z);
    if (Math.abs(q) > 10.4) return h;
    // Leave space for the sloping bank edge and its retaining wall.
    return Math.min(
      h,
      this.height(net, axis(z), z) -
        0.19 +
        Math.max(0, Math.abs(q) - 7.4) * 0.77,
    );
  }
}
