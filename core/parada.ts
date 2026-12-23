import survey from "./parada.json";
import type { Network, Point } from "./network.ts";
import type { Mark } from "./markings.ts";
import type { Parked } from "./parking.ts";
import {
  diegoFrame,
  diegoPoint,
  diegoWay,
  diegoEnd,
  stripContact,
  stripKerbs,
} from "./diego.ts";
import { at } from "./light-frame.ts";
import { blend, ease, groundProfile, interpolate } from "./profile.ts";

const ma = survey.flights[0];
export const paradaNode = survey.crossing;
export const paradaStop = survey.stop;
export const paradaRoof = ma.roof;
const [u, length] = ma.run;
const lo = u - length / 2,
  hi = u + length / 2;
const stripes = ma.bands.map(([q, width]) => ({ q, width, lo, hi }));
export const paradaRow = { node: paradaNode, u, lo, hi, stripes };
const junction = { x: 46248.1, z: 10585.8, yaw: Math.atan2(-28.9, 6) };
const node = diegoFrame(junction);
export const paradaSetback = (edge: number) => {
  const [x, width] = ma.bars[edge > 0 ? 1 : 0];
  return Math.abs(x - node.u) + width / 2;
};
export const paradaStart = diegoEnd,
  paradaTrim = 15;
const end = diegoFrame(at(paradaTrim, 0, junction));
export const paradaEnd = end.u,
  paradaSpan = end.u - node.u;
export const paradaSection = (way: number, z: number) =>
  way === diegoWay && (z === 10641.5 || z === junction.z);
const [origin, rate, axisWidth] = ma.axis!;
export const paradaCentre = (x: number) => origin + rate * x;

const approach = (x: number, dir: number, bus: boolean) => {
  const far = x > 80;
  const raw = far
    ? dir > 0
      ? 3.98 + 0.145 * (x - end.u)
      : -2.16 - 0.088 * (x - end.u)
    : 0.09 + 1.56 * dir;
  const lane =
    paradaCentre(x) + ma.shafts![dir > 0 ? 1 : 0][0] - paradaCentre(72);
  const alignment = blend(
    raw,
    lane,
    far ? ease(x, end.u, 101) : ease(x, paradaStart, 63),
  );
  // Keep the 10.4 m body nearly parallel to the kerb during boarding.
  return bus && dir < 0
    ? blend(alignment, -5.22, ease(x, 46.6, 64.9) * ease(x, 89.6, 71.45))
    : alignment;
};
export function paradaLane(x: number, dir: number, bus = false) {
  const p = diegoPoint(x, approach(x, dir, bus));
  p.yaw +=
    Math.atan2(
      approach(x + 0.02, dir, bus) - approach(x - 0.02, dir, bus),
      0.04,
    ) + (dir < 0 ? Math.PI : 0);
  return p;
}
const east = 5.61,
  west = 4.45;
export const paradaMid = (east - west) / 2,
  paradaHalf = (east + west) / 2;
const eastEdge = [
  [paradaStart, 3.21, 0],
  [48, 10.48, 0],
  [85.8, 10.62, 0],
  [88, east, 0],
  [105, east, 0],
  [end.u, 6.17, 0.23],
];
const westEdge = [
  [paradaStart, -3.03, 0],
  [47, -4.55, 0],
  [52, -4.55, 0],
  [62, -6.82, 0],
  [77.7, -6.82, 0],
  [84, -west, 0],
  [106, -west, 0],
  [end.u, -4.18, 0],
];
export const paradaLip = (x: number, side: number) =>
  interpolate(side > 0 ? eastEdge : westEdge, x);
export const paradaOpening = (x: number, side: number) => side < 0 && x < 45.75;
export const paradaStations = [
  ...new Set(
    [
      ...eastEdge,
      ...westEdge,
      [45.75],
      // Resolve the diagonal ends of the parking bays without long chords.
      ...Array.from({ length: 19 }, (_, j) => [85.75 + j * 0.125]),
      ...Array.from({ length: 285 }, (_, j) => [42.75 + j * 0.25]),
      ...Array.from({ length: 57 }, (_, j) => [95.5 + j * 0.125]),
    ].map((r) => r[0]),
  ),
].sort((a, b) => a - b);
export const paradaKerbs = stripKerbs(
  paradaStations,
  paradaLip,
  paradaOpening,
  u,
);
export function paradaPavement(way: number, p: Point) {
  if (way !== diegoWay) return false;
  const { u: x, q } = diegoFrame(p);
  return (
    x >= paradaStart &&
    x <= end.u &&
    q >= paradaLip(x, -1) &&
    q <= paradaLip(x, 1)
  );
}
export const paradaMarks: (Mark & { yellow?: boolean })[] = stripes.map(
  ({ lo, hi, q, width }) => ({ a: [lo, q], b: [hi, q], width }),
);
for (const [x, width] of ma.bars)
  paradaMarks.push({
    a: [x, paradaCentre(x)],
    b: [x, x > u ? -2.8 : 5.41],
    width,
  });
