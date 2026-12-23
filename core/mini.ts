import survey from "./mini.json";
import { diegoFrame, diegoPoint, diegoSlab, stripContact } from "./diego.ts";
import { paradaEnd, paradaLip } from "./parada.ts";
import { blend, ease } from "./profile.ts";
import type { Network, Point } from "./network.ts";
import type { Parked } from "./parking.ts";
import type { Mark } from "./markings.ts";
export type Pair = [number, number];
export const miniNode = survey.crossing,
  miniCentre = survey.circle;
export const miniWay = (id: number) => survey.streets.includes(id);
export const nearMini = (p: Point) =>
  Math.abs(p.x - 46253) < 33 && Math.abs(p.z - 10554) < 38;
const flight = survey.flights[0];
export const crossU = (flight.runs[0][0] + flight.runs[1][0]) / 2;
const stripes = flight.bands.map((b) => {
  const [q, width] = b!;
  const [x, w] = flight.runs[q < 1.32 ? 0 : 1];
  return { q, width, lo: x - w / 2, hi: x + w / 2 };
});
export const miniRow = {
  node: miniNode,
  u: crossU,
  stripes,
  lo: Math.min(...stripes.map((b) => b.lo)),
  hi: Math.max(...stripes.map((b) => b.hi)),
};
export const miniWest = 3.92,
  miniEast = 6.54;
const [bar, paint] = flight.bar;
// Northern holding line obscured by a vehicle. Use a stopping margin there
// and only render the line that can be resolved on the latest flight.
export const miniSetback = (i: number) =>
  i > 0 ? 148.502 - bar + paint * 0.5 : crossU + 4.4 - 148.502;
export const miniMarks: Mark[] = [];
function line(a: Pair, b: Pair, width: number) {
  miniMarks.push({ a, b, width });
}
const local = (x: number, q: number): Pair => [
  x - 0.046 * (q - 1.32),
  q + 0.046 * (x - 150),
];
for (const { lo, hi, q, width } of stripes)
  line(local(lo, q), local(hi, q), width);
line(local(bar, 1.04), local(bar, 6.06), paint);
for (const marks of Object.values(survey.bars))
  for (const { a, b, width } of marks) line([a[0], a[1]], [b[0], b[1]], width);
const { u, q, radius, width, rays } = miniCentre;
const polar = (a: number, r: number): Pair => [
  u + Math.cos(a) * r,
  q + Math.sin(a) * r,
];
for (const [r, w, n] of [
  [radius, width, 96],
  [0.61, 0.223, 24],
])
  for (let j = 0; j < n; j++)
    line(
      polar(((j - 0.021) * 2 * Math.PI) / n, r),
      polar(((j + 1.021) * 2 * Math.PI) / n, r),
      w,
    );
for (const [theta, span] of rays) {
  const a = (theta * Math.PI) / 180;
  line(
    polar(a, 0.56),
    polar(a, radius),
    2 * 1.45 * Math.sin((span * Math.PI) / 360),
  );
}
// Outlines transcribed from the 5 cm preview in the common Diego frame.
// The opaque centres of the yield symbols are formed by wide base strokes.
const px = (x: number, y: number): Pair => [108 + 0.05 * x, -25 + 0.05 * y];
function stroke(x: number, y: number, X: number, Y: number, w = 0.21) {
  line(px(x, y), px(X, Y), w);
}
for (const [x, y, a, b, c, d] of [
  [96, 570, 154, 569, 159, 590],
  [410, 257, 398, 315, 419, 312],
  [693, 469, 628, 454, 626, 474],
  [280, 786, 323, 738, 336, 753],
]) {
  stroke(x, y, a, b);
  stroke(x, y, c, d);
  stroke(a, b, c, d, 0.51);
}
for (const [x, y, a, b, c, d, X, Y] of [
  [35, 516, 213, 504, 216, 546, 138, 528],
  [586, 541, 578, 500, 717, 513, 619, 534],
  [202, 802, 300, 669, 338, 687, 245, 773],
]) {
  stroke(x, y, a, b);
  stroke(a, b, c, d);
  stroke(c, d, X, Y);
  stroke(X, Y, x, y);
}
stroke(175, 510, 206, 541, 0.31);
stroke(600, 502, 622, 534, 0.31);
stroke(654, 519, 712, 514, 0.52);
stroke(292, 702, 322, 695, 0.31);
stroke(258, 753, 293, 717, 0.43);
stroke(214, 793, 249, 763, 0.22);
stroke(4, 518, 85, 514, 0.23);
stroke(706, 428, 797, 425, 0.22);
stroke(809, 434, 836, 431, 0.41);
stroke(917, 521, 1081, 527, 0.225);
for (const [x, y, a, b] of [
  [464, 198, 477, 170],
  [471, 251, 498, 196],
  [464, 331, 531, 190],
  [478, 354, 547, 222],
  [510, 333, 563, 250],
  [536, 316, 546, 287],
  [454, 376, 580, 284],
  [486, 387, 540, 350],
  [526, 395, 560, 374],
  [560, 403, 582, 391],
  [599, 413, 652, 370],
])
  stroke(x, y, a, b, 0.36);
