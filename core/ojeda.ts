import type { Network, Point } from "./network.ts";
import type { Patch } from "./surface.ts";
import type { Mark } from "./markings.ts";
import { indexPaint } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import { at, frame } from "./light-frame.ts";
import { juanBand, juanPoint, juanRoads } from "./juan-carlos.ts";
import { ease, blend, interpolate, groundProfile } from "./profile.ts";
import { roundGrade } from "./round-grade.ts";
import { albahacaSlab, rampSupport } from "./albahaca-norte.ts";
import survey from "./ojeda.json";

type Pair = [number, number];
const rad = Math.PI / 180;
export const ojeda = survey.flights[0];
export const ojedaWays = new Set([
  30567458, 1325863158, 1325863159, 1325863160, 1327124567, 1327239090,
]);
export const nearOjeda = (p: Point) =>
  Math.abs(p.x - ojeda.x) < 70 && Math.abs(p.z - ojeda.z) < 81;
export const ojedaPoint = (x: number, z: number) => ({
  x: ojeda.x + x,
  z: ojeda.z + z,
});
const local = (p: Point): Pair => [p.x - ojeda.x, p.z - ojeda.z];
const polar = (a: number, r: number): Pair => [
  r * Math.cos(a),
  r * Math.sin(a),
];
export const ojedaPosition = (a: number, r = 31.86) => ({
  ...ojedaPoint(...polar(a, r)),
  yaw: a - Math.PI / 2,
});
export function ojedaLanePoint(a: Point, b: Point, t: number) {
  const angle = (p: Point) => Math.atan2(p.z - ojeda.z, p.x - ojeda.x);
  const start = angle(a),
    delta = angle(b) - start;
  return ojedaPosition(
    start + t * Math.atan2(Math.sin(delta), Math.cos(delta)),
  );
}

export const ojedaWalks = survey.walks.map(
  ({ node, x, z, yaw, mid, offset, bars, stripes, tactile }, i) => {
    const axis = at(offset, mid, { x, z, yaw: yaw * rad });
    const sample = (u: number, q: number) =>
      local(at(u - offset, q - mid, axis));
    const marks: Mark[] = stripes.flatMap(({ q, width, parts }) =>
      parts.map(([a, b]) => ({ a: sample(a, q), b: sample(b, q), width })),
    );
    const stops: Mark[] = bars.map(([u, a, b, width]) => ({
      a: sample(u, a),
      b: sample(u, b),
      width,
    }));
    const half = [5.18, 5.2, 3.23, 5.24, 5.46, 3.15][i];
    const setback = bars.length ? -bars[0][0] + bars[0][3] / 2 : 4.6;
    const direction = i === 1 || i === 4 ? -1 : 1;
    return {
      node,
      axis,
      half,
      marks,
      stops,
      setback,
      u: 0,
      tactile,
      direction,
    };
  },
);
export const ojedaWalk = (node?: number) =>
  ojedaWalks.find((w) => w.node === node);
const zebra = indexPaint(ojedaWalks.flatMap((w) => w.marks));
export function ojedaLevel(p: Point, node: number) {
  const w = ojedaWalk(node);
  if (!w) return;
  const { u, q } = frame(p, w.axis),
    d = Math.abs(q) - w.half;
  if (d >= 0) return albahacaSlab(u, d);
  return d > -0.065 || zebra(...local(p)) ? 0.018 : 0.002;
}

// Limit crossfall on the circulatory lanes. Blend each approach along
// its own centreline before handing the grade back to the terrain grid.
const levels = roundGrade(ojeda, 27.85, 5);
const approaches = ojedaWalks.map(({ axis, half, direction }) => ({
  axis,
  half,
  direction,
  profile: groundProfile<Network>(-20, 35, (s) => at(-direction * s, 0, axis)),
}));
export function ojedaHeight(net: Network, x: number, z: number, base: number) {
  const u = x - ojeda.x,
    v = z - ojeda.z,
    r = Math.hypot(u, v);
  if (r >= 74 || r <= 10) return base;
  const ring = (x: number, z: number, r: number) => {
    const p = levels(net),
      a = ((Math.atan2(z, x) * 48) / Math.PI + 96) % 96;
    return interpolate(p[0], a) + (r - 27.85) * interpolate(p[1], a);
  };
  const surface = blend(
    base,
    ring(u, v, r),
    ease(r, 10, 20.8) * ease(r, 56, 34),
  );
  if (r <= 34) return surface;
  for (const { axis, half, direction, profile } of approaches) {
    const { u: s, q } = frame({ x, z }, axis);
    const d = -direction * s;
    if (d < -20 || d > 35 || Math.abs(q) >= half + 3.1) continue;
    const weight =
      ease(Math.abs(q), half + 3.1, half - 0.1) *
      ease(r, 34, 41) *
      ease(r, 74, 55) *
      ease(d, -20, -16) *
      ease(d, 35, 29);
    if (!weight) continue;
    const [cx, cz] = local(at(s, 0, axis)),
      cr = Math.hypot(cx, cz);
    const link = blend(
      interpolate(profile(net), d),
      ring(cx, cz, cr),
      ease(cr, 56, 34),
    );
    return blend(surface, link - 0.014 * q, weight);
  }
  return surface;
}

