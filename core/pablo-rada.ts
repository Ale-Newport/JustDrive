import survey from "./pablo-rada.json";
import type { Pair } from "./pilar.ts";
import type { Mark } from "./markings.ts";
import type { Parked } from "./parking.ts";

export const radaStop = survey.node,
  radaWay = survey.way;
const latest = survey.flights[0];
export const radaBar = latest.stopBar[0];
export const radaWest: Pair[] = [
  [-166.59724, -12.31995],
  [-162.7, -14.53],
  [-160.65, -14.93],
  [-141.65, -14.97],
  [-140.3, -15.08],
  [-139.71, -15.5],
  [-139.36, -16.31],
  [-139.51, -17.1],
  [-140.17, -17.81],
  [-145.36, -18.04],
  [-146.02, -18.35],
  [-148.32, -65.1],
  [-148.86, -73.91],
  [-148.31, -74.56],
  [-130.75, -74.86],
  [-121.48, -74.99],
  [-120.59, -75.17],
  [-119.98, -75.92],
  [-119.75, -77.26],
  ...latest.west
    .filter(([, q]) => q < -77 && q > -98)
    .reverse()
    .map(([x, q]): Pair => [x, q]),
  [-120.65, -97.69],
  [-119.877, -105.76432],
];
export const radaEast: Pair[] = [
  [-113.64379, -106.05525],
  [-112.79, -98.32],
  [-112.04, -79.38],
  [-111.78, -64.7],
  [-111.15, -52.06],
  [-110.6, -40.11],
  [-109.96, -27.9],
];
// A separate loop keeps both mouths of the car park open. Walk it
// counter-clockwise on the plan so all normals face the road.
export const radaDivider: Pair[] = [
  [-130.75, -15.04],
  [-125.16, -15.13],
  [-123.23, -15.42],
  [-121.56, -15.97],
  [-119.66, -17.1],
  [-118.16, -18.49],
  [-117.17, -20.4],
  [-116.79, -22.11],
  ...latest.west
    .filter(([, q]) => q >= -65)
    .reverse()
    .map(([x, q]): Pair => [x, q]),
  [-119.09, -65.92],
  [-119.54, -66.36],
  [-120.62, -66.32],
  [-121.39, -65.74],
  [-119.51, -25.23],
  [-119.42, -22.39],
  [-119.92, -20.93],
  [-121.91, -19.05],
  [-123.23, -18.6],
  [-125.64, -18.25],
  [-130.73, -18.23],
  [-131.49, -18.05],
  [-132.02, -17.28],
  [-132.21, -16.57],
  [-131.66, -15.51],
  [-130.75, -15.04],
];
export const radaPaint: Mark[] = [];
function line(x: number, z: number, X: number, Z: number, width = 0.146) {
  radaPaint.push({ a: [x, z], b: [X, Z], width });
}
const mark = (a: number[]) => [(a[0] + a[1]) / 2, a[1] - a[0]];
const [stop, w] = mark(latest.stopBar),
  [lot, W] = mark(latest.lotBar);
line(-120.58, stop, -112.74, stop, w);
line(-139, lot, -132.75, lot, W);
line(-113.43, -27.73, -112.75, stop, 0.131);
line(-120.48, -13.21, -121.35, -13.04, 0.166);
line(-121.35, -13.04, -130.44, -13.01, 0.166);
line(-130.44, -13.01, -132.24, -14.61, 0.166);
for (let i = 0; i < 6; i++)
  line(-130.92 + i * 1.86, -13.19, -129.77 + i * 1.86, -14.9, 0.37);
for (const [x, z, X, Z] of [
  [-119.59, -13.49, -119.34, -15.71],
  [-117.62, -13.61, -117.84, -16.45],
  [-116.53, -15.21, -117.02, -17.57],
  [-116.19, -17.64, -116.63, -19.48],
  [-116.34, -19.77, -116.66, -21.01],
])
  line(x, z, X, Z, 0.34);
line(-116.68, -21.5, -115.98, -19.77);
line(-115.98, -19.77, -116.19, -16.31);
line(-116.19, -16.31, -117.41, -13.35);
for (let i = 0; i < 3; i++)
  line(-142.33 + i * 1.04, -13.25, -141.77 + i * 1.04, -14.69, 0.29);
line(-161.33, -12.94, -141.42, -12.98);
for (const u of [-160.36, -155.64, -150.7, -145.4]) {
  line(u, -14.95, u, -12.97, 0.14);
  line(u - 0.38, -12.97, u + 0.38, -12.97);
}
line(-165.84, -5.81, -102.3, -6.11, 0.139);
for (let j = 0; j < 4; j++) line(-166 + j * 3, -9.41, -164.6 + j * 3, -9.44);
line(-153.85, -9.48, -141.87, -9.5);
for (let j = 0; j < 10; j++)
  line(-139.55 + j * 3.48, -9.53, -138.76 + j * 3.48, -9.56);
for (const [x, q, s, turn] of [
  [-156.85, -11.15, -1, -1],
  [-125.64, -8.23, 1, -1],
  [-139.53, -4.54, 1, 0],
  [-111.85, -4.69, 1, 0],
]) {
  line(x - 2.33 * s, q, x + 1.94 * s, q, 0.216);
  for (const j of [-1, 1])
    line(x + 0.72 * s, q + 0.42 * j, x + 2.35 * s, q, 0.245);
  if (turn) {
    line(x - 0.88 * s, q, x - 0.16 * s, q - 0.76 * s, 0.208);
    line(x - 0.16 * s, q - 0.76 * s, x + 0.49 * s, q - 0.76 * s, 0.21);
  }
}
// Occupancy and car models are estimates, independent of the parked
// vehicles imaged in each flight. A gap leads to the driveway at each end.
export const radaIslands: Pair[] = [
  [-133.67, -32.63],
  [-134.94, -61.34],
];
export const radaCars: Parked[] = [];
const add = (x: number, z: number, yaw: number, index: number) =>
  radaCars.push({ x: 46365.48 + x, z: 10128.6 + z, yaw, index });
add(-145.43, -4.57, 0, 3);
add(-133.27, -4.63, 0, 1);
add(-156.71, -13.66, Math.PI, 0);
for (let j = 0; j < 14; j++) {
  const z = -25.49 - j * 2.88;
  if (![2, 6, 9, 10].includes(j))
    add(-143.35 - j * 0.135, z, Math.PI - 0.44, [0, 4, 3, 7][j % 4]);
  if (![1, 6, 7, 12].includes(j))
    add(-122.77 - j * 0.135, z - 0.25, -0.41, [8, 2, 1, 0][j % 4]);
  if (j > 2 && j < 12 && j !== 8) {
    if (j !== 3) add(-133.83 - j * 0.135, z, 0.43, [4, 0, 7][j % 3]);
    if (j !== 4 && j !== 10)
      add(-129.35 - j * 0.135, z + 1.73, 0.43 + Math.PI, [2, 0, 1][j % 3]);
  }
}
