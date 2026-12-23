import survey from "./reina-sur.json";
import type { Pair } from "./pilar.ts";
import type { Mark } from "./markings.ts";

const [x, z] = survey.point;
const { yaw } = survey,
  c = Math.cos(yaw),
  s = Math.sin(yaw);
const offset = (
  x: number,
  z: number,
  yaw: number,
  along: number,
  side: number,
): Pair => [
  x + along * Math.cos(yaw) - side * Math.sin(yaw),
  z + along * Math.sin(yaw) + side * Math.cos(yaw),
];
export const southPoint = (u: number, q: number) => offset(x, z, yaw, u, q);
const flight = survey.flights[0];
const bars = flight.bars as number[][];
// Keep the pedestrians centred on the paved crossing. The OSM control
// is on the traffic axis, 2.85 m east of the centre of the wider deck.
const middle = southPoint(0, -2.85);
export const southWalk = {
  node: survey.node,
  axis: { x: 46365.48 + middle[0], z: 10128.6 + middle[1], yaw },
  u: 0,
  half: 7.45,
};
export const southSetback = (edge: number) =>
  edge > 0 ? -bars[0][0] : bars[1][1];
export function southLanding(u: number, v: number) {
  const along = (u - x) * c + (v - z) * s,
    side = (v - z) * c - (u - x) * s;
  return Math.abs(side + 2.85) < 10 ? Math.abs(along) : Infinity;
}
export const southMarks: Mark[] = [];
function line(a: Pair, b: Pair, width: number) {
  southMarks.push({ a, b, width });
}
for (const mark of flight.stripes.slice(0, 14)) {
  const [q, w, [a, b]] = mark as [number, number, number[]];
  line(southPoint(a, q), southPoint(b, q), w);
}
// Only the two bright ends are resolved at the east lip.
for (const [a, b] of flight.fragments)
  line(southPoint(a, 4.14), southPoint(b, 4.14), 0.45);
for (const [j, [lo, hi]] of bars.entries()) {
  const u = (lo + hi) / 2;
  line(
    southPoint(u, j ? -8.1 : 0.21),
    southPoint(u, j ? -0.14 : 4.54),
    hi - lo,
  );
}
for (const [u, q, a, l, w] of flight.bands) {
  if (u < 0) continue; // South group belongs to the next junction.
  const [x, z] = southPoint(u, q);
  line(offset(x, z, a, -l / 2, 0), offset(x, z, a, l / 2, 0), w);
}
export const southGuide: Pair[] = [
  [-291.58, 165.8],
  southPoint(-8, -0.09),
  southPoint(0, 0),
  southPoint(5, -0.12),
  southPoint(10, -0.56),
  southPoint(15, -1.36),
  southPoint(19.45, -2.36),
  southPoint(22.34, -3.28),
  southPoint(25.81, -4.43),
  southPoint(29.17, -5.78),
  southPoint(32.59, -7.04),
  [-266.38, 120.3],
];
for (let i = 1; i < southGuide.length; i++) {
  const a = i === 3 ? southPoint(bars[1][1], -0.09) : southGuide[i - 1];
  const b = i === 2 ? southPoint(bars[0][0], -0.04) : southGuide[i];
  line(a, b, 0.15);
}
export const southHeading = Math.atan2(-37.2, 29.2);
const end = (side: number) =>
  offset(-291.58, 165.8, southHeading, -0.09, side * 3.12);
// Taper both kerbs into the open graph edges. The road boundary under
// parked vehicles is interpolated, not a survey of the pavement width.
export const eastKerb: Pair[] = [
  southPoint(32, -2.86),
  southPoint(28, -1.17),
  southPoint(24, 0.92),
  southPoint(20, 2.14),
  southPoint(16, 3.54),
  southPoint(12, 4.74),
  southPoint(7, 5.43),
  southPoint(5.5, 5.24),
  southPoint(4.1, 4.6),
  southPoint(-4.1, 4.6),
  southPoint(-5.5, 5.46),
  southPoint(-9, 5.98),
  southPoint(-13, 5.57),
  end(1),
];
export const westKerb: Pair[] = [
  end(-1),
  southPoint(-14, -7.23),
  southPoint(-11, -9.6),
  southPoint(-7, -10.16),
  southPoint(-4.1, -10.3),
  southPoint(4.1, -10.3),
  southPoint(8, -10.29),
  southPoint(14, -10.21),
  southPoint(19, -10.15),
  southPoint(23, -10.23),
  southPoint(27, -10.46),
  southPoint(30, -10.88),
  southPoint(32.7, -11.25),
];
