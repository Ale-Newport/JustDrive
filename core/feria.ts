import survey from "./feria-walk.json";
import { coverage } from "./paint-area.ts";
import { support, type Patch } from "./surface.ts";
import plan from "./feria.json";
import { indexPaint, type Mark } from "./markings.ts";
import type { Point, Pose } from "./network.ts";

export const feria = plan;
export const feriaRing = new Set(plan.ring);
// Radial abscissa u increases away from the island. Positive q is the
// outbound side in every arm. The flares and paint noses are estimates.
export const approaches = plan.arms.map((a, i) => ({
  ...a,
  ...survey.arms[i],
  i,
  cos: Math.cos(a.yaw),
  sin: Math.sin(a.yaw),
  end:
    a.origin +
    (i % 2
      ? i === 1
        ? 12
        : 63
      : a.length - Math.round((a.length - 12) / 3) * 3),
  inner: [13, 11.35, 11.5, 14.55][i],
  left: [-7.5, -7, -5.7, -8.6][i],
  right: [6.5, 6.1, 7, 7.6][i],
  nose: [24.9, 25.6, 28, 23][i],
  low: [-3.85, -2.8, -1.4, -0.7][i],
  high: [2.3, 2.95, 3.8, 2.45][i],
}));
export type Approach = (typeof approaches)[number];
export const southernJoin = radial(
  approaches[1],
  approaches[1].end,
  approaches[1].axis,
);
export const feriaArm = (way: number) => approaches.find((a) => a.way === way);
export const feriaZebras = new Map(approaches.map((a) => [a.node, a]));
export function radial(a: Approach, u: number, q: number): Point {
  return {
    x: plan.x + a.cos * u - a.sin * q,
    z: plan.z + a.sin * u + a.cos * q,
  };
}
export function armFrame(a: Approach, p: Point) {
  const x = p.x - plan.x,
    z = p.z - plan.z;
  return { u: a.cos * x + a.sin * z, q: a.cos * z - a.sin * x };
}
export function nearFeria(id: number, p: Point) {
  return (
    Math.abs(p.x - plan.x) < 98 &&
    Math.abs(p.z - plan.z) < 98 &&
    (feriaRing.has(id) || !!feriaArm(id))
  );
}
// Join the generic 3 m road panels at about twelve metres beyond each
// crossing (63 m on the long north arm). A negative edge runs towards us.
export function feriaClip(id: number, p: Point) {
  if (!nearFeria(id, p)) return false;
  if (feriaRing.has(id)) return true;
  const a = feriaArm(id)!;
  return armFrame(a, p).u < a.end;
}
const smooth = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
export function kerb(a: Approach, u: number, sign: number) {
  const lip = sign < 0 ? a.left : a.right;
  const crossing = sign < 0 ? a.first - 0.56 : a.last + 0.56;
  const t = smooth((u - 15) / (a.station - 17.5));
  const k = smooth((u - a.end + 8) / 8);
  const join = a.axis + sign * (a.i === 1 ? 5.33 : 3.12);
  return (lip + (crossing - lip) * t) * (1 - k) + join * k;
}
export function ramp(a: Approach, u: number) {
  return 0.027 + 0.118 * smooth((Math.abs(u - a.station) - openHalf) / 1.08);
}
export function mixPoint(a: Point, b: Point, t: number) {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
export const lip = 15;
export function corner(i: number, t: number, offset = 0) {
  const a = approaches[i],
    b = approaches[(i + 1) % 4];
  const u = [11.75, 11.85, 9.45, 12.52][i] + offset * 0.6;
  const p = radial(a, lip, a.right + offset),
    q = radial(b, lip, b.left - offset);
  const c = radial(a, u, a.right + offset),
    d = radial(b, u, b.left - offset);
  return mixPoint(
    mixPoint(mixPoint(p, c, t), mixPoint(c, d, t), t),
    mixPoint(mixPoint(c, d, t), mixPoint(d, q, t), t),
    t,
  );
}
// Test the same curb polylines as the mesh. The seam at u=15 belongs
// to the fan. Evaluate the four curved corners only near the island.
const outline = approaches.flatMap((a) =>
  Array.from({ length: 17 }, (_, j) => corner(a.i, j / 16)),
);
export function feriaPavement(id: number, p: Point) {
  if (!nearFeria(id, p)) return false;
  for (const a of approaches) {
    const { u, q } = armFrame(a, p);
    if (
      u >= lip &&
      u < a.end &&
      q > kerb(a, u, -1) - 0.08 &&
      q < kerb(a, u, 1) + 0.08
    )
      return true;
  }
  const r = Math.hypot(p.x - plan.x, p.z - plan.z);
  if (r > 18 || r < plan.kerb) return false;
  let inside = false;
  for (let j = 0; j < outline.length; j++) {
    const a = outline[j],
      b = outline[(j + 1) % outline.length];
    if (
      a.z > p.z !== b.z > p.z &&
      p.x < a.x + ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z)
    )
      inside = !inside;
  }
  return inside;
}
export function acrossFeria(node: number | undefined, p: Pose, t: number) {
  const a = node && feriaZebras.get(node);
  if (!a) return;
  const sign = Math.cos(p.yaw - a.yaw) > 0 ? 1 : -1;
  return {
    ...radial(
      a,
      a.station,
      (a.first + a.last) / 2 + sign * (t - 0.5) * (a.last - a.first + 3.1),
    ),
    yaw: a.yaw + (sign * Math.PI) / 2,
    distanceWalked: t * (a.last - a.first + 3.1),
  };
}
type Pair = [number, number];
export const feriaMarks: Mark[] = [];
for (const a of approaches) {
  const pos = ([u, q]: Pair): Pair => {
    const p = radial(a, u, q);
    return [p.x - plan.x, p.z - plan.z];
  };
  const line = (from: Pair, to: Pair, width = 0.14) =>
    feriaMarks.push({ a: pos(from), b: pos(to), width });
  const { inner, nose, low, high, axis, station } = a;
  for (const { start, end, q, width } of a.stripes)
    line([start, q], [end, q], width);
  for (const { side, u, width } of a.bars) {
    const limit = side < 0 ? a.first - 0.28 : a.last + 0.27;
    line([u, axis], [u, limit], width);
  }
  line([station + 2.25, axis], [a.i === 1 ? a.end : station + 7, axis], 0.14);
  if (a.i === 3) {
    for (const [j, { m, b, width }] of survey.diagonals.entries()) {
      const start = j ? 2.14 : 2.53;
      const end = j ? 6.46 : 7.23;
      line([m * start + b, start], [m * end + b, end], width);
    }
    for (let u = station + 10; u < a.end - 2; u += 6)
      line([u, axis], [u + 2, axis], 0.125);
  }
  const island = survey.islands.find((item) => item.arm === a.i);
  if (island) {
    const border = island.border as Pair[];
    for (const [j, p] of border.entries())
      line(p, border[(j + 1) % border.length], j === 0 ? 0.19 : 0.14);
    for (const { start, end, width } of island.marks)
      line(start as Pair, end as Pair, width);
    if (a.i === 0) line(border.at(-1)!, [station - 2.2, axis]);
    // Painted triangle and yield dashes traced by hand. Keep them clear
    // of the splitter and perpendicular to the corresponding approach.
    const [bar, l, r, tip]: Pair[] =
      a.i === 0
        ? [
            [12.49, -7.2],
            [15.37, -5.51],
            [15.37, -4.47],
            [18.45, -4.59],
          ]
        : [
            [13.84, -7.98],
            [16.51, -4.41],
            [16.37, -3.28],
            [19.65, -3.03],
          ];
    const count = a.i === 0 ? 4 : 6;
    for (let i = 0; i < count; i++) {
      const point = (k: number): Pair => [
        bar[0] + (border[0][0] - bar[0]) * k,
        bar[1] + (border[0][1] - bar[1]) * k,
      ];
      line(point(i / count), point((i + 0.55) / count), 0.39);
    }
    line(l, r, 0.39);
    line(l, tip, 0.16);
    line(r, tip, 0.16);
    continue;
  }
  const edge = (q: number, t: number): Pair => [
    inner + (nose - inner) * t,
    q + (axis - q) * t,
  ];
  line([inner, low], [nose, axis]);
  line([inner, high], [nose, axis]);
  line([inner, low], [inner, high], 0.22);
  line([nose, axis], [station - 2.2, axis]);
  for (let j = 0; j < 5; j++) {
    const t = 0.05 + 0.176 * j;
    line(edge(low, t + 0.13 * (1 - t)), edge(high, t), 0.48);
  }
  const begin = a.left + 0.29;
  for (let q = begin; q < low - 0.28; q += 0.94)
    line([inner, q], [inner, Math.min(low, q + 0.52)], 0.31);
  const y = (low + begin) / 2;
  const tip: Pair = [inner + 6.6, y + 0.87],
    l: Pair = [inner + 2.95, y - 0.71],
    r: Pair = [inner + 2.95, y + 0.82];
  line(tip, l, 0.18);
  line(tip, r, 0.18);
  line(l, r, 0.28);
}
const painted = indexPaint(feriaMarks);
export function feriaPaint(p: Point) {
  return painted(p.x - plan.x, p.z - plan.z);
}

