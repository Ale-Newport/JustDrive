import plan from "./alferez-sur.json";
import { forty, indexPaint, type Mark } from "./markings.ts";
import { coverage, pavingArea } from "./paint-area.ts";
import type { Patch } from "./surface.ts";
import type { Point, Pose } from "./network.ts";

export const upperRoad = plan;
export const upperOrigin = { x: plan.knots[0][0], z: plan.knots[0][1] };
const lengths = [0];
const arcs = plan.knots.slice(1).map(([X, Z], i) => {
  const [x, z] = plan.knots[i],
    len = Math.hypot(X - x, Z - z);
  lengths.push(lengths[i] + len);
  return { x, z, dx: (X - x) / len, dz: (Z - z) / len, start: lengths[i], len };
});
export const upperLength = lengths[lengths.length - 1];
export function upperIndex(way: number, startZ: number) {
  return way === plan.way
    ? arcs.findIndex((a) => Math.abs(a.z - startZ) < 0.05)
    : -1;
}
export function nearUpper(p: Point) {
  return p.x > 45891 && p.x < 45967 && p.z > 11329 && p.z < 11605;
}
function blend(t: number) {
  const a = Math.max(0, Math.min(1, t));
  return a * a * (3 - 2 * a);
}
function taper(u: number) {
  return blend(Math.min(u, upperLength - u) / 14);
}
// Smooth the local strip, including the OSM heading changes. Keep both
// graph anchors and the connecting road tangents fixed. The resulting
// positions are cached at half-metre intervals, not a resurvey of the road.
function surveyed(u: number) {
  let i = arcs.length - 1;
  while (i > 0 && u < arcs[i].start) i--;
  const { x, z, dx, dz, start } = arcs[i],
    k = Math.max(0, Math.min(plan.axis.length - 2, Math.floor(u / 5)));
  const t = Math.max(0, Math.min(1, u / 5 - k));
  const q = plan.axis[k] * (1 - t) + plan.axis[k + 1] * t;
  return { x: x + dx * (u - start) - dz * q, z: z + dz * (u - start) + dx * q };
}
function smooth(u: number): Point {
  let x = 0,
    z = 0,
    w = 0;
  for (let s = -15; s <= 15; s++) {
    const p = surveyed(u + s);
    const a = Math.exp(-0.5 * (s / 5) ** 2);
    x += a * p.x;
    z += a * p.z;
    w += a;
  }
  const r = u < upperLength / 2 ? arcs[0] : arcs[arcs.length - 1];
  const t = taper(u);
  return {
    x: (1 - t) * (r.x + (u - r.start) * r.dx) + (t * x) / w,
    z: (1 - t) * (r.z + (u - r.start) * r.dz) + (t * z) / w,
  };
}
const n = Math.ceil(upperLength * 2),
  ds = upperLength / n;
