import { hillWalk, bendPoint, approachHeading } from "./reina-talud.ts";
import { straightPoint, straightWalk } from "./reina-recta.ts";
import { mercedesEast, mercedesNorth, mercedesPoint } from "./mercedes.ts";
import {
  eastKerb,
  westKerb,
  southMarks,
  southGuide,
  southPoint,
  southWalk,
} from "./reina-sur.ts";
import survey from "./reina-oeste.json";
import type { Pair } from "./pilar.ts";
import type { Parked } from "./parking.ts";
import type { Mark } from "./markings.ts";
import type { Network } from "./network.ts";
import { terrainGrid } from "./terrain-grid.ts";
import { blend, ease } from "./profile.ts";

export const aisleWay = 429074833;
export const bendWay = 1327124568;
export const plazaPoint = (x: number, z: number, yaw = 0) => ({
  x: 46365.48 + x,
  z: 10128.6 + z,
  yaw,
});
export const beside = (
  x: number,
  z: number,
  yaw: number,
  s: number,
  q: number,
): Pair => [
  x + s * Math.cos(yaw) - q * Math.sin(yaw),
  z + s * Math.sin(yaw) + q * Math.cos(yaw),
];
// Both crossings are visible on the imagery but have no graph nodes.
// Negative local keys identify walker reservations, never routing controls.
export const plazaWalks = survey.poses.map(([x, z, yaw], i) => ({
  node: -188731 - 7 * i,
  u: 0,
  axis: plazaPoint(x, z, yaw),
  half: 2.16,
  at: (s: number, q: number) => beside(x, z, yaw, s, q),
}));
const [entrance, exit] = plazaWalks;
const entry = entrance.at,
  leave = exit.at;
export function plazaLanding(x: number, z: number) {
  if (x < -274 || x > -244 || z < -18 || z > 5) return Infinity;
  for (const walk of plazaWalks) {
    const u = x - (walk.axis.x - 46365.48),
      v = z - (walk.axis.z - 10128.6);
    // The back of the island folds towards the zebra. Only lower
    // the two fronts of the ramp, never the kerb on the return.
    const q = v * Math.cos(walk.axis.yaw) - u * Math.sin(walk.axis.yaw);
    if (Math.abs(Math.abs(q) - walk.half) < (q < 0 ? 0.035 : 0.1))
      return Math.abs(
        u * Math.cos(walk.axis.yaw) + v * Math.sin(walk.axis.yaw),
      );
  }
  return Infinity;
}
// Join the unmodified half-width of 3.12 m at the open ends.
const north = Math.atan2(6, -2.1),
  south = Math.atan2(-15.3, 4.9);
