import {
  paseo,
  paseoEnd,
  paseoJoin,
  accessEnd,
  accessJoin,
  accessKerb,
} from "./guillermo.ts";
import survey from "./donante.json";
import type { Pair } from "./pilar.ts";
import type { Mark } from "./markings.ts";
import type { Network } from "./network.ts";
import { blend, ease, interpolate } from "./profile.ts";
import { terrainGrid } from "./terrain-grid.ts";

export const aisleWay = survey.way;
const [x0, z0] = survey.origin;
const c = Math.cos(survey.yaw),
  s = Math.sin(survey.yaw);
export function aislePoint(u: number, q: number): Pair {
  return [x0 + c * u - s * q, z0 + s * u + c * q];
}

// Use the original strip outside the rebuilt area. The same six links
// have a dedicated guide, so the traffic solver skips generic turns here.
export const aisleLink = (id: number) =>
  (id >= 56628 && id <= 56630) || (id >= 188708 && id <= 188710);
export function aisleTrim(i: number, l: number) {
  if (i === 76363 || i === 56631 || i === 56632 || i === 188711)
    return { start: 0, end: 0 };
  if (i === 76364 || i === 76365 || i === 224649) return { start: 0, end: 0 };
  // The cut now joins the curved centreline and both palm walks.
  if (i === 76366) return { start: paseoEnd, end: paseoEnd };
  if (i >= 76367 && i <= 76371) return { start: 0, end: 0 };
  if (i === 76372) return { start: 24, end: l };
  if (i === 224648) return { start: 0, end: accessEnd };
  if (aisleLink(i)) return { start: 0, end: 0 };
  if (i === 56668) return { start: 0, end: 34 };
}
// The western ends of the first two kerbs flank the opening to the
// parking aisle. No vertical faces cross any of the four seams.
const a = aislePoint;
export const parkEdge: Pair[] = [
  [26.9, 7.92],
  [34.36, 13.2],
  [51, 25.25],
  [66.5, 36.59],
  [76.21, 43.72],
  [83.19, 49.12],
  paseo(-24, -3.83),
  paseo(-16, -3.98),
  paseo(-5, -4.06),
  paseo(5, -4.06),
  ...accessKerb,
  paseoJoin(-3.12),
];
// Split the south side at the access. The central apron is driveable,
// including the route from the parallel parking aisle.
export const entryEdge: Pair[] = [
  paseoJoin(3.12),
  paseo(29, 3.65),
  paseo(24, 3.58),
  paseo(22.15, 3.59),
  paseo(21.33, 3.84),
  paseo(20.8, 4.3),
  paseo(20.57, 4.91),
  accessJoin(1.95),
];
// Island around node 11188997286. Its ends are estimated under the crown.
export const entryIsland: Pair[] = [
  paseo(14.86, 4.12),
  paseo(14.76, 3.78),
  paseo(14.3, 3.6),
  paseo(10.36, 3.56),
  paseo(9.67, 3.83),
  paseo(9.54, 4.39),
  paseo(9.94, 4.99),
  paseo(10.62, 5.34),
  paseo(14.08, 5.7),
  paseo(14.69, 5.39),
  paseo(14.86, 4.12),
];
export const outerEdge: Pair[] = [
  paseo(3.96, 4.76),
  paseo(4.32, 4.19),
  paseo(4.17, 3.76),
  paseo(3.75, 3.54),
  paseo(-5, 3.54),
  paseo(-16, 3.51),
  paseo(-24, 3.42),
  [78.45, 54.95],
  [63.38, 44.01],
  [50.12, 34.41],
  [38.28, 25.74],
  [36.84, 25.25],
  [35.91, 24.94],
  [34.98, 25.07],
  [34.4, 25.7],
  [34.38, 26.46],
  [35.02, 27.92],
  a(31, -6.9),
  a(39.9, -6.79),
  a(40.44, -7.21),
  a(40.48, -11.17),
  a(41.04, -11.62),
  a(74.17, -11.36),
  a(75.16, -11.2),
  a(76.37, -10.25),
  a(78.1, -7.43),
  a(79.32, -6.87),
  [69.08, 73.087],
];
export const ridgeEdge: Pair[] = [
  [66.002, 75.482],
  a(79.54, -2.36),
  a(75.6, -2.16),
  a(57, -2.04),
  a(23, -1.99),
  a(18.5, -2.54),
  a(13.71, -3.56),
  a(8.42, -5.88),
  [22.48, 13.246],
];
export const innerEdge: Pair[] = [
  [9.56, 13.98],
  [12.86, 11.44],
  a(0, -0.55),
  a(19, -0.49),
  a(53, -0.42),
  a(79.5, -0.35),
  a(80.85, 0.13),
  a(82.65, 2.69),
  a(84.12, 3.98),
  [63.432, 83.735],
];
export const frontage: Pair[] = [
  [60.342, 86.115],
  a(81.18, 8.48),
  a(45.75, 8.57),
  a(26, 8.68),
  a(12.88, 8.75),
  a(11.9, 9.23),
  a(11.26, 10.05),
  a(11.08, 12),
  a(11.18, 17.41),
  a(10.74, 18.41),
];
export const donanteSide: Pair[] = [
  a(8.63, 19.07),
  a(14.64, 19.11),
  a(17.67, 19.25),
  a(19.73, 19.67),
  a(20.24, 20.12),
  a(32.16, 20.29),
  a(35.74, 21.37),
  a(74.73, 21.53),
  a(75.31, 21.89),
  a(76.09, 24.76),
  a(77.76, 25.83),
  a(80.32, 26.26),
  [43.707, 94.571],
];
export const donanteFar: Pair[] = [
  [41.225, 96.462],
  a(78.28, 30.48),
  a(72.08, 30.54),
  a(71.59, 31.16),
  a(71.31, 34.82),
  a(70.8, 35.28),
  a(26.47, 35.31),
  a(24.68, 34.75),
  a(24, 33.73),
  a(22.27, 32.28),
  a(20.78, 31.86),
];

