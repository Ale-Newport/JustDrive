import { indexPaint } from "./markings.ts";
import { archAxis } from "./archivero.ts";
import { profesorHeight } from "./profesor-grade.ts";
import survey from "./gregorio.json";
import type { Network, Point } from "./network.ts";
import type { Mark } from "./markings.ts";
import type { Patch } from "./surface.ts";
import { at, frame } from "./light-frame.ts";
import { albahacaSlab, rampSupport } from "./albahaca-norte.ts";
import { coverage } from "./paint-area.ts";
import { blend, ease, interpolate } from "./profile.ts";

type Pair = [number, number];
export const gregorio = survey.flights[0];
export const gregorioWays = new Set([
  1327239083, 1325863157, 1326103772, 31538772, 1326103771, 1325863156,
  1327239089, 1325863155,
]);
const rad = Math.PI / 180;
export const nearGregorio = (p: Point) =>
  Math.abs(p.x - gregorio.x) < 69 && Math.abs(p.z - gregorio.z) < 69;
export const gregorioPoint = (x: number, z: number) => ({
  x: gregorio.x + x,
  z: gregorio.z + z,
});
const local = (p: Point): Pair => [p.x - gregorio.x, p.z - gregorio.z];
const polar = (a: number, r: number): Pair => [
  Math.cos(a) * r,
  Math.sin(a) * r,
];
export const gregorioPosition = (a: number, r = 35.55) => ({
  ...gregorioPoint(...polar(a, r)),
  yaw: a - Math.PI / 2,
});
export function gregorioLanePoint(a: Point, b: Point, t: number) {
  const angle = (p: Point) => Math.atan2(p.z - gregorio.z, p.x - gregorio.x);
  const start = angle(a),
    delta = angle(b) - start;
  return gregorioPosition(
    start + t * Math.atan2(Math.sin(delta), Math.cos(delta)),
  );
}

// One cyclic Hermite spline for the grade and one for the crossfall.
// Bound the latter before interpolation, without a change of slope at north.
const levels = new WeakMap<Network, number[][][]>();
function profile(net: Network) {
  const n = 96;
  const rows = Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    const h = (r: number) =>
      net.groundHeight(
        gregorio.x + Math.cos(a) * r,
        gregorio.z + Math.sin(a) * r,
      );
    return [h(30.5), (h(35) - h(26)) / 9];
  });
  return [0, 1].map((k) => {
    let values = rows.map((row) => row[k]);
    const read = (i: number) => values[(i + n) % n];
    for (let j = 0; j < 4; j++)
      values = values.map(
        (h, i) =>
          (read(i - 2) +
            4 * read(i - 1) +
            6 * h +
            4 * read(i + 1) +
            read(i + 2)) /
          16,
      );
    if (k) values = values.map((v) => Math.max(-0.019, Math.min(0.019, v)));
    return Array.from({ length: n + 1 }, (_, i) => [
      i,
      read(i),
      (read(i + 1) - read(i - 1)) / 2,
    ]);
  });
}
export function gregorioHeight(net: Network, x: number, z: number, h: number) {
  const u = x - gregorio.x,
    v = z - gregorio.z,
    r = Math.hypot(u, v);
  const weight = ease(r, 14, 23.5) * ease(r, 55, 37.7);
  if (!weight) return h;
  let p = levels.get(net);
  if (!p) levels.set(net, (p = profile(net)));
  const a = ((Math.atan2(v, u) * 48) / Math.PI + 96) % 96;
  const height = blend(
    h,
    interpolate(p[0], a) + (r - 30.5) * interpolate(p[1], a),
    weight,
  );
  if (u < 9 || v < 4 || r <= 37.5) return height;
  // Continue the approach crossfall through both upper crossings. A radial
  // fade alone introduces a false diagonal step on the descending arm.
  const approach = frame({ x, z }, archAxis);
  const mid = approach.q < -10 ? -21.27 : 1.24;
  const lateral = ease(Math.abs(approach.q - mid), 9.2, 5.1);
  if (!lateral) return height;
  const centre = at(approach.u, mid, archAxis);
  const [dx, dz] = local(centre),
    radius = Math.hypot(dx, dz);
  const angle = ((Math.atan2(dz, dx) * 48) / Math.PI + 96) % 96;
  const onRing =
    interpolate(p[0], angle) + (radius - 30.5) * interpolate(p[1], angle);
  const road = profesorHeight(
    net,
    centre.x,
    centre.z,
    net.groundHeight(centre.x, centre.z),
  );
  const continuation =
    blend(road, onRing, ease(radius, 55, 37.7)) + 0.012 * (approach.q - mid);
  return blend(
    height,
    continuation,
    lateral * ease(r, 37.5, 44) * ease(r, 55, 51),
  );
}