export const outerBend: Pair[] = [
  [-243.84, 49.19],
  [-247.53, 52.92],
  [-250.64, 56.47],
  [-253.46, 60.09],
  [-255.74, 63.85],
  [-257.83, 68.14],
  [-259.53, 72.7],
  [-260.39, 76.65],
  [-260.6, 80.34],
  [-260.47, 87.36],
  [-260.01, 96.86],
  [-259.62, 104.1],
  [-259.9, 109.06],
  [-260.58, 112.49],
  [-261.65, 115.76],
  ...eastKerb,
  ...mercedesEast,
];
export const innerBend: Pair[] = [
  ...mercedesNorth,
  ...westKerb,
  [-270.04, 115.88],
  [-270.99, 109.47],
  [-271.56, 101.13],
  [-272.19, 90.13],
  [-272.29, 83.17],
  [-271.96, 78.39],
  [-271.09, 73.86],
  [-269.91, 69.59],
  [-268.23, 64.99],
  [-265.86, 60.01],
  [-262.55, 54.89],
  [-258.46, 49.94],
  [-253.63, 45.26],
  [-249.71, 42.66],
  [-245.47, 39.66],
];
// Along the east row, round the closed end, then back by the long block.
const lot = survey.parking as Pair[];
export const lotEdge: Pair[] = [
  [-241.43, -4.3],
  [-243.13, -2.62],
  leave(2.42, 2.24),
  leave(-2.91, 2.24),
  ...lot.slice(5, 17).reverse(),
  [-281.82, 89.71],
  [-284.54, 94.86],
  [-287.49, 94.71],
  [-297.76, 87.09],
  lot[2],
  lot[1],
  [-277.74, -20.3],
  [-276.51, -20.52],
  [-275.64, -18.96],
  [-274.02, -15.08],
  [-272.88, -13.21],
  entry(2.64, 2.23),
  entry(-2.03, 2.23),
  [-269.19, -17.29],
  [-269.67, -19.58],
  [-271.41, -24.12],
  [-272.24, -28.06],
  [-272.27, -31.32],
  [-271.64, -34.22],
  beside(-265.98, -37.3, north, -0.09, 3.12),
];
export const courtEdge: Pair[] = [
  beside(-265.98, -37.3, north, -0.09, -3.12),
  [-261.43, -34.86],
  [-261.08, -30.37],
  [-260.44, -27.32],
  [-259.08, -24.54],
  [-257, -22.18],
  [-254.1, -19.93],
  [-250.57, -18.24],
  [-245.46, -16.13],
  [-241.76, -15.4],
];
export const stopIsland: Pair[] = [
  entry(-2.07, -2.16),
  entry(2.32, -2.16),
  [-267.12, -6.84],
  [-262.31, -3.56],
  [-256.82, -0.66],
  [-253.39, 0.67],
  [-252.72, 0.6],
  leave(-2.28, -2.16),
  leave(2.28, -2.16),
  [-249.18, -4.02],
  [-253.26, -5.52],
  [-256.96, -7.3],
  [-261.21, -10.07],
  [-264.89, -12.97],
  entry(-2.07, -2.16),
];
export const plazaMarks: Mark[] = [...southMarks];
const line = (a: Pair, b: Pair, width = 0.146) =>
  plazaMarks.push({ a, b, width });
for (const [i, row] of survey.flights[0].zebra.entries()) {
  const { at } = plazaWalks[i];
  for (const [q, width, ends] of row.stripes as [number, number, number[]][]) {
    line(at(ends[0], q), at(ends[1], q), width);
  }
}
const [lo, hi] = survey.flights[0].zebra[1].bar!;
export const plazaBar = (lo + hi) / 2;
line(leave(plazaBar, -1.92), leave(plazaBar, 1.92), hi - lo);
export const bendGuide: Pair[] = [
  [-265.98, -37.3],
  [-266.78, -34],
  [-266.88, -31],
  [-266.44, -28],
  [-265.45, -25],
  [-264.05, -22.14],
  [-262.32, -19.51],
  [-260.24, -17.36],
  [-257.47, -15.23],
  [-253.75, -13.09],
  [-250.61, -11.72],
  [-247.9, -10.79],
  [-244.91, -10.14],
  [-241.98, -9.55],
  [-239.48, -9.2],
];
export const reinaGuide: Pair[] = [
  [-266.38, 120.3],
  [-265.36, 115.22],
  [-265.26, 109.15],
  [-265.48, 102.9],
  [-265.75, 99],
  [-265.98, 93],
  [-266, 87],
  [-265.6, 81],
  [-265.1, 78],
  [-264.4, 75],
  [-263.45, 72],
  [-262.35, 69],
  [-261, 66],
  [-259.5, 63],
  [-257.75, 60],
  [-255.79, 57],
  [-253.56, 54],
  [-250.96, 51.03],
  [-248, 48],
  [-243.25, 44.22],
  [-236, 39.22],
  [-223.18, 30.1],
];
for (const path of [bendGuide, reinaGuide]) {
  for (let i = 1; i < path.length; i++) {
    if (path === reinaGuide && i >= 20) continue;
    line(path[i - 1], path[i]);
  }
}
export const plazaCars: Parked[] = [];
const add = (x: number, z: number, yaw: number, index: number) =>
  plazaCars.push({ ...plazaPoint(x, z, yaw), index });