const samples = Array.from({ length: n + 1 }, (_, i) => {
  const a = smooth(ds * i - 0.1),
    b = smooth(ds * i + 0.1);
  return { ...smooth(ds * i), yaw: Math.atan2(b.z - a.z, b.x - a.x) };
});
export function upperPoint(u: number, q = 0): Pose {
  const i = Math.min(n - 1, Math.max(0, Math.floor(u / ds))),
    v = u / ds - i;
  const a = samples[i],
    b = samples[i + 1],
    yaw = a.yaw + v * (b.yaw - a.yaw);
  return {
    x: a.x + v * (b.x - a.x) - q * Math.sin(yaw),
    z: a.z + v * (b.z - a.z) + q * Math.cos(yaw),
    yaw,
  };
}
export function upperFrame(p: Point) {
  let best = Infinity,
    u = 0;
  for (const a of arcs) {
    const x = p.x - a.x,
      z = p.z - a.z,
      d = Math.min(a.len, Math.max(0, x * a.dx + z * a.dz));
    const d2 = (x - a.dx * d) ** 2 + (z - a.dz * d) ** 2;
    if (d2 < best) {
      best = d2;
      u = a.start + d;
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = upperPoint(u);
    u += (p.x - a.x) * Math.cos(a.yaw) + (p.z - a.z) * Math.sin(a.yaw);
  }
  const a = upperPoint(u);
  return {
    u,
    q: (p.z - a.z) * Math.cos(a.yaw) - (p.x - a.x) * Math.sin(a.yaw),
    yaw: a.yaw,
  };
}
export function upperLane(index: number, t: number, dir: number) {
  const arc = arcs[index],
    u = arc.start + arc.len * (dir > 0 ? t : 1 - t);
  const q =
    dir * (1.56 + (Math.abs(plan.side[dir > 0 ? 1 : 0]) / 2 - 1.56) * taper(u));
  const p = upperPoint(u, q);
  if (dir < 0) p.yaw -= Math.PI;
  return p;
}
export const upperZebra = 251.55;
// The crossing occupies the node between the final two arcs. Its
// surveyed centre and the transverse stop bars are offset from this node.
const nodeU = lengths[lengths.length - 2];
const bars = [-1, 1].map(
  (sign) =>
    plan.bands
      .filter(([u, d]) => d === sign && sign * (upperZebra - u) > 0)
      .sort(([a], [b]) => sign * (b - a))[0][0],
);
export function upperBarOffset(dir: number) {
  return Math.sign(dir) * (nodeU - bars[dir > 0 ? 1 : 0]);
}

const walkTime = 12.8 / 1.35;
const period = 41;
const lead = 4;
export function upperPhase(node: number, time: number) {
  const t = (time + (node % 27)) % period;
  return {
    progress: t < walkTime ? t / walkTime : null,
    waiting: t >= period - lead,
    until: period - t,
  };
}
export function upperWalk(node: number, time: number) {
  const phase = upperPhase(node, time);
  if (!phase.waiting && phase.progress === null) return;
  const progress = phase.progress ?? 0;
  const q = (progress - 0.5) * 12.8;
  const over = Math.abs(q) - upperLip(upperZebra, q);
  return {
    ...acrossUpper(progress),
    progress,
    walking: !phase.waiting,
    elevation: over > 0 ? pavingLevel(upperZebra, over) : 0,
  };
}
export const upperStrokes: Mark[] = [];
function line(p: Point, q: Point, width: number) {
  upperStrokes.push({
    a: [p.x - upperOrigin.x, p.z - upperOrigin.z],
    b: [q.x - upperOrigin.x, q.z - upperOrigin.z],
    width,
  });
}
function longitudinal(a: number, b: number, q: number, w: number) {
  const count = Math.ceil((b - a) / 2);
  for (let j = 0; j < count; j++)
    line(
      upperPoint(a + ((b - a) * j) / count, q),
      upperPoint(a + ((b - a) * (j + 1)) / count, q),
      w,
    );
}
for (const [a, b] of [
  [5, 40.5],
  [47.6, 248.9],
  [254.2, 264],
])
  longitudinal(a, b, 0, 0.142);
for (const [i, dashes] of plan.marks.entries())
  for (const [u, len] of dashes)
    longitudinal(u - len / 2, u + len / 2, plan.side[i], 0.12);
for (const [u, r] of plan.bands)
  line(upperPoint(u, r * 0.25), upperPoint(u, r * 3.04), 0.38);
// Position of the oval and orientation of the text in the two lanes.
// Digits use the 40 km/h tag, not automated recognition or a new rule.
for (const [u, q] of [
  [75, -1.47],
  [105.6, -1.47],
  [209.7, 1.58],
]) {
  const direction = Math.sign(q);
  forty((x, y, X, Y, w = 0.088) =>
    line(
      upperPoint(u - y * direction, q + x * direction),
      upperPoint(u - Y * direction, q + X * direction),
      w,
    ),
  );
}
// Paint the crossings directly in the road material. The rest of the
// markings keep their geometry, including the continuation into Harald.
export const upperLines = upperStrokes.slice();
// The northern crossing is observed paint only. Use a single local
// tangent across the southern node, including both sides of the bend.
export const upperCrossings = [
  { u: 43.8, half: 2.77, stripes: plan.zebra[0].map((q) => [q + 0.35, 0.49]) },
  { u: upperZebra, half: 2, stripes: plan.southPaint },
];
for (const { u, half, stripes } of upperCrossings) {
  const mid = upperPoint(u);
  for (const [q, width] of stripes) {
    const offset = (l: number) => ({
      x: mid.x + l * Math.cos(mid.yaw) - q * Math.sin(mid.yaw),
      z: mid.z + l * Math.sin(mid.yaw) + q * Math.cos(mid.yaw),
    });
    line(offset(-half), offset(half), width);
  }
}
export function acrossUpper(fraction: number) {
  const p = upperPoint(upperZebra, (fraction - 0.5) * 12.8);
  return { ...p, yaw: p.yaw + Math.PI / 2, distanceWalked: fraction * 12.8 };
}
const marked = indexPaint(upperStrokes),
  cover = coverage(upperStrokes);
export const upperPaint = (p: Point) =>
  marked(p.x - upperOrigin.x, p.z - upperOrigin.z);
export const upperArea = (p: Point, yaw: number, tread: number, scale = 1) =>
  cover(p.x - upperOrigin.x, p.z - upperOrigin.z, yaw, tread, 0, scale);
export function upperLip(u: number, r: number) {
  return 3.12 + (plan.curbs[r > 0 ? 1 : 0] - 3.12) * taper(u);
}
export function upperHeight(u: number) {
  const d = Math.min(Math.abs(u - 43.8) - 2.94, Math.abs(u - upperZebra) - 2.2);
  return 0.02 + 0.124 * blend(d / 1.05);
}
// Same crossfall on the paving as in the visual mesh. The drooped strip
// returns to the top of the walk behind the first 1.30 m of tactile slabs.
export function pavingLevel(u: number, d: number) {
  const h = upperHeight(u);
  if (d <= 0.205) return h;
  if (d <= 1.3) return h - 0.004 - (0.005 * (d - 0.205)) / 1.095;
  return h - 0.009 + (0.124 - h + 0.009) * Math.min(1, (d - 1.3) / 1.7);
}
// The last 14.34 m share the junction pavement. Keep the full
// surveyed trajectory and its markings on the northern approach.
export const upperJoin = 258;
const panelCount = Math.ceil(upperJoin / 0.46);
export const upperPanels = Array.from(
  { length: panelCount + 1 },
  (_, i) => (i * upperJoin) / panelCount,
);
export const upperEdges = [-1, 1].flatMap((sign) =>
  upperPanels
    .slice(1)
    .map((u, i) => {
      const start = upperPanels[i],
        a = upperPoint(start, sign * upperLip(start, sign)),
        b = upperPoint(u, sign * upperLip(u, sign));
      const length = Math.hypot(b.x - a.x, b.z - a.z),
        tx = (b.x - a.x) / length,
        tz = (b.z - a.z) / length;
      return {
        x: a.x,
        z: a.z,
        tx,
        tz,
        nx: sign * tz,
        nz: -sign * tx,
        length,
        height: upperHeight((start + u) * 0.5),
      };
    })
    .filter((row) => row.height > 0.072),
);
export function upperRamp(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  if (Math.abs(p.z - 11377) > 7 && Math.abs(p.z - 11581) > 7) return;
  const { u, q, yaw: dir } = upperFrame(p);
  const d = Math.abs(q) - upperLip(u, q);
  if (d < -0.25 || d > 3.5) return;
  const height = (x: number, v: number) => {
    const m = Math.min(
      Math.abs(x - 43.8) - 2.94,
      Math.abs(x - upperZebra) - 2.2,
    );
    return (
      pavingLevel(x, v) *
      blend((v + 0.23) / 0.33) *
      (1 - blend((v - 3) / 0.5)) *
      (1 - blend((m - 1.05) / 0.7))
    );
  };
  const h = height(u, d);
  if (!h) return;
  const du = (height(u + 0.08, d) - height(u - 0.08, d)) / 0.16;
  const dq =
    (Math.sign(q) * (height(u, d + 0.08) - height(u, d - 0.08))) / 0.16;
  const c = Math.cos(yaw - dir),
    s = Math.sin(yaw - dir);
  patch.rise = h;
  patch.height += h;
  patch.grade = du * c + dq * s;
  patch.bank = dq * c - du * s;
  const a = pavingArea(d, yaw + steer - dir, tread, scale);
  if (a > 0) patch.pavingShare = a;
  if (d > 0) patch.material = "paving";
}
