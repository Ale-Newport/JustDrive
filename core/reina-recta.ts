import { hillEast, hillWest } from "./reina-talud.ts";
import survey from "./reina-recta.json";
import type { Pair } from "./pilar.ts";
import type { Mark } from "./markings.ts";

// Local metres along 25533. The crossing midpoint and the shared graph
// vertex differ in both directions. Keep their two roles separate.
const [x, z] = survey.point;
const { yaw } = survey,
  c = Math.cos(yaw),
  s = Math.sin(yaw);
export const straightPoint = (u: number, q: number): Pair => [
  x + c * u - s * q,
  z + s * u + c * q,
];
const [X, Z] = straightPoint(-0.39, 0.46);
export const straightWalk = {
  node: survey.node,
  axis: { x: 46365.48 + X, z: 10128.6 + Z, yaw },
  u: 0,
  half: 6.14,
};
export function straightLanding(a: number, b: number) {
  const dx = a - X,
    dz = b - Z;
  return Math.abs(Math.abs(dz * c - dx * s) - straightWalk.half) < 0.13
    ? Math.abs(c * dx + s * dz)
    : Infinity;
}
const [now, previous] = survey.flights;
const bars = now.bars as number[][];
export const straightSetback = (edge: number) =>
  edge > 0 ? -bars[0][0] : bars[1][1];
export const straightStripes: Mark[] = [];
// Under the trees the last two stripes show through in fragments.
// Only the third axis and the hidden end of the bar borrow from 2021.
for (const [j, mark] of now.stripes.entries()) {
  const [q, w, pieces] = (mark ?? previous.stripes[j]) as [
    number,
    number,
    number[][],
  ];
  for (const [lo, hi] of pieces)
    straightStripes.push({
      a: straightPoint(lo, q),
      b: straightPoint(hi, q),
      width: w,
    });
}
export const straightBars: Mark[] = bars.map(([lo, hi, l, r], j) => {
  const u = (lo + hi) * 0.5;
  const end = j ? previous.bars[j]![3] : r;
  return { a: straightPoint(u, l), b: straightPoint(u, end), width: hi - lo };
});
export const straightBands: Mark[] = now.bands.map(([u, q, a, l, width]) => {
  const point = (d: number) =>
    straightPoint(u + d * Math.cos(a), q + d * Math.sin(a));
  return { a: point(-l * 0.5), b: point(l * 0.5), width };
});
const joint = Math.hypot(36.2, 35.8);
export const straightMarks: Mark[] = [
  ...straightStripes,
  ...straightBars,
  ...straightBands,
  ...[
    [3.1, 18],
    [18, 33.6],
    [33.6, joint],
  ].map(([a, b]) => ({
    a: straightPoint(a, a < 19 ? 0.41 : 0.39),
    b: straightPoint(b, b > 34 ? 0 : b < 19 ? 0.41 : 0.39),
    width: 0.142,
  })),
];
const outline = (...coords: Pair[]) =>
  coords.map(([u, q]) => straightPoint(u, q));
export const straightEast: Pair[] = [
  ...outline(
    [44, 6.17],
    [39, 6.65],
    [27, 6.89],
    [16, 6.92],
    [6.3, 6.72],
    [3.78, 6.6],
    [-4.56, 6.6],
  ),
  ...hillEast,
];
export const straightWest: Pair[] = [
  ...hillWest,
  ...outline(
    [-4.56, -5.68],
    [3.78, -5.68],
    [12.2, -5.61],
    [24, -5.53],
    [34, -5.55],
    [41.2, -5.58],
  ),
];
// Sample both directions of the axis with matching end tangents.
export const straightGuide: Pair[] = [
  straightPoint(0, 0),
  straightPoint(18, 0),
  straightPoint(34, 0),
  straightPoint(42, 0),
  straightPoint(joint, 0),
];