export const gregorioWalks = survey.walks.map(
  ({ node, x, z, yaw, mid, stripes, bars }, i) => {
    const axis = at(0, mid, { x, z, yaw: yaw * rad });
    const sample = (u: number, q: number) => local(at(u, q - mid, axis));
    const marks: Mark[] = stripes.flatMap(({ q, width, parts }) =>
      parts.map(([a, b]) => ({ a: sample(a, q), b: sample(b, q), width })),
    );
    const stops: Mark[] = bars.map(([u, a, b, width]) => ({
      a: sample(u, a),
      b: sample(u, b),
      width,
    }));
    // A negative local key keeps the unmapped Manzanilla zebra separate
    // from PBF node IDs. Estimate the setback only where no bar is visible.
    const setback = bars.length ? -bars[0][0] + bars[0][3] / 2 : 4.15;
    return {
      node: node || -228273,
      setback,
      axis,
      half: i === 6 ? 3.62 : 5.21,
      u: 0,
      marks,
      stops,
    };
  },
);

export const gregorioWalk = (id?: number) =>
  gregorioWalks.find((w) => w.node === id);
export const manzanillaWalk = gregorioWalks[6];
const stripes = indexPaint(gregorioWalks.flatMap((w) => w.marks));
export function gregorioLevel(p: Point, id: number) {
  const w = gregorioWalk(id);
  if (!w) return;
  const { u, q } = frame(p, w.axis),
    d = Math.abs(q) - w.half;
  if (d >= 0) return albahacaSlab(u, d);
  return d > -0.065 || stripes(...local(p)) ? 0.018 : 0.002;
}