// Angled rows are spaced by car width. Omit gaps, the loading area
// at the two crossings and the sweep of the hairpin.
function row(
  x: number,
  z: number,
  yaw: number,
  n: number,
  pitch: number,
  omit: number[],
  seed: number,
) {
  for (let j = 0; j < n; j++) {
    if (omit.includes(j)) continue;
    const side = (seed + j) % 3 === 0 ? Math.PI : 0;
    const [u, q] = beside(
      x,
      z,
      yaw,
      j * pitch,
      0.083 * Math.sin(j * 4.29 + seed),
    );
    add(
      u,
      q,
      yaw + Math.PI * 0.5 + side + 0.023 * Math.sin(j * 7.53 + seed),
      [2, 0, 7, 3, 4, 0, 1, 5, 7, 4][(j + seed) % 10],
    );
  }
}
row(-275.55, -13.17, 2.011, 16, 2.47, [2, 7, 12], 0);
row(-296.43, 27.62, 1.647, 11, 2.47, [1, 6], 1);
row(-298, 55.41, 1.466, 12, 2.49, [2, 6, 9, 10], 4);
row(
  -256.39,
  14.01,
  2.012,
  27,
  2.53,
  [1, 7, 8, 15, 17, 18, 19, 20, 21, 24, 26],
  5,
);
row(-263.9, 1.79, 2.186, 14, 2.53, [3, 10], 1);
row(-268.44, -1.28, 2.186, 10, 2.53, [5, 9], 2);
for (const [x, z, yaw, index] of [
  [-270.61, 81, -1.542, 0],
  [-270.51, 86, -1.56, 2],
  [-270.46, 91, -1.59, 4],
  [-270.17, 96, -1.612, 7],
  [-269.81, 101.55, 1.524, 1],
  [-261.04, 107.8, -1.56, 3],
  [-260.97, 102.36, -1.57, 2],
]) {
  add(x, z, yaw, index);
}
// Illustrative occupancy along the west shoulder. Keep the two
// ramp landings and the first transverse band free of parked vehicles.
for (const [u, q, index] of [
  [-8.3, -8.51, 0],
  [8.24, -8.76, 1],
  [14.68, -8.67, 4],
  [9.86, 3.81, 0],
]) {
  add(
    ...southPoint(u, q),
    southWalk.axis.yaw + (q < 0 ? Math.PI : -0.08),
    index,
  );
}
for (const [i, j, idx] of [
  [877, 969, 2],
  [730, 1159, 1],
  [624, 1290, 4],
]) {
  add(...mercedesPoint(i, j), southWalk.axis.yaw, idx);
}
// Illustrative occupancy only. Keep the two landings and the turn
// out of Reina Mercedes clear. Cars on the west side face south.
for (const [u, q, index] of [
  [8.9, -4.32, 7],
  [14.5, -4.37, 2],
  [24.45, -4.35, 4],
  [33.5, -4.28, 1],
  [39.18, -4.29, 0],
  [9.1, 5.46, 1],
  [15.2, 5.51, 0],
  [29.24, 5.54, 4],
  [34.95, 5.52, 2],
  [40.6, 5.01, 2],
]) {
  add(
    ...straightPoint(u, q),
    straightWalk.axis.yaw + (q < 0 ? Math.PI : 0),
    index,
  );
}
for (const [u, q, index] of [
  [0.5, -4.11, 4],
  [6, -4.19, 2],
  [17.8, -4.2, 0],
  [24.35, -4.16, 1],
  [30.4, -4.22, 7],
  [37.6, -4.24, 2],
  [25.7, 5.39, 4],
])
  add(...bendPoint(u, q), approachHeading + (q < 0 ? Math.PI : 0), index);