for (const [a, b] of [
  [43.4, ma.bars[1][0]],
  [ma.bars[0][0], 108.2],
])
  paradaMarks.push({
    a: [a, paradaCentre(a)],
    b: [b, paradaCentre(b)],
    width: axisWidth,
  });
for (const sign of [-1, 1]) {
  const [q, w] = ma.shafts![sign > 0 ? 1 : 0];
  const tip = 72.6 + sign * 2.35;
  paradaMarks.push({
    a: [tip - sign * 4.76, q],
    b: [tip - sign * 0.67, q],
    width: Math.min(w, 0.32),
  });
  for (let j = 0; j < 12; j++) {
    const a = tip - sign * 0.143 * j;
    paradaMarks.push({
      a: [a, q],
      b: [a - sign * 0.144, q],
      width: 0.063 + 0.079 * j,
    });
  }
  // Only reproduce the visible outer outlines of the two worn emblems.
  const oval = (j: number): [number, number] => [
    63.6 + 1.04 * Math.cos((j * Math.PI) / 14),
    q + 0.71 * Math.sin((j * Math.PI) / 14),
  ];
  for (let j = 0; j < 28; j++)
    paradaMarks.push({ a: oval(j), b: oval(j + 1), width: 0.16 });
  for (const x of [106.42, 107.39])
    paradaMarks.push({
      a: [x, -1.62],
      b: [x + 0.58, -1.62 + 1.27 * sign],
      width: 0.196,
    });
}
for (let j = 0; j < 4; j++)
  paradaMarks.push({
    a: [63.32 + 1.08 * j, j % 2 ? -4.46 : -6.29],
    b: [64.4 + 1.08 * j, j % 2 ? -6.29 : -4.46],
    width: 0.129,
    yellow: true,
  });
// Lettering in the same surface mask as the yellow sawtooth and stop lines.
const letters = [
  [
    [0, 0],
    [0, 1],
    [0.77, 1],
    [1, 0.85],
    [1, 0.61],
    [0.77, 0.5],
    [0, 0.5],
    [0.77, 0.5],
    [1, 0.4],
    [1, 0.13],
    [0.82, 0],
    [0, 0],
  ],
  [
    [0, 1],
    [0, 0.13],
    [0.2, 0],
    [0.8, 0],
    [1, 0.13],
    [1, 1],
  ],
  [
    [1, 1],
    [0.16, 1],
    [0, 0.87],
    [0, 0.62],
    [0.16, 0.5],
    [0.84, 0.5],
    [1, 0.38],
    [1, 0.13],
    [0.85, 0],
    [0, 0],
  ],
];
for (const [k, path] of letters.entries()) {
  const place = ([x, y]: number[]): [number, number] => [
    70.1 - 1.42 * y,
    -4.88 - k * 0.58 - 0.38 * x,
  ];
  for (let j = 1; j < path.length; j++)
    paradaMarks.push({
      a: place(path[j - 1]),
      b: place(path[j]),
      width: 0.103,
    });
}
export const paradaContact = stripContact(paradaMarks, u, west, east);
const profile = groundProfile<Network>(40, 115, (x) =>
  diegoPoint(x, paradaCentre(x)),
);
export function paradaHeight(net: Network, x: number, z: number, h: number) {
  const { u: t, q } = diegoFrame({ x, z });
  if (t <= paradaStart || t >= end.u || Math.abs(q) >= 14) return h;
  const weight =
    ease(t, paradaStart, 54) *
    ease(t, end.u, 104) *
    ease(Math.abs(q), 14, 10.2);
  const crown = 0.009 * (Math.hypot(q - paradaCentre(t), 0.42) - 0.42);
  return blend(h, interpolate(profile(net), t) - crown, weight);
}
// Illustrative parking. Keep the west side clear of the swept bus path.
export const paradaCars: Parked[] = [];
for (const [j, x] of [
  49.65, 52.17, 54.69, 57.21, 59.73, 62.25, 67.29, 69.81, 72.33, 74.85, 77.37,
  79.89, 82.41, 84.93,
].entries()) {
  const p = diegoPoint(x, paradaLip(x, 1) - 2.57);
  paradaCars.push({
    ...p,
    index: [2, 8, 1, 5, 0, 4, 3][j % 7],
    yaw: p.yaw + (j % 4 === 0 ? -0.5 : 0.5) * Math.PI + 0.021 * Math.sin(x),
  });
}