const covered = coverage(feriaMarks);
export function feriaArea(p: Point, yaw: number, tread: number, scale = 1) {
  return covered(p.x - plan.x, p.z - plan.z, yaw, tread, 0, scale);
}

// The render mesh and collision tests share the four break points of
// each ramp. Sample its profile in the wheel frame, including steering.
export const openHalf = 1.96;
export function feriaRamp(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  for (const a of approaches) {
    const { u, q } = armFrame(a, p);
    if (Math.abs(u - a.station) > 3.94) continue;
    const side = q < a.axis ? -1 : 1;
    const edge = (x: number) => side * kerb(a, x, side);
    const depth = side * q - edge(u);
    if (depth < -0.44 || depth > 5.76) continue;
    // Continue the height into the verge with a gradual blend. Adhesion
    // returns to the underlying surface at the back edge of the paving.
    const fade = (x: number, d: number) =>
      smooth((3.7 - Math.abs(x - a.station)) / 0.66) * smooth((5.52 - d) / 3);
    const rise = (x: number, y: number) => {
      const d = side * y - edge(x);
      const h = ramp(a, x);
      const slab = h - 0.012 * smooth((d - 0.07) / 0.24);
      const top =
        slab + (0.135 - slab) * Math.max(0, Math.min(1, (d - 0.82) / 1.7));
      return fade(x, d) * smooth((d + 0.2) / 0.4) * top;
    };
    support(
      u,
      q,
      yaw - a.yaw,
      patch,
      tread,
      steer,
      scale,
      edge,
      rise,
      fade(u, depth) * smooth((2.62 - depth) / 0.2),
    );
    return;
  }
}

