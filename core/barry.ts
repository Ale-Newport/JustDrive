import { MarkedStop } from "./marked-stop.ts";
import survey from "./barry.json";
import { beside, plazaPoint } from "./barranco.ts";
import type { Parked } from "./parking.ts";
import type { Pose } from "./network.ts";
import type { Pair } from "./pilar.ts";
import type { Mark } from "./markings.ts";
import { frame } from "./light-frame.ts";

export const barryWays = survey.ways;
const [now, previous] = survey.flights;
const middle = (pair: number[]) => (pair[0] + pair[1]) / 2;
export const barryWalks = now.crossings.map(({ yaw }, i) => {
  const [x, z] = survey.points[i];
  return {
    node: survey.nodes[i],
    axis: plazaPoint(x, z, yaw),
    u: i ? 0.1 : -0.5,
    half: i ? 3.14 : 4.65,
    at: (s: number, q: number) => beside(x, z, yaw, s, q),
  };
});
const [east, west] = barryWalks;
const E = east.at,
  W = west.at;
export function barryLanding(x: number, z: number) {
  for (const w of barryWalks) {
    const { u, q } = frame(plazaPoint(x, z), w.axis);
    if (Math.abs(q) < w.half + 1 && Math.abs(u - w.u) < 3)
      return Math.abs(u - w.u);
  }
  return Infinity;
}
const bars = now.crossings[1].bars;
export function barrySetback(node: number, edge: number) {
  // On Barry the graph runs away from the STOP. On Pilar the positive
  // direction runs towards the bend. No complete approach bar at Pilar.
  if (node === west.node) return edge < 0 ? -bars[0].span[0] : bars[1].span[1];
  if (node === east.node) return edge > 0 ? 3.86 : 2.88;
}

const [x, z] = survey.points[2];
const B = (s: number, q: number) => beside(x, z, 0.574, s, q);
export const barryStop = survey.stop;
export const barryAxis = plazaPoint(x, z, 0.574);
const [start, end] = now.bar.span;
export const barryPole = plazaPoint(...B(2.62, 4.42));
export function barryGap(p: Pose, length: number, width: number) {
  const yaw = p.yaw - barryAxis.yaw;
  return (
    start -
    frame(p, barryAxis).u -
    0.5 * (length * Math.cos(yaw) + width * Math.abs(Math.sin(yaw)))
  );
}

export class BarryStop extends MarkedStop {
  constructor() {
    super([-57014, -57013], barryGap);
  }
}
export const barryMarks: Mark[] = [];
function line(a: Pair, b: Pair, width = 0.142) {
  barryMarks.push({ a, b, width });
}
for (const [i, c] of now.crossings.entries()) {
  const { at } = barryWalks[i];
  for (const [j, stripe] of c.stripes.entries()) {
    const [q, width, current] = stripe as [number, number, number[] | null];
    // Reconstruct only missing endpoints from the complete 2021 profile.
    const [lo, hi] =
      current ?? (previous.crossings[i].stripes[j][2] as number[]);
    line(at(lo, q), at(hi, q), width);
  }
}
for (const { span, lateral } of bars) {
  const u = middle(span);
  line(W(u, lateral[0]), W(u, lateral[1]), span[1] - span[0]);
}
const centre = middle(now.bar.span);
line(
  B(centre, now.bar.lateral![0]),
  B(centre, now.bar.lateral![1]),
  end - start,
);
// Parked cars represent occupancy, not a reconstruction of individual vehicles.
export const barryCars: Parked[] = [
  { ...plazaPoint(...W(-9.45, 3.98), 0.54), index: 0 },
  { ...plazaPoint(...W(-15.27, 3.98), 0.53), index: 2 },
  { ...plazaPoint(...W(-14.86, -3.98), Math.PI + 0.531), index: 1 },
];
const westAngle = Math.atan2(42.7, 73);
const westEnd = (q: number) => beside(-280.18, -53.7, westAngle, -24.08, q);
const eastEnd = (q: number) =>
  beside(-239.48, -67.5, Math.atan2(19.4, -18.2), -0.08, q);
line(westEnd(0), W(-2.31, 0));
line(W(2.37, 0), B(centre, 0));
line(E(-2.9, 0), eastEnd(0));
line([-265.98, -37.3], [-265.2, -39.51]);
for (const [a, b] of [
  [-262.94, -42.25],
  [-261.56, -44.5],
  [-260.16, -46.71],
]) {
  line([a, b], [a + 0.87, b - 1.42]);
}

// Kerbs progress clockwise, with gaps only at the two joins to unmodified streets.
// The west mouth opens out from the six-stripe crossing towards the STOP.
export const barrySouth: Pair[] = [
  [-269.19, -40.38],
  [-269.91, -42.12],
  [-271.16, -43.58],
  [-272.97, -45.05],
  W(4.08, 3.14),
  W(2.42, 3.14),
  W(-2.64, 3.14),
  W(-4.83, 3.18),
  W(-6.3, 4.7),
  W(-8.1, 5.02),
  W(-18.41, 4.97),
  westEnd(3.12),
];
export const barryNorth: Pair[] = [
  westEnd(-3.12),
  W(-18.41, -4.97),
  W(-9.85, -4.97),
  W(-7.23, -4.31),
  W(-5.18, -3.22),
  W(-2.58, -3.14),
  W(2.55, -3.14),
  W(5.52, -3.18),
  [-271.46, -51.99],
  [-269.25, -51.36],
  [-267.13, -51.31],
  [-265.43, -51.71],
  [-263.83, -52.52],
  E(5.68, 4.6),
  E(2.26, 4.65),
  E(-3.27, 4.65),
  E(-11.46, 4.61),
  eastEnd(3.12),
];
export const barryCourt: Pair[] = [
  eastEnd(-3.12),
  E(-11.46, -4.65),
  E(-3.29, -4.65),
  E(2.28, -4.65),
  E(5.24, -4.75),
  [-257.01, -45.67],
  [-258.42, -43.87],
  [-260.17, -40.86],
  [-261.33, -38.65],
];
