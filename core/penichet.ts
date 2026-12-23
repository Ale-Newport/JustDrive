import survey from "./penichet.json";
import { dobleAxis, dobleFrame, doblePoint } from "./doble-axis.ts";
import { at, frame } from "./light-frame.ts";
import type { Network, Point } from "./network.ts";
import type { Parked } from "./parking.ts";
import type { Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import { support, type Patch } from "./surface.ts";
import { blend, interpolate, ease } from "./profile.ts";
import { terrainGrid } from "./terrain-grid.ts";

export type Pair = [number, number];
const photo = survey.flights[0],
  cross = survey.cross;
const cs = Math.cos(survey.angle),
  sn = Math.sin(survey.angle);
export const penichetAxis = {
  ...doblePoint(cross.u, cross.q),
  yaw: dobleAxis.yaw + survey.angle,
};
export const penichetPoint = (u: number, q: number) => at(u, q, penichetAxis);
export const penichetFrame = (p: Point) => frame(p, penichetAxis);
export const loopPoint = (u: number, q: number): Pair => [
  cross.u + u * cs - q * sn,
  cross.q + u * sn + q * cs,
];
export const penichetRow = {
  node: cross.node,
  u: photo.run[0],
  lo: photo.run[0] - photo.run[1] / 2,
  hi: photo.run[0] + photo.run[1] / 2,
  stripes: photo.bands.map((b) => ({ q: b![0], width: b![1] })),
};
export const penichetStop = survey.stop.node;
export const nearPenichet = (p: Point) =>
  Math.abs(p.x - 46328) < 65 && Math.abs(p.z - 10230) < 79;
export const penichetWay = (way: number) => survey.ways.includes(way);
export function penichetSetback(edge: number) {
  const [u, w] = photo.bars[edge > 0 ? 1 : 0];
  return Math.abs(u) + w / 2;
}
export function penichetTrim(i: number, length: number) {
  if (
    (i >= 56602 && i <= 56606) ||
    i === 56638 ||
    i === 56639 ||
    i === 188647 ||
    i === 56745
  )
    return { start: 0, end: 0 };
  if (i === 56637 || i === 56744)
    return { start: 0, end: length - (i === 56637 ? 21 : 20) };
}
const centre = photoCentre();
function photoCentre() {
  const points = survey.centre;
  const knots = points.map(([u, q], i) => {
    const left = points[Math.max(0, i - 1)],
      right = points[Math.min(i + 1, points.length - 1)];
    return [u, q, (right[1] - left[1]) / (right[0] - left[0])];
  });
  knots.push([507.188, 27.053, 0.106]);
  return knots;
}
export const penichetLine = (u: number) => interpolate(centre, u);
// Use the measured axis of the paint. Keep the two guides centred in
// their half of the carriageway, then meet the north continuation.
export function penichetLane(u: number, dir: number) {
  const offset = (v: number) => {
    const t = ease(v, 473, 507.188);
    const spacing = blend(
      dir > 0 ? 1.86 - 0.18 * ease(v, 469, 482) : 1.88,
      1.56,
      t,
    );
    return penichetLine(v) + dir * spacing;
  };
  const p = doblePoint(u, offset(u));
  p.yaw +=
    Math.atan((offset(u + 0.05) - offset(u - 0.05)) * 10) +
    (dir < 0 ? Math.PI : 0);
  return p;
}
export const westLip = -4.61,
  eastLip = 5.81;
export const penichetMid = (westLip + eastLip) * 0.5,
  penichetHalf = (eastLip - westLip) * 0.5;
export function penichetSlab(u: number, d: number) {
  const depth = blend(
    0.017,
    0.126,
    ease(Math.abs(u - penichetRow.u), 1.85, 3.35),
  );
  return blend(depth, 0.146, ease(d, 0, 1.67));
}
// The outlines are interpreted from the three flights, with interpolated
// kerbs under cars and balconies. Each break is an open road section.
// Winding in the u,q plane is positive. Each normal points into the road.
export const outlines: Pair[][] = [
  [
    [415.7, 1.8],
    [418.55, 1.36],
    [419.9, 1.05],
    [420.64, 0.52],
    [421.05, -0.36],
    [421.21, -1.47],
    [421.16, -3.2],
    [420.89, -4.47],
    [421.657, -7.039],
  ],
  [
    [426.035, -11.485],
    [432, -8.07],
    [440.56, -0.41],
    [442.41, 0.84],
    [444.44, 1.72],
    [450.6, 3.51],
    [457.4, 5.62],
    [465.12, 8.15],
    loopPoint(-12, westLip),
    loopPoint(11.9, westLip),
    [497.2, 19.36],
    [502, 21.94],
    [507.518, 23.951],
  ],
  [
    [506.859, 30.156],
    [500, 29.03],
    [495, 29.28],
    loopPoint(14.68, eastLip),
    loopPoint(-3.59, eastLip),
    loopPoint(-4.11, 5.99),
    loopPoint(-4.26, 6.53),
    [475.41, 25.83],
    [477.31, 28.26],
    [481.767, 31.823],
  ],
  [
    [479.148, 34.713],
    [469.36, 27.77],
    [468.12, 29.6],
    [467.28, 30.17],
    [456.39, 21.04],
    [457.88, 19.41],
    [452.9, 16.31],
    [449.6, 14.61],
    [444.37, 13.43],
    [441.37, 13.83],
    [440.5, 15],
    [439.2, 17.1],
    [433, 24.78],
    [429, 30.29],
    [425.46, 27.86],
    [417.509, 32.953],
  ],
  [
    [415.196, 30.859],
    [416.75, 26.24],
    [420.97, 19.66],
    [422.76, 16.62],
    [423.31, 14.47],
    [423.3, 12.88],
    [422.91, 11.67],
    [422.29, 10.94],
    [421.29, 10.52],
    [415.7, 10.12],
  ],
];
export const boundary = outlines.flat();
export function onPenichet(u: number, q: number) {
  if (u < 415 || u > 508 || q < -12 || q > 35) return false;
  let inside = false;
  for (let j = 0, k = boundary.length - 1; j < boundary.length; k = j++) {
    const [x, y] = boundary[j],
      [X, Y] = boundary[k];
    if (x > u !== X > u && q < y + ((u - x) * (Y - y)) / (X - x))
      inside = !inside;
  }
  return inside;
}
// The dirt parking apron to the west is outside the routed carriageway.
// Cross-sections are interpolated between clear margins in the image.
export const apronEnds = [
  [421, -21, -21],
  [425, -28, -14],
  [430, -36, -10.9],
  [438, -39, -4.24],
  [444, -39, -1.62],
  [451, -38, -4.35],
  [465, -36, -12.1],
  [476, -34, -19.8],
  [482, -31, -26.2],
  [483, -28, -28],
];
export function apronBounds(u: number): Pair {
  const i = apronEnds.findIndex((p) => p[0] >= u);
  if (i <= 0) return [-21, -21];
  const [a, l, r] = apronEnds[i - 1],
    [x, L, R] = apronEnds[i];
  const f = (u - a) / (x - a);
  return [blend(l, L, f), blend(r, R, f)];
}
export const rampEdge = (u: number) => 3.51 + (u - 450.6) * 0.324;
export function apronRamp(u: number, q: number) {
  const station = u + (q - rampEdge(u)) * 0.292;
  return ease(Math.abs(station - 456.87), 3.93, 2.38);
}
export function parkingMaterial(
  u: number,
  q: number,
  patch: Patch,
  tread: number,
) {
  if (u < 421 || u > 483 || q > 7) return;
  const [l, r] = apronBounds(u);
  const share = ease(Math.min(q - l, r - q), -tread / 2, tread / 2);
  if (share > 0) {
    patch.gravelShare = share;
    if (share >= 0.5) patch.material = "gravel";
    patch.height =
      share *
      (0.005 * Math.sin(12 * u + 4 * q) + 0.006 * Math.sin(8 * q - 7 * u));
  }
  if (u > 452 && u < 463) {
    const d = (rampEdge(u) - q) * 0.951;
    if (d >= 0 && d <= 3.48 && apronRamp(u, q) > 0.98) patch.height = 0.012;
  }
}
export const rimHeight = (u: number, q: number, d: number) => {
  const x = (u - cross.u) * cs + (q - cross.q) * sn;
  if (q > 0 && q < 7.7 && u > 452 && u < 461)
    return blend(blend(0.126, 0.146, ease(d, 0, 1.67)), 0.012, apronRamp(u, q));
  return Math.abs(x) < 4.2
    ? penichetSlab(x, d)
    : blend(0.126, 0.146, ease(d, 0, 1.67));
};
export const rims = outlines.map((line) => {
  const sections: Pair[] = [line[0]];
  for (let k = 1; k < line.length; k++) {
    const [u, q] = line[k - 1],
      [x, y] = line[k];
    const n = Math.ceil(Math.hypot(x - u, y - q) / 0.45);
    for (let i = 1; i <= n; i++)
      sections.push([blend(u, x, i / n), blend(q, y, i / n)]);
  }
  return sections;
});
export const penichetKerbs = rims.flatMap((line) =>
  line.slice(1).flatMap(([x, y], j) => {
    const [u, q] = line[j],
      height = rimHeight((u + x) / 2, (q + y) / 2, 0);
    if (height < 0.072) return [];
    const a = doblePoint(u, q),
      b = doblePoint(x, y),
      length = Math.hypot(b.x - a.x, b.z - a.z),
      tx = (b.x - a.x) / length,
      tz = (b.z - a.z) / length;
    return [{ x: a.x, z: a.z, tx, tz, nx: -tz, nz: tx, length, height }];
  }),
);
export const penichetMarks: Mark[] = [];
function line(a: Pair, b: Pair, width = 0.124) {
  penichetMarks.push({ a, b, width });
}
for (const { q, width } of penichetRow.stripes)
  line(loopPoint(penichetRow.lo, q), loopPoint(penichetRow.hi, q), width);
for (const [i, [u, w]] of photo.bars.entries())
  line(loopPoint(u, 0.39), loopPoint(u, i ? 4.25 : -4.24), w);
function stripe(start: number, end: number, width = 0.167) {
  for (let u = start; u < end; u += 1.3) {
    const v = Math.min(end, u + 1.3);
    line([u, penichetLine(u)], [v, penichetLine(v)], width);
  }
}
for (const [a, b] of [
  [410.05, 422.44],
  [434.93, 454.47],
  [460.88, 464.61],
  [472.64, 476.47],
  [484.46, 506.93],
])
  stripe(a, b);
for (const [a, b] of [
  [423.43, 434.7],
  [454.92, 460.6],
  [465.27, 472.6],
])
  for (let u = a; u < b; u += 2.05) stripe(u, Math.min(u + 1.08, b), 0.14);
// Approach bar, the fork and lane arrows. The numerals inside the
// worn oval are indistinct, so the mesh only includes the outline.
line([422.71, 11.08], [438.59, 13.01], 0.36);
function symbol(u: number, q: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return (x: number, y: number): Pair => [u + x * c - y * s, q + x * s + y * c];
}
function arrow(u: number, q: number, angle: number, l = 4.3) {
  const f = symbol(u, q, angle);
  line(f(-l, 0), f(-0.22, 0), 0.205);
  for (let i = 0; i < 10; i++)
    line(f(-0.172 * i, 0), f(-0.172 * (i + 1), 0), 0.106 + 0.081 * i);
}
for (const [u, q, a] of [
  [416.83, 4.52, Math.PI + 0.034],
  [417.11, 8.53, 0.036],
  [449.15, 7.28, Math.PI + 0.25],
  [431.65, -4.12, -2.36],
  [435.72, -0.06, -2.36],
])
  arrow(u, q, a);
const fork = symbol(429.2, 17.04, -0.83);
line(fork(-3.41, 0), fork(-0.99, 0), 0.206);
for (const s of [-1, 1]) {
  line(fork(-1.03, 0), fork(-0.18, s * 0.69), 0.23);
  line(fork(-0.18, s * 0.69), fork(0.59, s * 0.69), 0.23);
  line(fork(0.62, s * 0.69), fork(0.13, s * 0.36), 0.17);
  line(fork(0.62, s * 0.69), fork(0.13, s * 1.04), 0.17);
}
const oval = symbol(436.49, 10.21, 0.147);
for (let j = 0; j < 28; j++) {
  const p = (n: number) =>
    oval(
      1.59 * Math.cos((n * Math.PI) / 14),
      0.927 * Math.sin((n * Math.PI) / 14),
    );
  line(p(j), p(j + 1), 0.213);
}
for (const u of [6.82, 7.89])
  for (const s of [-1, 1]) line(oval(u, 0), oval(u - 0.53, 1.25 * s), 0.203);
for (const y of [-0.54, 0.54])
  for (let i = 0; i < 14; i++) {
    const p = (k: number) =>
      oval(
        3.84 + 0.37 * Math.cos((k * Math.PI) / 7),
        y + 0.3 * Math.sin((k * Math.PI) / 7),
      );
    line(p(i), p(i + 1), 0.101);
  }
line(oval(3.84, -0.54), oval(4.49, -0.13), 0.125);
line(oval(4.49, -0.13), oval(3.84, 0.54), 0.125);
line(oval(3.84, 0.54), oval(3.67, -0.12), 0.125);
line(oval(3.67, -0.12), oval(4.49, -0.13), 0.125);
line(oval(4.48, -0.13), oval(4.45, -0.57), 0.121);
line(oval(3.67, -0.12), oval(3.26, -0.1), 0.11);
line([422.66, -3.35], [425.84, -0.22], 0.137);
line([427.33, 1.22], [432.33, 5.96], 0.137);
// Parallel and perpendicular parking. Occupancy is illustrative.
export const penichetCars: Parked[] = [];
function parked(u: number, q: number, a: number, index: number) {
  const p = doblePoint(u, q);
  penichetCars.push({ ...p, yaw: p.yaw + a, index });
}
for (let j = 0; j < 2; j++) {
  const p = loopPoint(6.8 + j * 5.33, 4.53);
  parked(p[0], p[1], survey.angle, (j + 2) % 4);
}
for (const [u, q, a, i] of [
  [428.14, 27.5, 0.68, 0],
  [431.23, 23.36, 0.67, 0],
  [432.83, 21.32, 0.69, 2],
  [434.41, 19.31, 0.68 + Math.PI, 0],
  [459.17, 20.13, -0.87, 2],
  [461.12, 21.82, -0.86 + Math.PI, 0],
  [465.1, 25.11, -0.86, 0],
])
  parked(u, q, a, i);
// Scattered rows on the gravel apron and by the palms. Vehicle models,
// orientation and occupation at runtime are illustrative.
export const westCars: Parked[] = [];
for (const [u, q, a, i] of [
  [472.93, -33.16, 0.77, 0],
  [469.6, -27.69, 0.67 + Math.PI, 0],
  [457.47, -32.18, 0.79, 2],
  [454.73, -30.09, 0.73, 0],
  [453.2, -27.37, 0.78 + Math.PI, 2],
  [450.68, -25.4, 0.69, 0],
  [448.27, -23.69, 0.89, 0],
  [439.22, -32.67, 0.88, 2],
  [435.69, -28.39, 0.8, 0],
  [433.78, -26.42, 0.84, 0],
  [425.13, -23.35, 0.8, 0],
  [426.73, -16.68, 0.78, 0],
  [439.78, -13.71, 0.78, 0],
  [437.57, -11.52, 0.83 + Math.PI, 2],
  [456.61, -14.76, 0.76, 0],
  [449.62, -6.9, 0.7, 0],
  [445.29, -4.97, 1.45, 0],
  [485.76, -7.79, 0.61, 0],
  [478.05, -2.05, 0.44, 0],
  [475.24, -0.39, 0.49, 0],
]) {
  const p = doblePoint(u, q);
  westCars.push({ ...p, yaw: p.yaw + a, index: i });
}
const ink = coverage(penichetMarks);
export function penichetContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  const { u, q } = dobleFrame(p);
  if (q < 7) parkingMaterial(u, q, patch, tread);
  if (u < 410 || u > 508 || q < -12 || q > 35) return;
  const share = ink(u, q, yaw - dobleAxis.yaw + steer, tread, 0, scale);
  if (share > 0) {
    patch.paintShare = share;
    patch.height = 0.001 * share;
    if (share >= 0.5) patch.material = "paint";
  }
  const { u: x, q: y } = penichetFrame(p);
  if (Math.abs(x - penichetRow.u) > 4.1) return;
  const side = y < penichetMid ? -1 : 1,
    edge = side < 0 ? -westLip : eastLip;
  const d = side * y - edge;
  if (d < -0.21 || d > 2.42) return;
  const fade = (a: number, b: number) =>
    ease(Math.abs(a - penichetRow.u), 4.09, 3.35) * ease(b, 2.4, 1.94);
  support(
    x,
    y,
    yaw - penichetAxis.yaw,
    patch,
    tread,
    steer,
    scale,
    () => edge,
    (a, b) => {
      const depth = side * b - edge;
      return (
        penichetSlab(a, depth) * ease(depth, -0.195, 0.195) * fade(a, depth)
      );
    },
    fade(x, d),
    side,
  );
}
const terrain = terrainGrid(doblePoint, 395, -30, 28, 18);
export function penichetHeight(net: Network, u: number, q: number, h: number) {
  if (u <= 406 || u >= 508 || q <= -17 || q >= 40) return h;
  const t =
    ease(u, 406, 422) * ease(u, 508, 493) * ease(q, -17, -8) * ease(q, 40, 28);
  return blend(h, terrain(net, u, q), t);
}