// Polyline colliders for the four flares and curved returns. Endpoints also
// drive tessellation, so the tyres can descend at the same four ramps.
export function walkCuts(a: Approach) {
  const n = Math.ceil((a.end - lip) / 0.86);
  const corners = [-3.04, -2.5, -openHalf, openHalf, 2.5, 3.04].map(
    (x) => x + a.station,
  );
  const grid = Array.from(
    { length: n + 1 },
    (_, j) => lip + ((a.end - lip) * j) / n,
  ).filter((u) => corners.every((v) => Math.abs(u - v) > 0.12));
  return [...grid, ...corners].sort((a, b) => a - b);
}
export const kerbSegments = approaches.flatMap((a) => {
  const segment = (p: Point, q: Point, sg: number, height: number) => {
    const dx = q.x - p.x,
      dz = q.z - p.z,
      l = Math.hypot(dx, dz);
    return {
      x: p.x,
      z: p.z,
      nx: (-sg * dz) / l,
      nz: (sg * dx) / l,
      height,
      length: l,
      tx: dx / l,
      tz: dz / l,
    };
  };
  const bends = Array.from({ length: 16 }, (_, j) =>
    segment(corner(a.i, j / 16), corner(a.i, (j + 1) / 16), 1, 0.145),
  );
  const cuts = walkCuts(a);
  const edge = (u: number, sg: number) => radial(a, u, kerb(a, u, sg));
  const sides = [-1, 1].flatMap((sign) =>
    cuts.slice(1).map((v, j) => {
      const u = cuts[j];
      return segment(
        edge(u, sign),
        edge(v, sign),
        -sign,
        0.5 * (ramp(a, u) + ramp(a, v)),
      );
    }),
  );
  return [...bends, ...sides].filter((s) => s.height > 0.072);
});