// Positive graph edge, cut from its start (+) or end (-), road width,
// and original segment vector. The terminal must meet the general mesh
// exactly even where the OSM heading differs from the zebra.
const seams = [
  [19390, -9, 9.36, -56.5, 83.1],
  [100012, 10, 9.36, 21.4, -30.6],
  [56872, -10, 6.24, 33.2, 22.3],
  [20032, 11, 6.24, -78.3, -54.4],
  [56575, -10, 6.24, 17.6, -83.7],
  [19396, 10, 6.24, -20.8, 102.3],
  [228273, 37, 6.24, -69.8, 96.5],
];
const replaced = new Set([
  20882, 20890, 19391, 19392, 100010, 100011, 20030, 20031, 56873, 56874, 19393,
  19394, 19395, 56576, 56577, 56578,
]);
export function gregorioTrim(edge: number, length: number) {
  if (replaced.has(edge)) return { start: 0, end: 0 };
  const seam = seams.find((row) => row[0] === edge);
  if (seam)
    return seam[1] < 0
      ? { start: 0, end: length + seam[1] }
      : { start: seam[1], end: length };
}
function bank(i: number, side: number) {
  const [, cut, width, dx, dz] = seams[i],
    { axis, half } = gregorioWalks[i];
  const { x, z } = i === 6 ? { x: 45711.8, z: 10299.2 } : survey.walks[i];
  const end = local(
    at(cut, (i === 6 ? -side : side) * width * 0.5, {
      x,
      z,
      yaw: Math.atan2(dz, dx),
    }),
  );
  const direction = i % 2 ? -1 : 1;
  return [
    end,
    ...[
      -4.1, -3.12, -2.77, -2.42, -2.1, -1, 0, 1, 2.1, 2.42, 2.77, 3.12, 4.1,
    ].map((u) => local(at(direction * u, side * half, axis))),
  ];
}
// Shared corners with the upper pavements on Archivero, in local metres.
export const archCorners: Pair[] = [
  [39.78, 10.46],
  [31.9, 21.5],
  [24.5, 29.9],
  [17.42, 35],
];
const [inRight, inLeft, outLeft, outRight] = archCorners;
// Clockwise curb lines. The implicit closing edges are openings, never walls.
const banks: Pair[][] = [
  [
    ...bank(0, -1),
    [18.4, -34.96],
    [18.35, -34.28],
    [18.9, -33.5],
    [24.87, -29.3],
    [25.51, -29.65],
    ...bank(1, -1).reverse(),
  ],
  [
    ...bank(1, 1),
    [33.96, -23.21],
    [33.73, -20.83],
    [34.13, -17.99],
    [36.45, -12.97],
    [38.14, -7.42],
    [38.85, -1.47],
    [38.48, 4.57],
    [38.03, 7.77],
    [38.57, 9.35],
    inRight,
  ],
  [inLeft, outLeft],
  [
    outRight,
    [15.3, 35.14],
    [12.15, 35.84],
    [9.71, 36.57],
    [8.34, 38.35],
    [7.56, 41.1],
    ...bank(4, 1).reverse(),
  ],
  [
    ...bank(4, -1),
    [-3.3, 42.84],
    [-3.96, 40.93],
    [-5.47, 39.58],
    [-10.83, 37.83],
    [-12.56, 37.72],
    [-13.83, 38.78],
    [-14.64, 40.8],
    ...bank(5, -1).reverse(),
  ],
  [
    ...bank(5, 1),
    [-24.66, 35.41],
    [-24.96, 32.02],
    [-26.04, 30.18],
    [-28.46, 27.7],
    [-29.3, 27.99],
    ...bank(6, 1).reverse(),
  ],
  [
    ...bank(6, -1),
    [-35.67, 25.19],
    [-34.82, 23.4],
    [-34.58, 20.13],
    [-35.78, 15.58],
    [-37.91, 9.07],
    [-38.91, 3.47],
    [-38.86, -2.47],
    [-39.43, -6.76],
    [-39.77, -8.19],
    [-40.3, -9.41],
    ...bank(2, 1).reverse(),
  ],
  [
    ...bank(2, -1),
    [-39.13, -20.98],
    [-36.58, -21.05],
    [-33.31, -23.26],
    [-31.67, -26.98],
    [-31.9, -29.03],
    [-32.99, -30.72],
    ...bank(3, -1).reverse(),
  ],
  [
    ...bank(3, 1),
    [-23.69, -36.95],
    [-21.08, -35.59],
    [-18.17, -35.31],
    [-14.71, -36.17],
    [-9.65, -37.94],
    [-3.56, -39.02],
    [2.52, -38.81],
    [5.49, -38.89],
    [8.16, -39.89],
    ...bank(0, 1).reverse(),
  ],
];
export const gregorioIsland = Array.from({ length: 217 }, (_, i) =>
  polar((-(i % 216) * Math.PI) / 108, gregorio.radius),
);
export const gregorioRims = [...banks, gregorioIsland].map((line) => [
  line[0],
  ...line.slice(1).flatMap(([x, z], i) => {
    const [u, v] = line[i],
      n = Math.ceil(Math.hypot(x - u, z - v));
    return Array.from({ length: n }, (_, j): Pair => [
      blend(u, x, (j + 1) / n),
      blend(v, z, (j + 1) / n),
    ]);
  }),
]);
export const gregorioOutline = gregorioRims.slice(0, -1).flat();
export function gregorioPavement(p: Point) {
  if (!nearGregorio(p)) return false;
  const [x, z] = local(p),
    r = Math.hypot(x, z);
  if (r < gregorio.radius) return false;
  if (r < 37.5) return true;
  let inside = false;
  let [u, v] = gregorioOutline.at(-1)!;
  for (const [a, b] of gregorioOutline) {
    if (v > z !== b > z && x < u + ((a - u) * (z - v)) / (b - v))
      inside = !inside;
    u = a;
    v = b;
  }
  return inside;
}
export function gregorioSlab(x: number, z: number, d: number) {
  const p = gregorioPoint(x, z);
  for (const w of gregorioWalks) {
    const { u, q } = frame(p, w.axis);
    if (Math.abs(u) <= 3.13 && Math.abs(Math.abs(q) - w.half) < 0.06)
      return albahacaSlab(u, d);
  }
  return albahacaSlab(5, d);
}
export const gregorioWalls = gregorioRims
  .flatMap((line) =>
    line.slice(1).map(([x, z], i) => {
      const [u, v] = line[i],
        length = Math.hypot(x - u, z - v),
        tx = (x - u) / length,
        tz = (z - v) / length;
      return {
        ...gregorioPoint(u, v),
        length,
        tx,
        tz,
        nx: -tz,
        nz: tx,
        height: gregorioSlab((u + x) / 2, (v + z) / 2, 0),
      };
    }),
  )
  .filter((k) => k.height >= 0.072);