stroke(430, 110, 462, 232, 0.15);
stroke(430, 110, 501, 92, 0.16);
stroke(450, 380, 606, 415, 0.154);
stroke(451, 378, 468, 309, 0.15);
stroke(469, 302, 466, 237, 0.15);
export const miniContact = stripContact(miniMarks, crossU, miniWest, miniEast);

// The four chains run with asphalt on their right. The straight cut
// between adjacent chains meets the unmodified road without a kerb.
export type ChainPoint = {
  u: number;
  q: number;
  du: number;
  dq: number;
  s: number;
};
function chain(first: Pair, ...pieces: [Pair, Pair, Pair][]) {
  const points: ChainPoint[] = [];
  let [x, y] = first;
  let s = 0;
  for (const [[a, b], [c, d], [X, Y]] of pieces) {
    const n = Math.ceil(
      (3 *
        Math.max(
          Math.hypot(a - x, b - y),
          Math.hypot(c - a, d - b),
          Math.hypot(X - c, Y - d),
        )) /
        0.32,
    );
    for (let j = points.length ? 1 : 0; j <= n; j++) {
      const t = j / n,
        r = 1 - t;
      const u = x * r ** 3 + 3 * a * t * r * r + 3 * c * t * t * r + X * t ** 3;
      const q = y * r ** 3 + 3 * b * t * r * r + 3 * d * t * t * r + Y * t ** 3;
      const prev = points.at(-1);
      if (prev) s += Math.hypot(u - prev.u, q - prev.q);
      points.push({ u, q, s, du: 0, dq: 0 });
    }
    x = X;
    y = Y;
  }
  points.forEach((v, j) => {
    const l = points[j - 1] ?? v,
      r = points[j + 1] ?? v;
    const norm = Math.hypot(r.u - l.u, r.q - l.q);
    v.du = (r.u - l.u) / norm;
    v.dq = (r.q - l.q) / norm;
  });
  return points;
}
export const miniOutline = [
  chain(
    [paradaEnd, paradaLip(paradaEnd, -1)],
    [
      [115.5, -4.18],
      [115.7, -4.12],
      [118.65, -4.07],
    ],
    [
      [122.7, -4.23],
      [124.9, -4.74],
      [125.86, -8.58],
    ],
    [
      [127.32, -14.4],
      [125.4, -18.95],
      [122.54, -24.02],
    ],
  ),
  chain(
    [125.3, -25.46],
    [
      [129.36, -22.29],
      [132.84, -23.48],
      [134.13, -19.34],
    ],
    [
      [135.66, -14.43],
      [136.48, -12.75],
      [137.54, -10.51],
    ],
    [
      [141.3, -6.29],
      [143.21, -4.06],
      [146.8, -miniWest],
    ],
    [
      [149, -miniWest],
      [151.6, -miniWest],
      [153.4, -miniWest],
    ],
    [
      [157.91, -miniWest],
      [158.5, -1.88],
      [162.577, -1.788],
    ],
  ),
  chain(
    [162.427, 4.45],
    [
      [158.76, 4.36],
      [157.11, miniEast],
      [153.5, miniEast],
    ],
    [
      [151.2, miniEast],
      [149.1, miniEast],
      [146.5, miniEast],
    ],
    [
      [136.58, 6.54],
      [132.9, 8.32],
      [126.46, 13.66],
    ],
    [
      [121.17, 18.05],
      [118.12, 19.08],
      [112.02, 24.41],
    ],
  ),
  chain(
    [107.92, 19.71],
    [
      [112.23, 15.95],
      [116.78, 12.42],
      [117.47, 8.32],
    ],
    [
      [117.29, 7.15],
      [115.77, 6.42],
      [paradaEnd, paradaLip(paradaEnd, 1)],
    ],
  ),
];
// Approximate vehicles visible along the hatching, outside moving lanes.
// This is an obstacle, never a parking target.
export const miniCars: Parked[] = [
  [131.67, -17.34, -1.89, 2],
  [136.36, -8.56, -0.44, 3],
  [137.48, -6.38, 2.77, 2],
].map(([u, q, a, index]) => {
  const p = diegoPoint(u, q);
  return { ...p, yaw: p.yaw + a, index };
});
export const miniSlab = (x: number, d: number) => diegoSlab(x - crossU, d);
export const miniKerbs = miniOutline.flatMap((chain) =>
  chain.slice(1).flatMap((b, i) => {
    const a = chain[i];
    const height = miniSlab(0.5 * (a.u + b.u), 0);
    if (height < 0.072) return [];
    const p = diegoPoint(a.u, a.q),
      r = diegoPoint(b.u, b.q),
      length = b.s - a.s;
    const tx = (r.x - p.x) / length,
      tz = (r.z - p.z) / length;
    return [{ x: p.x, z: p.z, nx: -tz, nz: tx, tx, tz, height, length }];
  }),
);
const polygon = miniOutline.flat();
export function miniPavement(way: number, p: Point) {
  if (!miniWay(way) || !nearMini(p)) return false;
  const { u, q } = diegoFrame(p);
  let inside = false;
  let last = polygon.at(-1)!;
  for (const a of polygon) {
    if (
      a.q > q !== last.q > q &&
      u < a.u + ((last.u - a.u) * (q - a.q)) / (last.q - a.q)
    )
      inside = !inside;
    last = a;
  }
  return inside;
}
// Use tensor-product cubic B-splines on the five-metre MDT. The two
// lateral tie-ins approach the old surface normal to their cut planes.
const heights = new WeakMap<Network, Float64Array>();
function weights(t: number) {
  const h = 1 - t;
  return [
    (h * h * h) / 6,
    (4 - 6 * t * t + 3 * t ** 3) / 6,
    (4 - 6 * h * h + 3 * h ** 3) / 6,
    (t * t * t) / 6,
  ];
}
export function miniHeight(net: Network, x: number, z: number, h: number) {
  const { u, q } = diegoFrame({ x, z });
  if (u <= 99 || u >= 163 || Math.abs(q) >= 27) return h;
  const centre = ease(Math.abs(q), 16, 10);
  const north = ease(162.502 - u - 0.024 * (q - 1.33), 0, 8.3);
  const west = ease(0.462 * (u - 123.92) + 0.887 * (q + 24.74), 0, 9);
  const east = ease(0.753 * (u - 109.97) - 0.658 * (q - 22.06), 0, 10);
  const weight =
    north *
    ease(Math.abs(q), 27, 22) *
    blend(q > 0 ? east : west, ease(u, 99, 118), centre) *
    ease(u, 99, 102);
  if (!weight) return h;
  let grid = heights.get(net);
  if (!grid) {
    grid = new Float64Array(19 * 17);
    for (let j = 0; j < 17; j++)
      for (let i = 0; i < 19; i++) {
        const p = diegoPoint(85 + 5 * i, -40 + 5 * j);
        grid[j * 19 + i] = net.groundHeight(p.x, p.z);
      }
    heights.set(net, grid);
  }
  const a = (u - 85) / 5,
    b = (q + 40) / 5,
    i = Math.floor(a),
    j = Math.floor(b);
  const U = weights(a - i),
    Q = weights(b - j);
  let y = 0;
  for (let k = 0; k < 4; k++)
    for (let m = 0; m < 4; m++)
      y += grid[(j + k - 1) * 19 + i + m - 1] * Q[k] * U[m];
  return blend(h, y, weight);
}
export function miniTrim(i: number, l: number) {
  if (i === 56594 || i === 56700 || i === 188671) return { start: 0, end: 0 };
  if (i === 56595) return { start: 14, end: l };
  if (i === 56699) return { start: 0, end: l - 15.5 };
  if (i === 188672) return { start: 17, end: l };
}
