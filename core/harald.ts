import plan from "./harald.json";
import { upperPoint, upperLip, upperJoin, upperPhase } from "./alferez-sur.ts";
import { coverage, pavingArea } from "./paint-area.ts";
import { indexPaint, type Mark } from "./markings.ts";
import type { Point, Pose } from "./network.ts";
import type { Patch } from "./surface.ts";

export const harald = { x: plan.origin[0], z: plan.origin[1] };
export const haraldWays = plan.ways;
export function nearHarald(p: Point) {
  return p.x > 45881 && p.x < 45939 && p.z > 11580 && p.z < 11642;
}
export function armIndex(way: number, start: Point) {
  if (way === plan.ways[0]) {
    if (Math.abs(start.z - 11580.7) < 0.05) return 0;
    if (Math.abs(start.z - 11600.7) < 0.05) return 1;
    if (Math.abs(start.z - 11626.6) < 0.05) return 3;
  }
  if (way === plan.ways[1]) {
    if (Math.abs(start.z - 11616.8) < 0.05) return 2;
    if (Math.abs(start.z - 11629.8) < 0.05) return 4;
  }
  return -1;
}
export function replacedArm(arm: number, d: number) {
  return (
    arm === 1 || arm === 2 || (arm === 3 && d < 9) || (arm === 4 && d >= 12)
  );
}
type Pair = [number, number];
const point = ([x, z]: number[]): Point => ({
  x: x + harald.x,
  z: z + harald.z,
});
const pair = ({ x, z }: Point): Pair => [x - harald.x, z - harald.z];
const place = (
  x: number,
  z: number,
  dir: number,
  along: number,
  right: number,
) => ({
  x: x + Math.cos(dir) * along - Math.sin(dir) * right,
  z: z + Math.sin(dir) * along + Math.cos(dir) * right,
});
const east = (q: number) =>
  place(45938.7, 11629.8, Math.atan2(-13, -14.5), 12, q);
const south = (q: number) =>
  place(45894.5, 11626.6, Math.atan2(24.4, -13.2), 9, q);
const north = (sign: number) =>
  upperPoint(upperJoin, sign * upperLip(upperJoin, sign));
// Follow the perimeter clockwise. Ends are the identical transverse
// cuts used to exclude the regular road and the upper road strip.
const sides = [
  [north(-1), ...plan.curbs[0].map(point), east(3.12)],
  [east(-3.12), ...plan.curbs[1].map(point), south(-3.12)],
  [south(3.12), ...plan.curbs[2].map(point), north(1)],
];
export const haraldOutline = sides.flat();
export const hatched = plan.island.map(point);
export function enclosed(p: Point, ring: Point[]) {
  let inside = false;
  for (let j = 0, k = ring.length - 1; j < ring.length; k = j++) {
    const a = ring[j],
      b = ring[k];
    if (
      a.z > p.z !== b.z > p.z &&
      p.x < a.x + ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z)
    )
      inside = !inside;
  }
  return inside;
}
export function haraldPavement(p: Point) {
  return nearHarald(p) && enclosed(p, haraldOutline);
}
export const flickWalks = plan.walks.map((w) => ({
  ...point(w.position),
  node: w.node,
  yaw: w.yaw,
  offsets: w.offsets,
}));
export const flickWalk = (id?: number) => flickWalks.find((w) => w.node === id);
// Project the middle of the observed transverse bar onto the lane.
// Trees obscure the approach from the south. Use a modelled setback there.
export function flickSetback(node: number, dir: number) {
  const east = node === plan.walks[1].node;
  return east ? (dir > 0 ? 4.44 : 3.95) : dir > 0 ? 3.97 : 3.9;
}
export function walkPoint(w: Pose, q: number, u = 0) {
  return place(w.x, w.z, w.yaw, u, q);
}
export function flickPerson(w: Pose, node: number, time: number) {
  const phase = upperPhase(node, time);
  if (!phase.waiting && phase.progress === null) return;
  return { ...flickAt(w, phase.progress ?? 0), walking: !phase.waiting };
}
export function flickAt(w: Pose, progress: number) {
  const p = walkPoint(w, (progress - 0.5) * 12.8);
  return {
    ...p,
    yaw: w.yaw + Math.PI / 2,
    progress,
    walking: true,
    distanceWalked: progress * 12.8,
    elevation: haraldPavement(p) ? 0 : 0.02,
  };
}
function drop(p: Point) {
  let h = 0.144;
  for (const w of flickWalks) {
    const u = Math.abs(
      (p.x - w.x) * Math.cos(w.yaw) + (p.z - w.z) * Math.sin(w.yaw),
    );
    const q = Math.abs(
      (p.z - w.z) * Math.cos(w.yaw) - (p.x - w.x) * Math.sin(w.yaw),
    );
    if (q > 9) continue;
    const t = Math.max(0, Math.min(1, (u - 2.1) / 1.2));
    h = Math.min(h, 0.02 + 0.124 * t * t * (3 - 2 * t));
  }
  return h;
}
function panels(side: Point[]) {
  const parts: Point[] = [side[0]];
  for (let j = 1; j < side.length; j++) {
    const a = side[j - 1],
      b = side[j],
      n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.52);
    for (let i = 1; i <= n; i++)
      parts.push({
        x: a.x + ((b.x - a.x) * i) / n,
        z: a.z + ((b.z - a.z) * i) / n,
      });
  }
  let u = 0;
  return parts.map((p, j) => {
    const a = parts[j - 1] ?? p,
      b = parts[j + 1] ?? p;
    const before = Math.atan2(p.z - a.z, p.x - a.x),
      after = Math.atan2(b.z - p.z, b.x - p.x);
    const v =
      j === 0
        ? after
        : j === parts.length - 1
          ? before
          : Math.atan2(
              Math.sin(before) + Math.sin(after),
              Math.cos(before) + Math.cos(after),
            );
    u += Math.hypot(p.x - a.x, p.z - a.z);
    return { ...p, u, h: drop(p), ox: Math.sin(v), oz: -Math.cos(v) };
  });
}
export const flickPanels = sides.map(panels);
export const flickEdges = flickPanels.flatMap((row) =>
  row.slice(1).map((b, j) => {
    const a = row[j],
      length = Math.hypot(a.x - b.x, a.z - b.z),
      tx = (b.x - a.x) / length,
      tz = (b.z - a.z) / length;
    return {
      x: a.x,
      z: a.z,
      tx,
      tz,
      nx: -tz,
      nz: tx,
      length,
      height: (a.h + b.h) / 2,
      h0: a.h,
      h1: b.h,
    };
  }),
);