// OSM centre lines, in the same local metres as the paint. Keep the
// last node beyond the apron for the direction of the adjoining strip.
type AisleLine = [Pair, Pair, Pair, Pair];
export const westLine = survey.links.west.points as AisleLine;
export const eastLine = survey.links.east.points as AisleLine;

// Join both banks exactly at the existing detailed section. At the two
// bends, intersect the offsets of the 3.90 m strip instead of capping
// independent strips with a pair of inscribed discs.
function outline(line: AisleLine, right: Pair, left: Pair): Pair[] {
  const yaw = line
    .slice(1)
    .map(([x, z], i) => Math.atan2(z - line[i][1], x - line[i][0]));
  const edge = (side: number): Pair[] =>
    line.slice(0, 3).map(([x, z], i) => {
      const a = yaw[i],
        b = yaw[Math.max(0, i - 1)];
      const width = (side * 1.95) / (1 + Math.cos(a - b));
      // The two unmodified links meet the opening at 14 and 18 degrees.
      // Carry the cap past their farthest corner, including float32 tolerance.
      const overlap = i === 0 ? 0.72 : 0;
      return [
        x - width * (Math.sin(a) + Math.sin(b)) - overlap * Math.cos(a),
        z + width * (Math.cos(a) + Math.cos(b)) - overlap * Math.sin(a),
      ];
    });
  return [...edge(1), right, left, ...edge(-1).reverse()];
}
export const aisleEnds = [
  outline(westLine, innerEdge[innerEdge.length - 1], frontage[0]),
  outline(eastLine, outerEdge[outerEdge.length - 1], ridgeEdge[0]),
];

