import data from "./farinos.json";
import { at } from "./light-frame.ts";
import { coverage } from "./paint-area.ts";
import {
  boulevards,
  kerbWidth,
  mallBars,
  mallMarks,
  stripeCenters,
} from "./mall.ts";
import { indexPaint, type Mark } from "./markings.ts";
import type { Point } from "./network.ts";

export const farinos = data;
export const farinosRing = new Set(data.ring);
const arms = new Set(data.arms);
export const farinosZebras = new Set(data.crossings.flatMap((c) => c.nodes));
export const farinosBars = new Set([
  ...data.lights,
  ...farinosZebras,
  352988331,
  1942791751,
]);
const [laneX, laneZ, laneR] = data.lane;
export function circlePosition(a: Point, b: Point, t: number) {
  // The axis of the painted lane divider is slightly eccentric to the kerb.
  const start = Math.atan2(a.z - laneZ, a.x - laneX);
  const span = start - Math.atan2(b.z - laneZ, b.x - laneX);
  const angle = start - t * Math.atan2(Math.sin(span), Math.cos(span));
  const r = laneR + 2.03;
  return {
    x: laneX + r * Math.cos(angle),
    z: laneZ + r * Math.sin(angle),
    yaw: angle - Math.PI / 2,
  };
}
export function localFarinos(p: Point) {
  return Math.abs(p.x - data.x) < 59 && Math.abs(p.z - data.z) < 56;
}
const outline = data.corners.flat();
function within(p: Point) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [x, z] = outline[i],
      [u, v] = outline[j];
    if (p.z > z !== p.z > v && p.x < x + ((p.z - z) * (u - x)) / (v - z))
      inside = !inside;
  }
  return inside;
}
export function farinosPavement(p: Point) {
  if (!localFarinos(p)) return false;
  const r = Math.hypot(p.x - data.x, p.z - data.z);
  return r >= data.kerb && (r < 28 || within(p));
}
export function farinosClip(id: number, p: Point) {
  if (farinosRing.has(id)) return true;
  if (!arms.has(id) || !localFarinos(p)) return false;
  // End the generic road exactly at the adjoining ramp stations. Leave
  // a half-panel overlap at the two unmodelled Hoya de la Gallina ends.
  if (id === 31545092) return p.z <= 12025 && p.z >= 11998.99;
  if (id === 31545102) return p.z >= 12007.09;
  if (id === 197021776) return p.z <= 12089.31;
  if (id === 1332411819) return p.z <= 12081.11;
  if (id === 824199620) return p.x < 45291.3;
  if (id === 1415458139 || id === 32005844) return p.x > 45202.6;
  return true;
}
type Pair = [number, number];
const pair = (p: Point): Pair => [p.x, p.z];
const marks: Mark[] = data.paint.map((m) => ({
  a: [m.a[0], m.a[1]],
  b: [m.b[0], m.b[1]],
  width: m.width,
}));
// The former two schematic stop lines on the south arm belong to
// the measured Felo Monzón crossings on either side of the median.
marks[63] = mallBars[4];
marks[64] = mallBars[7];
for (const c of data.crossings)
  for (const q of stripeCenters(c.count))
    marks.push({
      a: pair(at(-c.length / 2, q, c)),
      b: pair(at(c.length / 2, q, c)),
      width: 0.5,
    });
const circle = (theta: number, x: number, z: number, r: number): Pair => [
  x + Math.cos(theta) * r,
  z + Math.sin(theta) * r,
];
for (let i = 0; i < 32; i++) {
  const a = ((i + 0.28) * Math.PI) / 16;
  marks.push({
    a: circle(a, laneX, laneZ, laneR),
    b: circle(a + 0.077, laneX, laneZ, laneR),
    width: 0.132,
  });
}
export const farinosMarks = marks;
export const shoppingMarks = [
  ...marks.filter((m) => !mallBars.includes(m)),
  ...mallMarks,
];
const contact = coverage(shoppingMarks);
export function farinosArea(p: Point, yaw: number, tread: number, scale = 1) {
  return contact(p.x, p.z, yaw, tread, 0, scale);
}
const painted = indexPaint(marks);
export const farinosPaint = (p: Point) => painted(p.x, p.z);