// Signed trims are measured from the crossing node on the unmodified
// graph. The southbound road rejoins the ordinary mesh before Camelia.
const seams = [
  [100016, -16, 9.36, 9.8, -14.3],
  [19386, 42, 9.36, -37.7, 54.4],
  [159649, -16, 6.24, 19.8, 13.8],
  [19377, -16, 9.36, -61.4, 63.7],
  [69270, 16, 9.36, 62.3, -63.2],
  [57016, -16, 6.24, -32.5, -19.3],
];
const replaced = new Set([
  100015, 100016, 100017, 19385, 159650, 19378, 19379, 69268, 69269, 57017,
]);
export function ojedaTrim(i: number, length: number) {
  if (replaced.has(i)) return { start: 0, end: 0 };
  if (i === 195099) return { start: 6.5, end: length };
  const s = seams.find((row) => row[0] === i);
  if (s)
    return s[1] < 0
      ? { start: 0, end: length + s[1] }
      : { start: s[1], end: length };
}
const bank = (i: number, side: number) => {
  const [, cut, width, dx, dz] = seams[i],
    { axis, half, direction } = ojedaWalks[i];
  const { x, z } = survey.walks[i];
  const edge = local(
    at(cut, direction * side * width * 0.5, { x, z, yaw: Math.atan2(dz, dx) }),
  );
  const points = [
    -4.16, -3.12, -2.77, -2.42, -2.1, -1, 0, 1, 2.1, 2.42, 2.77, 3.12, 4.16,
  ].map((u) => local(at(direction * u, direction * side * half, axis)));
  if (i === 0) {
    const road = juanRoads[1],
      s = road.to,
      { mid, half: h } = juanBand(road, s);
    const start = local(juanPoint(road, s, mid + h * side));
    if (side < 0) return [start, edge, ...points];
    // The side road at Las Ramblas splits this bank in two.
    const lip: Pair = [-19.04, 53.27];
    return [lip, ...points];
  }
  return [edge, ...points];
};
// Joint positions and the two pale breaks are interpreted on MA.
export const ojedaBeds = [
  13, 52.4, 97, 119.4, 125.3, 146.5, 194.8, 244.1, 288, 312.4, 318, 337, 373,
];
export const ojedaLights: Pair[] = [
  [-36.44, 5.48],
  [-35.24, -11.22],
  [-31.4, -24.46],
  [-11.3, -34.24],
  [7.82, -35.28],
  [25.4, -27.1],
  [36.79, -13.02],
  [35.74, 5.69],
  [30.07, 20.44],
  [17.31, 31.82],
  [2.35, 36.64],
  [-20.96, 30.29],
  [-31.82, 18.64],
];
const outer = ojeda.outer[2].radius;
const arc = (a: number, b: number) =>
  Array.from({ length: Math.ceil(b - a) + 1 }, (_, i) =>
    polar((a + ((b - a) * i) / Math.ceil(b - a)) * rad, outer),
  );
const garage = (side: number) =>
  local(
    at(6.5, side * 1.95, {
      x: 45910.3,
      z: 10046.8,
      yaw: Math.atan2(8.3, 21.7),
    }),
  );