export const haraldMarks: Mark[] = [];
function line(a: Point, b: Point, width: number) {
  haraldMarks.push({ a: pair(a), b: pair(b), width });
}
for (const [width, points] of plan.marks as [number, number[][]][]) {
  for (let j = 1; j < points.length; j++)
    line(point(points[j - 1]), point(points[j]), width);
}
for (const w of flickWalks) {
  for (const q of w.offsets)
    line(walkPoint(w, q, -2), walkPoint(w, q, 2), 0.49);
}
// Lettering lies in the turning lane, perpendicular to the vehicle at
// the stop line. Its shape is a stroke reconstruction of the painted word.
export const stopText = { ...point(plan.stop), yaw: plan.stopYaw };
const text = [
  [
    [1, 0],
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
    [0, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [0.5, 0],
    [0.5, 2],
  ],
  [
    [0.25, 0],
    [0.75, 0],
    [1, 0.2],
    [1, 1.8],
    [0.75, 2],
    [0.25, 2],
    [0, 1.8],
    [0, 0.2],
    [0.25, 0],
  ],
  [
    [0, 2],
    [0, 0],
    [0.83, 0],
    [1, 0.2],
    [1, 0.83],
    [0.83, 1],
    [0, 1],
  ],
];
for (const [i, letter] of text.entries()) {
  const at = ([u, v]: number[]) =>
    walkPoint(stopText, (i - 1.5) * 0.705 + (u - 0.5) * 0.456, (1 - v) * 0.68);
  for (let j = 1; j < letter.length; j++)
    line(at(letter[j - 1]), at(letter[j]), 0.134);
}
const hit = indexPaint(haraldMarks),
  span = coverage(haraldMarks);
export const flickPaint = (p: Point) => hit(p.x - harald.x, p.z - harald.z);
export const flickArea = (p: Point, yaw: number, tread: number, scale = 1) =>
  span(p.x - harald.x, p.z - harald.z, yaw, tread, 0, scale);

const rows = new Map<number, typeof flickEdges>();
for (const e of flickEdges)
  if (e.height < 0.144) {
    for (
      let k = Math.floor((e.z - 4) / 4);
      k <= Math.floor((e.z + 4) / 4);
      k++
    ) {
      if (!rows.has(k)) rows.set(k, []);
      rows.get(k)!.push(e);
    }
  }
export function flickLevel(h: number, d: number) {
  if (d < 0.205) return h;
  const t = Math.min(1, (d - 1.3) / 2.5);
  return d < 1.3
    ? h - 0.004 - (0.004 * (d - 0.205)) / 1.095
    : h - 0.008 + t * (0.132 - h);
}
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export function flickRamp(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const list = rows.get(Math.floor(p.z / 4));
  if (!list) return;
  // At a bend several panels can project onto the same tyre. Pick the
  // nearest point of the polyline, including the bevel between segments.
  let best: (typeof flickEdges)[number] | undefined,
    least = 3.8 ** 2,
    d = 0,
    t = 0;
  for (const e of list) {
    const x = p.x - e.x,
      z = p.z - e.z,
      u = x * e.tx + z * e.tz;
    const across = -x * e.nx - z * e.nz;
    if (across < -0.25 || across > 3.8) continue;
    const along = Math.max(0, Math.min(e.length, u)),
      delta = u - along;
    const score = across ** 2 + delta ** 2;
    if (score >= least || Math.abs(delta) > 0.42) continue;
    least = score;
    d = across;
    t = along / e.length;
    best = e;
  }
  if (!best) return;
  const e = best,
    h = e.h0 + (e.h1 - e.h0) * t;
  const height = (q: number, lip = h) =>
    smooth((q + 0.23) / 0.33) * smooth((3.8 - q) / 0.6) * flickLevel(lip, q);
  const rise = height(d);
  if (!rise) return;
  const cross = (height(d + 0.08) - height(d - 0.08)) / 0.16;
  const along = (height(d, e.h1) - height(d, e.h0)) / e.length;
  const angle = yaw - Math.atan2(e.tz, e.tx);
  patch.rise = rise;
  patch.height += rise;
  patch.grade = along * Math.cos(angle) - cross * Math.sin(angle);
  patch.bank = -along * Math.sin(angle) - cross * Math.cos(angle);
  const fraction = pavingArea(d, angle + steer, tread, scale);
  if (fraction > 0) patch.pavingShare = fraction;
  if (d > 0) patch.material = "paving";
}