// The DEM includes the bank underneath the block between the streets.
// Keep the measured longitudinal trend. Vary the transverse sampling
// density continuously instead of changing reference surfaces by road ID.
const grid = terrainGrid(
  (u, q) => {
    const [x, z] = a(u, q);
    return { x: 46365.48 + x, z: 10128.6 + z };
  },
  -30,
  -70,
  35,
  29,
);
const lateral = [
  [-18, -18, 1],
  [-12, -11, 0.97],
  [-6.8, -5.27, 0.41],
  [-2.15, -3.58, 0.39],
  [4.1, 5.73, 0.32],
  [8.65, 7.08, 0.32],
  [17, 17, 1],
  [25.3, 27.15, 0.39],
  [31, 29.3, 0.39],
  [39, 39, 1],
];
// Near the far ends the links run almost east–west. Resample the same
// DEM in that frame. Keep the 76.5 and 87 m axes fixed and let the bank
// between the aisles take up more of the height difference.
const crossing = [
  [64, 64, 1],
  [72, 74, 0.38],
  [76.5, 76.5, 0.4],
  [79, 77.8, 0.78],
  [84, 85.45, 0.86],
  [87, 87, 0.43],
  [90, 88.5, 0.69],
  [101, 101, 1],
];
export function aisleHeight(net: Network, x: number, z: number, base: number) {
  const u = c * (x - x0) + s * (z - z0),
    q = c * (z - z0) - s * (x - x0);
  if (u <= -7 || u >= 122 || q <= -56 || q >= 48) return base;
  const weight =
    ease(u, -7, 16) * ease(u, 122, 103) * ease(q, -56, -42) * ease(q, 48, 36);
  const local =
    blend(ease(u, 10, 37), ease(u, -10, 14), ease(q, -4, 4)) * ease(u, 110, 89);
  const t = blend(q, interpolate(lateral, q), local);
  let y = grid(net, u, t);
  if (x > 57 && x < 111 && z > 63 && z < 103) {
    const w =
      ease(x, 57, 75) * ease(x, 111, 96) * ease(z, 63, 72) * ease(z, 103, 94);
    const dz = interpolate(crossing, z) - z;
    y = blend(y, grid(net, u + s * dz, q + c * dz), w);
  }
  return blend(base, y, weight);
}

export const aisleMarks: Mark[] = [];
function line(p: Pair, r: Pair, width = 0.119) {
  aisleMarks.push({ a: p, b: r, width });
}
// Use the observed crests in the latest flight. Fill masked dividers
// from that row's own fitted spacing. Widths and T caps are estimates.
const rows = survey.rows.map((row) =>
  Array.from({ length: row.count }, (_, i) => {
    const fit = row.first + i * row.step;
    return row.observed.find((x) => Math.abs(x - fit) < 0.14) ?? fit;
  }),
);
rows[0].unshift(2.22, 4.53);
for (const [i, row] of rows.entries()) {
  const [start, end] = [
    [-0.28, 4.04],
    [-11.15, -6.89],
    [20.7, 25.55],
  ][i];
  for (const u of row) {
    line(a(u, start), a(u, end));
    line(a(u - 0.28, end), a(u + 0.28, end), 0.143);
  }
}
// Street divider to the continuation by the crossing.
const axis: Pair[] = [
  [32, 16.4],
  [50.6, 29.67],
  [68.8, 42.96],
  [85.94, 56.67],
];
for (let i = 1; i < axis.length; i++) line(axis[i - 1], axis[i], 0.149);

// Approximate crown centres in the latest flight. Use a short setback
// on the two trees beside the exit so their wells stay behind the cap.
export const aisleTrees = [
  [15.32, 10.48, 2.13],
  [16.4, 15.81, 2.32],
  [30.64, -11.1, 2.42],
  [33.68, -11.95, 1.98],
  [53.8, -13.21, 2.85],
  [68.92, -13.65, 2.2],
].map(([u, q, r]) => [...a(u, q), r]);

// Parked positions are illustrative. Leave the merge, the inside of
// the turn and the first stalls behind both approaches unobstructed.
function parked(u: number, q: number, index: number, reverse: boolean) {
  const [x, z] = a(u, q);
  return {
    x: 46365.48 + x,
    z: 10128.6 + z,
    yaw: survey.yaw + (reverse ? 1 : -1) * Math.PI * 0.5,
    index,
  };
}
export const aisleCars = [
  [0, 11, 0],
  [0, 14, 2],
  [0, 16, 3],
  [0, 20, 8],
  [0, 23, 2],
  [0, 27, 0],
  [0, 30, 3],
  [1, 1, 1],
  [1, 4, 8],
  [1, 9, 2],
  [1, 11, 0],
  [2, 0, 2],
  [2, 3, 3],
].map(([row, i, index]) => {
  const u = (rows[row][i] + rows[row][i + 1]) * 0.5;
  return parked(u, [2.08, -8.92, 23.09][row], index, !!(i % 2));
});
// The shadowed bays show parked vehicles but do not resolve a row of
// painted dividers. Keep the gaps under the trees and omit the paint.
aisleCars.push(
  parked(36.8, 23.91, 2, true),
  parked(44.34, 23.94, 3, false),
  parked(47.1, 23.9, 8, true),
  parked(65.2, 23.96, 2, false),
  parked(29.04, 32.77, 3, true),
  parked(49.84, 32.71, 0, false),
  parked(58.41, 32.81, 8, true),
  parked(68.48, 32.75, 2, false),
);
