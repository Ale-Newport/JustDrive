import survey from "./pilar-west.json";
import { blend, ease } from "./profile.ts";
import type { Mark } from "./markings.ts";

export const westAxis = { x: 46365.48, z: 10128.6, yaw: 0 };
const current = survey.flights[0];
export const westNode = survey.node,
  westYield = survey.yieldNode;
export const westWalk = {
  node: westNode,
  u: (current.extent[0] + current.extent[1]) / 2,
  q: -9.29,
  half: 6.06,
};
// The westbound bar is obscured by a car in MA. Keep an estimated
// setback beyond the last observed stripe, independent of the OSM node.
export function westSetback(edge: number) {
  const origin = survey.points["12047756771"][0];
  return edge > 0 ? origin - survey.bar[0] : current.extent[1] + 1.6 - origin;
}
export function westSlab(u: number, depth: number) {
  const ramp =
    (1 - ease(Math.abs(u - westWalk.u), 2.02, 2.81)) *
    (1 - ease(depth, 0, 1.51));
  return blend(0.134 + 0.018 * Math.min(depth, 1), 0.019 + 0.077 * depth, ramp);
}

export const westPaint: Mark[] = [];
function line(x: number, z: number, X: number, Z: number, width = 0.156) {
  westPaint.push({ a: [x, z], b: [X, Z], width });
}
for (const [lo, hi, q, width] of current.bands) line(lo, q, hi, q, width);
const bar = (survey.bar[0] + survey.bar[1]) / 2;
line(bar, -9.64, bar, -3.56, survey.bar[1] - survey.bar[0]);
line(-108.55, -9.55, -102.3, -9.65);
line(-112.97, -27.13, -112.59, -13.32, 0.132);
line(-115.75, -13.19, -112.59, -13.32, 0.32);
line(-109.92, -21.65, -109.09, -18.81, 0.131);
line(-109.09, -18.81, -107.62, -16.41, 0.131);
line(-107.62, -16.41, -105.55, -14.45, 0.131);
line(-105.55, -14.45, -103.56, -13.49, 0.131);
line(-103.56, -13.49, -100.69, -13.39, 0.131);
line(-95.74, -9.69, -60.28, -9.9);
line(-60.28, -9.9, -28.45, -9.95);
line(-29.53, -9.95, -25.1, -9.72);
line(-94.1, -6.27, -87.9, -6.27);
line(-87.9, -6.27, -86.69, -6.27);
line(-86.69, -6.27, -86.7, -5.45, 0.42);
line(-86.7, -4.83, -86.7, -3.9, 0.42);
line(-91.87, -4.77, -88.54, -5.58, 0.22);
line(-91.87, -4.77, -88.54, -3.92, 0.22);
line(-88.54, -5.58, -88.54, -3.92, 0.22);
line(-86.63, -3.76, -65, -5.37, 0.136);
line(-65, -5.37, -54.78, -5.9, 0.136);
for (let j = 0; j < 7; j++) {
  const u = -68.46 + j * 1.88;
  line(u, -3.43, u + 1.63, -5.21 - 0.1 * j, 0.38);
}
// Isolated dividers are measured. Interpolate only the gaps where a car
// hides a stripe between two observed ticks in the northern row.
for (const [index, x] of survey.north.entries()) {
  const tick = (u: number) => {
    line(u, -15.31, u, -13.21, 0.123);
    line(u - 0.31, -13.21, u + 0.31, -13.21, 0.15);
  };
  tick(x);
  if (index && x - survey.north[index - 1] > 8)
    tick((x + survey.north[index - 1]) * 0.5);
}
for (const x of survey.south) {
  line(x, -5.9, x, -3.36, 0.135);
  line(x - 0.29, -5.9, x + 0.29, -5.9, 0.135);
}
// Head of the bay and arrow on the approach to the pedestrian crossing.
for (let i = 0; i < 3; i++)
  line(
    -105.44 + 1.32 * i,
    -14.03 - 0.29 * i,
    -106.14 + 1.32 * i,
    -13.25 - 0.29 * i,
    0.36,
  );
line(-83.2, -11.8, -87.3, -11.8, 0.22);
for (const sign of [-1, 1])
  line(-85.96, -11.8 + sign * 0.44, -87.43, -11.8, 0.24);
line(-84.12, -11.8, -85.14, -12.63, 0.24);
line(-85.14, -12.63, -85.85, -12.63, 0.24);