function segment([x, z]: Pair, [X, Z]: Pair, height: number) {
  const l = Math.hypot(X - x, Z - z),
    tx = (X - x) / l,
    tz = (Z - z) / l;
  return { x, z, tx, tz, nx: -tz, nz: tx, height, length: l };
}
export function ringPoint(i: number, r = data.kerb) {
  return circle((-i * Math.PI) / 96, data.x, data.z, r);
}
const island = Array.from({ length: 192 }, (_, i) =>
  segment(ringPoint(i), ringPoint(i + 1), 0.16),
);
export const returns = data.corners.map((path, k) => {
  // Close the exact cross-section at the joint with the commercial
  // avenue before generating either the wall or its collision segments.
  const r = boulevards[[1, 3, 2, 0][k]];
  const u = k % 2 ? r.length : 0;
  const joint = at(u, kerbWidth(r, u, 1), r);
  const pts = path.slice();
  pts[k % 2 ? pts.length - 1 : 0] = pair(joint);
  const points = pts.flatMap(([x, z], i) => {
    if (!i) return [];
    const [a, b] = pts[i - 1],
      n = Math.ceil(Math.hypot(x - a, z - b) / 0.89);
    return Array.from({ length: n }, (_, j): Pair => [
      a + ((x - a) * j) / n,
      b + ((z - b) * j) / n,
    ]);
  });
  points.push(pts.at(-1)! as Pair);
  const n = points.length - 1;
  return points.map(([x, z], i) => {
    const [u, v] = points[Math.max(0, i - 1)],
      [a, b] = points[Math.min(n, i + 1)];
    const d = Math.hypot(a - u, b - v);
    const start = k === 1 || k === 3 ? 5 : 3,
      end = k === 0 || k === 2 ? 5 : 3;
    const h = Math.min(
      Math.hypot(x - points[0][0], z - points[0][1]) - start,
      Math.hypot(x - points[n][0], z - points[n][1]) - end,
    );
    return {
      x,
      z,
      nx: (b - v) / d,
      nz: (u - a) / d,
      height: 0.023 + 0.125 * Math.max(0, Math.min(1, h / 1.5)),
    };
  });
});
// Shared refuge surfaces. PNOA pixel edges in the same window as the
// roundabout. Begin both closed outlines at the lowered end of the median.
export const refuges = [
  [
    [518, 164],
    [574, 186],
    [553, 218],
    [536, 216],
    [516, 207],
    [508, 196],
  ],
  [
    [409, 597],
    [355, 575],
    [374, 543],
    [392, 540],
    [409, 548],
    [420, 563],
  ],
].map((path, index) => {
  const [[x, z], [a, b]] = path;
  const length = Math.hypot(a - x, b - z);
  const ramp = index === 0 ? 2.5 : 2.05;
  return path.flatMap(([i, j], k) => {
    const [u, v] = path[(k + 1) % path.length];
    const n = Math.ceil(Math.hypot(u - i, v - j) / 3);
    return Array.from({ length: n }, (_, t) => {
      const col = i + ((u - i) * t) / n,
        row = j + ((v - j) * t) / n;
      const d = ((a - x) * (row - z) - (b - z) * (col - x)) / (5 * length);
      const height = 0.023 + 0.14 * Math.min(1, Math.max(0, (d - ramp) / 1.44));
      return { x: 45156 + col / 5, z: 11968 + row / 5, height, d };
    });
  });
});
export const refugeSegments = refuges.flatMap((path) =>
  path.flatMap((p, i) => {
    const next = path[(i + 1) % path.length];
    const h = (p.height + next.height) * 0.5;
    // The screen-clockwise outlines enclose paving. The contact normal
    // must point out to the road. Leave wheelchair ramps uninterrupted.
    return h > 0.072 ? [segment(pair(next), pair(p), h)] : [];
  }),
);
export const farinosSegments = [
  ...refugeSegments,
  ...island,
  ...returns.flatMap((path) =>
    path
      .slice(1)
      .map((b, j) => {
        const a = path[j];
        return segment(pair(a), pair(b), (a.height + b.height) / 2);
      })
      .filter((s) => s.height > 0.072),
  ),
];

const walking = new Map(
  data.crossings.flatMap((c) => c.nodes.map((node) => [node, c] as const)),
);
export function farinosWalk(node: number | undefined) {
  return walking.get(node ?? 0);
}
export function acrossFarinos(node: number | undefined, t: number) {
  const crossing = farinosWalk(node);
  if (!crossing) return;
  const q = (t - 0.5) * (crossing.count + 2.4);
  return {
    ...at(0, q, crossing),
    yaw: crossing.yaw + Math.PI / 2,
    distanceWalked: t * (crossing.count + 2.4),
  };
}
// Keep the posts on the verge or the island, outside both running lanes.
export function signalMount(node: number, edge: number, p: Point) {
  const crossing = farinosWalk(node);
  if (crossing) {
    const reverse = node === 352930539 || (node === 447597840 && edge > 0);
    const post = at(
      reverse ? 2.82 : -2.82,
      (reverse ? -1 : 1) * (crossing.count / 2 + 0.63),
      crossing,
    );
    return { ...post, yaw: crossing.yaw + (reverse ? Math.PI : 0) };
  }
  if (data.lights.includes(node)) {
    const a = Math.atan2(p.z - data.z, p.x - data.x);
    return {
      x: data.x + (data.kerb - 0.61) * Math.cos(a),
      z: data.z + (data.kerb - 0.61) * Math.sin(a),
      yaw: a - Math.PI / 2,
    };
  }
}