const banks: Pair[][] = [
  [
    ...bank(0, -1),
    [-16.35, 31.72],
    [-16.25, 31.17],
    [-16.57, 30.77],
    [-19.8, 28.76],
    [-22.97, 26.61],
    [-23.44, 26.73],
    ...bank(1, 1).reverse(),
  ],
  [
    ...bank(1, -1),
    [-31.15, 20.62],
    [-30.49, 18.95],
    [-30.29, 17.29],
    ...arc(152, 209),
    [-28.68, -18.96],
    [-28.19, -21.08],
    [-28.33, -22.87],
    [-28.87, -24.8],
    ...bank(2, 1).reverse(),
  ],
  [
    ...bank(2, -1),
    [-23.94, -29.97],
    [-22.62, -29.15],
    [-21.08, -28.76],
    [-19.51, -28.83],
    ...arc(239, 282),
    [8.51, -33.5],
    [10.48, -34.07],
    [13.46, -35.52],
    ...bank(3, 1).reverse(),
  ],
  [
    ...bank(3, -1),
    [22.09, -28.67],
    [22.08, -28.33],
    [26.91, -23.53],
    [27.58, -23.47],
    ...bank(4, 1).reverse(),
  ],
  [
    ...bank(4, -1),
    [35.41, -15.43],
    [34.55, -13.68],
    [34.11, -11.89],
    [33.48, -7.03],
    ...arc(349, 373),
    [34.54, 9.55],
    [35.21, 11.38],
    [36.46, 12.81],
    ...bank(5, 1).reverse(),
  ],
  [
    ...bank(5, -1),
    [34.51, 18.91],
    [32.18, 18.18],
    [30.21, 18.28],
    [28.51, 19.06],
    ...arc(35, 90),
    [-1.85, 34.49],
    [-4.18, 35.65],
    [-6.77, 37.54],
    ...bank(0, 1).reverse(),
    [-19.21, 53.94],
    [-19.08, 54.53],
    garage(-1),
  ],
  [
    garage(1),
    [-21.86, 58.67],
    [-23.45, 59.86],
    local(juanPoint(juanRoads[1], 94, 4.68)),
  ],
];
export const ojedaIsland = Array.from({ length: 217 }, (_, i) =>
  polar((-(i % 216) * Math.PI) / 108, ojeda.radius),
);
export const ojedaRims = [...banks, ojedaIsland].map((line) => [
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
export const ojedaOutline = ojedaRims.slice(0, -1).flat();
export function ojedaPavement(p: Point) {
  if (!nearOjeda(p)) return false;
  const [x, z] = local(p),
    r = Math.hypot(x, z);
  if (r < ojeda.radius) return false;
  if (r < 33.9) return true;
  let inside = false;
  let [u, v] = ojedaOutline.at(-1)!;
  for (const [a, b] of ojedaOutline) {
    if (v > z !== b > z && x < u + ((a - u) * (z - v)) / (b - v))
      inside = !inside;
    u = a;
    v = b;
  }
  return inside;
}
export function ojedaSlab(x: number, z: number, d: number) {
  const p = ojedaPoint(x, z);
  for (const w of ojedaWalks) {
    const { u, q } = frame(p, w.axis);
    if (Math.abs(u) <= 3.13 && Math.abs(Math.abs(q) - w.half) < 0.06)
      return albahacaSlab(u, d);
  }
  return albahacaSlab(5, d);
}
export const ojedaWalls = ojedaRims
  .flatMap((row) =>
    row.slice(1).map(([x, z], i) => {
      const [u, v] = row[i],
        length = Math.hypot(x - u, z - v),
        tx = (x - u) / length,
        tz = (z - v) / length;
      return {
        ...ojedaPoint(u, v),
        length,
        tx,
        tz,
        nx: -tz,
        nz: tx,
        height: ojedaSlab((u + x) / 2, (v + z) / 2, 0),
      };
    }),
  )
  .filter((w) => w.height >= 0.072);

export const ojedaPaint: Mark[] = ojedaWalks.flatMap((w) => [
  ...w.marks,
  ...w.stops,
]);
function line(a: Pair, b: Pair, width = 0.15) {
  ojedaPaint.push({ a, b, width });
}
for (const [lo, hi, r] of ojeda.dividers.flat()) {
  const n = Math.ceil(((hi - lo) * rad * r) / 0.46);
  for (let i = 0; i < n; i++)
    line(
      polar(blend(lo, hi, i / n) * rad, r),
      polar(blend(lo, hi, (i + 1) / n) * rad, r),
    );
}
for (const [x, z, X, Z, width] of survey.give.flat())
  line([x, z], [X, Z], width);
for (const [x, z, u, v] of [
  [-13.84, 32.62, -15.83, 35.28],
  [-10.6, 33.64, -12.39, 36.07],
  [-7.18, 34.81, -9.15, 37.2],
  [13.59, -32.99, 15.46, -35.61],
  [16.36, -31.71, 18.26, -34.29],
  [19.1, -30.04, 21.24, -32.61],
  [-26.05, -24.85, -28.64, -26.91],
  [34.91, 12.61, 37.7, 14.18],
]) {
  const len = Math.hypot(x - u, z - v),
    a = (0.5 * (v - z)) / len,
    b = (0.5 * (x - u)) / len;
  const l: Pair = [x + a, z + b],
    r: Pair = [x - a, z - b];
  line(l, r, 0.32);
  line(r, [u, v], 0.19);
  line([u, v], l, 0.19);
}
for (const [i, w] of ojedaWalks.entries()) {
  const { axis, direction } = w;
  const point = (u: number, q: number) => local(at(u * direction, q, axis));
  if (i === 2 || i === 5) {
    line(point(-15, 0), point(-4.3, 0));
    continue;
  }
  const limit = [36, 39, 0, 14, 14][i];
  for (const side of [-1, 1]) {
    const q = side * 1.59;
    for (let s = 6; s < limit; s += 5.92)
      line(point(-s, q), point(-Math.min(s + 2.86, limit), q));
  }
}
const ink = coverage(ojedaPaint);
export function ojedaContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.196,
  steer = 0,
  scale = 1,
) {
  const [x, z] = local(p);
  for (const w of ojedaWalks) {
    if (Math.abs(p.x - w.axis.x) > 10 || Math.abs(p.z - w.axis.z) > 10)
      continue;
    const { u, q } = frame(p, w.axis);
    rampSupport(u, q, w.half, yaw - w.axis.yaw, patch, tread, steer, scale);
  }
  const share = ink(x, z, yaw + steer, tread, 0, scale);
  if (!share) return;
  patch.paintShare = Math.max(patch.paintShare ?? 0, share);
  patch.height = (patch.rise ?? 0) + 0.001 * patch.paintShare;
  if (patch.paintShare >= 0.5) patch.material = "paint";
}