const grid = terrainGrid(
  (x, z) => {
    // At the T the 5 m grid also samples the verge above Barry and
    // the court below Pilar. Keep the longitudinal component of the
    // measured slope and damp the transverse one on each approach.
    if (z < -35) {
      const west = x < -265;
      const yaw = west ? 0.538 : 2.455;
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      const dx = x + (west ? 280.155 : 254.142),
        dz = z + (west ? 53.676 : 54.555);
      const u = c * dx + s * dz,
        q = c * dz - s * dx;
      const k =
        ease(Math.abs(q), 18, 6) *
        ease(u, west ? 14 : 12, west ? 0 : 1) *
        ease(z, -35, -49);
      return plazaPoint(x + 0.78 * q * k * s, z - 0.78 * q * k * c);
    }
    // Compress the terrain under the hill-facing shoulder along the
    // southern arc without changing longitudinal drainage in the lot.
    if (z > 120 && x > -441 && x < -240) {
      // Project each sample onto the nearest part of the bend. Retain
      // some transverse slope and fade out before the sidewalks end.
      let best = Infinity,
        dx = 0,
        dz = 0;
      for (let j = 1; j < southGuide.length; j++) {
        const [u, v] = southGuide[j - 1],
          [X, Z] = southGuide[j];
        const a = X - u,
          b = Z - v;
        const t = Math.max(
          j === 1 ? -9 : 0,
          Math.min(
            j === southGuide.length - 1 ? 3 : 1,
            ((x - u) * a + (z - v) * b) / (a * a + b * b),
          ),
        );
        const rx = x - u - a * t,
          rz = z - v - b * t;
        const gap = Math.hypot(rx, rz);
        if (gap < best) {
          best = gap;
          dx = rx;
          dz = rz;
        }
      }
      // Beyond Reina Mercedes transition to the axis of 25533 and 25532.
      // Keep the 5 m grid's grade while attenuating the hillside across it.
      const along = Math.cos(straightWalk.axis.yaw),
        across = Math.sin(straightWalk.axis.yaw);
      const q = (z - 238.8) * along - (x + 356.98) * across;
      const weight = ease(z - x, 509, 546);
      dx = blend(dx, -q * across, weight);
      dz = blend(dz, q * along, weight);
      best = blend(best, Math.abs(q), weight);
      const southWeight = ease(z - x, 635, 676);
      const hC = Math.cos(hillWalk.axis.yaw),
        hS = Math.sin(hillWalk.axis.yaw);
      const hQ = (z - 286.3) * hC - (x + 402.18) * hS;
      dx = blend(dx, -hS * hQ, southWeight);
      dz = blend(dz, hC * hQ, southWeight);
      best = blend(best, Math.abs(hQ), southWeight);
      const k = 0.82 * ease(best, 22, 10);
      const share = ease(z, 120, 139);
      const oldAxis =
        -266.38 + ((z - 120.3) * Math.cos(south)) / Math.sin(south);
      const old = 0.77 * (x - oldAxis) * ease(Math.abs(x - oldAxis), 19, 9);
      return plazaPoint(x - blend(old, k * dx, share), z - share * k * dz);
    }
    if (z > 35 && x > -285) {
      const j = reinaGuide.findIndex((p) => p[1] <= z);
      const [X, Z] = reinaGuide[Math.max(j, 0)];
      const [U, Q] = reinaGuide[Math.max(j - 1, 0)];
      const axis =
        j > 0
          ? X + ((U - X) * (z - Z)) / (Q - Z)
          : X + ((z - Z) * Math.cos(south)) / Math.sin(south);
      const k = ease(z, 35, 55) * ease(Math.abs(x - axis), 19, 9);
      return plazaPoint(blend(x, axis + 0.23 * (x - axis), k), z);
    }
    return plazaPoint(x, z);
  },
  -455,
  -110,
  53,
  93,
);
export function plazaHeight(net: Network, u: number, v: number, h: number) {
  if (u <= -439 || u >= -230 || v <= -91 || v >= 338) return h;
  const w =
    ease(u, -439, -421) *
    ease(u, -230, -248) *
    ease(v, -91, -71) *
    ease(v, 338, 312) *
    Math.max(ease(u, -316, -301), ease(v, 126, 150));
  return blend(h, grid(net, u, v), w);
}
