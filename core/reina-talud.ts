import survey from "./reina-talud.json";
import type { Pair } from "./pilar.ts";
import type { Mark } from "./markings.ts";

const [x, z] = survey.point;
const { yaw } = survey,
  c = Math.cos(yaw),
  s = Math.sin(yaw);
export const hillPoint = (u: number, q: number): Pair => [
  x + c * u - s * q,
  z + s * u + c * q,
];
const [X, Z] = hillPoint(-0.84, 0.53);
export const hillWalk = {
  node: survey.node,
  axis: { x: 46365.48 + X, z: 10128.6 + Z, yaw },
  u: 0,
  half: 6.16,
};
export function hillLanding(a: number, b: number) {
  const dx = a - X,
    dz = b - Z;
  return Math.abs(Math.abs(dz * c - dx * s) - hillWalk.half) < 0.13
    ? Math.abs(c * dx + s * dz)
    : Infinity;
}
const current = survey.flights[0];
const bars = current.bars as number[][];
export const hillSetback = (edge: number) =>
  edge > 0 ? -bars[0][0] : bars[1][1];
export const hillStripes: Mark[] = (
  current.stripes as [number, number, number[]][]
).map(([q, width, [a, b]]) => ({
  a: hillPoint(a, q),
  b: hillPoint(b, q),
  width,
}));
export const hillBars: Mark[] = bars.map(([lo, hi, q, r]) => {
  const u = 0.5 * (lo + hi);
  return { a: hillPoint(u, q), b: hillPoint(u, r), width: hi - lo };
});
export const approachHeading = Math.atan2(-33, 33.4);
const C = Math.cos(approachHeading),
  S = Math.sin(approachHeading);
export const bendPoint = (u: number, q: number): Pair => [
  -390.38 + C * u - S * q,
  271.8 + S * u + C * q,
];
export const hillBands: Mark[] = current.bands.map(([lo, hi, q, r]) => {
  const u = 0.5 * (lo + hi);
  return { a: bendPoint(u, q), b: bendPoint(u, r), width: hi - lo };
});
// The centre stripe is an estimate. Leave the two pedestrian crossings
// clear. Do not assign a height to any of the eight transverse bands.
const guide: Pair[] = [
  hillPoint(4.09, 0.5),
  hillPoint(8, 0.53),
  hillPoint(13, 0.79),
  bendPoint(0, 0.27),
  bendPoint(11.6, 0.18),
  bendPoint(24, 0.43),
  bendPoint(42.97, 0.45),
];
export const hillMarks: Mark[] = [
  ...hillStripes,
  ...hillBars,
  ...hillBands,
  { a: hillPoint(-16.94, 0.27), b: hillPoint(-5.34, 0.5), width: 0.142 },
  ...guide.slice(1).map((b, j) => ({ a: guide[j], b, width: 0.142 })),
];
export const entranceHeading = Math.atan2(-18.6, 13.6);
const opening = (side: number) =>
  hillPoint(
    -17.08 * Math.cos(entranceHeading - yaw) -
      side * 3.12 * Math.sin(entranceHeading - yaw),
    -17.08 * Math.sin(entranceHeading - yaw) +
      side * 3.12 * Math.cos(entranceHeading - yaw),
  );
export const hillEast: Pair[] = [
  bendPoint(36, 6.83),
  bendPoint(28, 6.82),
  bendPoint(16, 6.58),
  bendPoint(6, 6.31),
  bendPoint(0.1, 6.05),
  hillPoint(12.4, 6.84),
  hillPoint(7.5, 6.72),
  hillPoint(3.9, 6.69),
  hillPoint(-5.58, 6.69),
  hillPoint(-8.1, 6.36),
  hillPoint(-11.4, 5.51),
  hillPoint(-14.55, 4.19),
  opening(1),
];
export const hillWest: Pair[] = [
  opening(-1),
  hillPoint(-14, -3.22),
  hillPoint(-11, -4.47),
  hillPoint(-8, -5.38),
  hillPoint(-5.58, -5.63),
  hillPoint(3.9, -5.63),
  hillPoint(11.4, -5.47),
  bendPoint(-0.14, -5.43),
  bendPoint(12, -5.59),
  bendPoint(26, -5.46),
  bendPoint(36, -5.53),
];
export const hillGuide: Pair[] = [
  hillPoint(0, 0),
  hillPoint(6.6, 0.025),
  hillPoint(13, 0.22),
  bendPoint(0, 0),
  bendPoint(7, 0),
  bendPoint(31, 0),
  [-356.98, 238.8],
];