export const gregorioPaint: Mark[] = [];
function line(a: Pair, b: Pair, width = 0.14) {
  gregorioPaint.push({ a, b, width });
}
for (const [lo, hi, r] of gregorio.dividers.flat()) {
  const n = Math.ceil(((hi - lo) * rad * r) / 0.46);
  for (let i = 0; i < n; i++)
    line(
      polar(blend(lo, hi, i / n) * rad, r),
      polar(blend(lo, hi, (i + 1) / n) * rad, r),
      0.15,
    );
}
for (const [x, z, X, Z, width] of survey.give.flat())
  line([x, z], [X, Z], width);
for (const w of gregorioWalks) gregorioPaint.push(...w.marks, ...w.stops);
// Outlined give-way symbols and short guides interpreted on the current flight.
for (const [x, z, u, v] of [
  [10.3, -38.57, 12.11, -41.25],
  [13.62, -37.41, 15.43, -40.11],
  [17.01, -36.31, 18.79, -38.99],
  [-39.91, -16.22, -42.25, -17.75],
  [-40.6, -12.99, -42.99, -14.62],
  [-31.99, 27.52, -33.5, 29.66],
  [38.94, 14.07, 41.01, 15.89],
  [36.67, 17.48, 38.74, 19.29],
  [34.63, 20.36, 36.71, 22.13],
]) {
  const l = Math.hypot(x - u, z - v),
    a = (0.51 * (v - z)) / l,
    b = (0.51 * (x - u)) / l;
  const left: Pair = [x + a, z + b],
    right: Pair = [x - a, z - b];
  line(left, right, 0.32);
  line(right, [u, v], 0.19);
  line([u, v], left, 0.19);
}
const ink = coverage(gregorioPaint);
export function gregorioContact(
  point: Point,
  yaw: number,
  patch: Patch,
  tread = 0.196,
  steer = 0,
  scale = 1,
) {
  const [x, z] = local(point);
  if (Math.hypot(x, z) > 40) {
    for (const w of gregorioWalks) {
      if (
        Math.abs(point.x - w.axis.x) > 10 ||
        Math.abs(point.z - w.axis.z) > 10
      )
        continue;
      const { u, q } = frame(point, w.axis);
      rampSupport(u, q, w.half, yaw - w.axis.yaw, patch, tread, steer, scale);
    }
  }
  const share = ink(x, z, yaw + steer, tread, 0, scale);
  if (!share) return;
  patch.paintShare = Math.max(patch.paintShare ?? 0, share);
  patch.height = (patch.rise ?? 0) + 0.001 * patch.paintShare;
  if (patch.paintShare >= 0.5) patch.material = "paint";
}
