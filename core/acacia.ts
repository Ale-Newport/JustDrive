import type { Network, Point, Pose } from "./network.ts";
import type { Mark } from "./markings.ts";
import type { Parked } from "./parking.ts";
import { at, frame } from "./light-frame.ts";
import { local } from "./mimosa-grid.ts";
import { forkLetters } from "./stop-letters.ts";
import { blend, ease, groundProfile, interpolate } from "./profile.ts";
import { MarkedStop } from "./marked-stop.ts";
import survey from "./acacia.json";

type Pair = [number, number];
const [x0, z0, dx, dz] = survey.axis;
// Station zero is the first crossing. Traffic runs towards positive u.
export const acaciaAxis = { x: x0, z: z0, yaw: Math.atan2(dz, dx) };
// The side street has its own frame, with negative stations before the node.
export const acaciaLane = { x: 45947, z: 9835.7, yaw: Math.atan2(35.9, 34.8) };
export const nearAcacia = (p: Point) =>
  p.x > 45868 && p.x < 46004 && p.z > 9778 && p.z < 9916;
const main = (u: number, q: number) => local(at(u, q, acaciaAxis));
const side = (s: number, t: number) => local(at(s, t, acaciaLane));
const flat = (s: number, t: number): Pair => {
  const { u, q } = frame(at(s, t, acaciaLane), acaciaAxis);
  return [u, q];
};

const [ma, prior, old] = survey.flights;
const median = (values: number[]) => {
  const row = values.slice().sort((a, b) => a - b);
  return (row[(row.length - 1) >> 1] + row[row.length >> 1]) / 2;
};
// A car covers two stripes of the first crossing in 2018 and the shade of
// the block hides one in the newest image. 2021 has all six. The second
// crossing is complete in the newest image, but its bar is not. Take the
// line from there and stop it at the kerb instead of at the parked car.
const lips = [
  [-3.15, 3.02],
  [-3.45, 2.69],
];
const bars = [ma.walks[0].bar!, ma.walks[1].bar!];
export const acaciaWalks = [prior.walks[0], ma.walks[1]].map((walk, i) => {
  const [node, station] = survey.sites[i];
  const [lo, hi] = lips[i];
  const mean = (k: number) =>
    walk.stripes.reduce((a, r) => a + r[k], 0) / walk.stripes.length;
  const u = station + (mean(3) + mean(4)) / 2;
  const marks: Mark[] = walk.stripes.map(([, t, width, a, b]) => ({
    a: main(station + a, t),
    b: main(station + b, t),
    width,
  }));
  const [s, width, a, b] = bars[i];
  const stops: Mark[] = [
    {
      a: main(station + s, Math.max(a, lo + 0.12)),
      b: main(station + s, Math.min(b, hi - 0.12)),
      width,
    },
  ];
  const setback = width / 2 - s;
  return {
    node,
    axis: at(u, (lo + hi) / 2, acaciaAxis),
    half: (hi - lo) / 2,
    u: 0,
    marks,
    stops,
    setback,
    setbacks: [setback, setback],
  };
});
export type AcaciaMark = Mark & { yellow?: boolean };
export const acaciaPaint: AcaciaMark[] = acaciaWalks.flatMap((w) => [
  ...w.marks,
  ...w.stops,
]);
const line = (a: Pair, b: Pair, width = 0.13, yellow?: boolean) =>
  acaciaPaint.push({ a, b, width, ...(yellow && { yellow }) });

// The line closes the whole mouth in the three flights, with one arrow
// to the left. OpenStreetMap still describes a two-way street.
const halts = survey.flights.map((f) => f.stop);
export const acaciaBar = {
  s: median(halts.map((h) => h.bar[0])),
  width: median(halts.map((h) => h.bar[1])),
};
line(
  side(acaciaBar.s, median(halts.map((h) => h.bar[2]))),
  side(acaciaBar.s, 3.05),
  acaciaBar.width,
);
const word = {
  s: median(halts.map((h) => (h.word[0] + h.word[1]) / 2)),
  t: (halts[0].word[2] + halts[0].word[3]) / 2,
};
for (const [i, letter] of forkLetters.entries()) {
  const path = letter
    .split(" ")
    .map((p) =>
      side(
        word.s + (2 - Number(p[1])) * 0.36,
        word.t + (Number(p[0]) - 1 + (i - 1.5) * 3.1) * 0.184,
      ),
    );
  for (let k = 1; k < path.length; k++) line(path[k - 1], path[k]);
}
// Arrow read by eye on the newest image. Strokes simplify its head.
line(side(-13, -0.02), side(-10.4, -0.02), 0.16);
line(side(-10.45, 0), side(-9.62, -0.58), 0.16);
line(side(-9.66, -0.62), side(-9.42, -0.62), 0.62);
line(side(-9.42, -0.62), side(-9.12, -0.62), 0.4);
line(side(-9.12, -0.62), side(-8.76, -0.62), 0.18);
// Reserved bay before the first line. It appears after the 2018 flight.
line(main(-11.2, 0.92), main(-4.56, 0.92));
line(main(-11.2, 0.92), main(-11.2, 2.72));
line(main(-9.62, 0.92), main(-9.62, 2.72));
line(main(-11.02, 2.58), main(-9.74, 1.16));

// Worn boxes in front of the vehicle entrances. Use each end wherever a
// parked car leaves it visible, and the kerb for the far side.
export const acaciaEntrances = [0, 1, 2].map((i) => {
  const end = (k: number) =>
    median(
      survey.flights
        .map((f) => f.boxes[i][k])
        .filter((v): v is number => v !== null),
    );
  const a = end(0),
    b = end(1);
  const half = [3.2, 3.1, 3.02][i];
  for (const q of [1.02, half - 0.16]) line(main(a, q), main(b, q), 0.13, true);
  for (const u of [a, b]) line(main(u, 1.02), main(u, half - 0.16), 0.13, true);
  return { u: (a + b) / 2, reach: (b - a) / 2, half };
});
// Distance along the kerb in the profile of the dropped crossings.
export function entranceStation(p: Point) {
  if (!nearAcacia(p)) return;
  const { u, q } = frame(p, acaciaAxis);
  if (q < 1.5) return;
  for (const e of acaciaEntrances) {
    const d = Math.max(0, Math.abs(u - e.u) - e.reach + 2.1);
    if (d < 3.2) return { d: Math.sign(u - e.u) * d, q, half: e.half };
  }
}

// Each row holds a point of the kerb and the matching one at the back of
// the pavement, up to the footprints. The bays are recessed, so a constant
// width would cross itself on every corner.
type Row = [number, number, number, number];

export const hortensiaWay = 393394233,
  acaciaWay = 159546269;
export const hortensiaSeam = { left: -2.95, right: 3.35 };
// Nardo ends its deck on station 19 of the original link.
const joint = { x: 45866.1, z: 9920.1, yaw: acaciaAxis.yaw };
const seam = frame(at(19, 0, joint), acaciaAxis).u;
function ordinary(d: number, t: number, x: number, z: number, yaw: number) {
  const { u, q } = frame(at(d, t, { x, z, yaw }), acaciaAxis);
  return [u, q] as Pair;
}
const last = (sign: number) =>
  ordinary(10, sign * 1.56, 45984, 9796.7, Math.atan2(-10, 10));
const first = (sign: number) =>
  ordinary(6, sign * 3.12, 45912.2, 9799.8, acaciaLane.yaw);
const wall = (u: number) => -7.22 - 0.005 * (u + 76);
const west = (u: number, q: number): Row => [u, q, u, wall(u)];
const east = (u: number, q: number): Row => [
  u,
  q,
  u,
  -6.98 - 0.0155 * (u - 20),
];
const south = (u: number, q: number, w = 5.6): Row => [u, q, u, w];
const lane = (s: number, t: number, w: number): Row => [
  ...flat(s, t),
  ...flat(s, w),
];
// Crossing stations have vertices at every change of the ramp.
const steps = [
  -4.8, -3.12, -2.77, -2.42, -2.1, -1, 0, 1, 2.1, 2.42, 2.77, 3.12,
];
const crossing = (i: number, sign: number) => {
  const { u } = frame(acaciaWalks[i].axis, acaciaAxis);
  return [...steps, 4.8].map((d): Pair => [u + d, lips[i][(sign + 1) / 2]]);
};
// Kerbs follow the measured stations. The left bay starts at u=-97 in the
// images, but an imported footprint takes that pavement until u=-83.
const rows: Row[][] = [
  [
    [seam, hortensiaSeam.left, seam, -5.33],
    [-84.2, -3.05, -84.2, -5.33],
    [-82.8, -3.12, -82.9, -7.1],
    west(-81.6, -3.9),
    west(-80.8, -4.7),
    west(-79.8, -4.95),
    west(-60, -4.86),
    west(-20, -4.95),
    west(-8.6, -4.94),
    west(-7.5, -4.6),
    west(-6.7, -3.6),
    west(-5.6, -3.17),
    ...crossing(0, -1).map(([u, q]) => west(u, q)),
    [6.4, -3.15, 1.7, wall(1.7)],
    [7.7, -3.24, 2.5, -7.6],
    [8.62, -3.66, 3.3, -7.95],
    [9.42, -4.72, 4.3, -8.95],
    [9.94, -6, 5.35, -10],
    lane(-7.4, 1.72, 6.1),
    lane(-9, 1.61, 6.2),
    lane(-12.6, 1.61, 6.2),
    lane(-13.15, 1.75, 6.2),
    lane(-13.6, 3.35, 6.2),
    lane(-14.3, 3.62, 6.2),
    lane(-18.1, 3.62, 6.2),
    lane(-18.8, 3.35, 6.2),
    lane(-19.25, 1.75, 6.2),
    lane(-19.8, 1.61, 6.2),
    lane(-30.3, 1.61, 6.2),
    lane(-30.85, 1.75, 6.2),
    lane(-31.3, 3.35, 6.2),
    lane(-32, 3.62, 6.2),
    lane(-36, 3.62, 6.2),
    lane(-36.7, 3.35, 6.2),
    lane(-37.15, 1.75, 6.2),
    lane(-37.7, 1.61, 6.2),
    lane(-41, 1.61, 6.2),
    lane(-42.4, 2.12, 6.2),
    lane(-43.3, 2.84, 6.2),
    [...first(1), ...flat(-44, 6.2)],
  ],
  [
    [...first(-1), ...flat(-44, -4.3)],
    lane(-43.2, -2.5, -4.2),
    lane(-41.8, -1.84, -4.1),
    lane(-40, -1.75, -4.08),
    lane(-9.6, -1.75, -4.05),
    [13.78, -7.7, 16.45, -8.75],
    [14.16, -6, 17.1, -7.75],
    [15, -4.72, 17.9, -7.1],
    [16.12, -3.66, 18.7, -6.97],
    [17.6, -3.2, 19.4, -6.97],
    [19, -3.12, 20.1, -6.98],
    east(21, -3.15),
    east(21.7, -3.95),
    east(22.3, -4.95),
    east(23.2, -5.24),
    east(40, -5.25),
    east(53.2, -5.28),
    east(54.1, -4.95),
    east(54.8, -3.85),
    east(55.8, -3.47),
    ...crossing(1, -1).map(([u, q]) => east(u, q)),
    east(72.2, -3.24),
    east(73.9, -2.68),
    [...last(-1), last(-1)[0], -4.6],
  ],
  [
    [...last(1), last(1)[0], 3.4],
    south(73.9, 1.55, 4.1),
    south(72.2, 2.42, 5),
    ...crossing(1, 1)
      .reverse()
      .map(([u, q]) => south(u, q)),
    south(54, 2.7),
    south(40, 2.74),
    south(30, 2.8),
    south(20, 2.87),
    south(12, 2.99),
    south(9.3, 3.02),
    ...crossing(0, 1)
      .reverse()
      .map(([u, q]) => south(u, q)),
    south(-14, 3.06),
    south(-24.4, 3.1),
    south(-33.2, 3.1),
    south(-59.9, 3.2),
    south(-68.4, 3.2),
    south(-80, 3.3),
    [seam, hortensiaSeam.right, seam, 6.4],
  ],
];
const dense = rows.map((row) => [
  row[0],
  ...row.slice(1).flatMap((b, i) => {
    const a = row[i],
      n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.74);
    return Array.from(
      { length: n },
      (_, j) => b.map((v, k) => blend(a[k], v, (j + 1) / n)) as Row,
    );
  }),
]);
export const acaciaRims = dense.map((row) => row.map(([u, q]) => main(u, q)));
export const acaciaBacks = dense.map((row) =>
  row.map(([, , u, q]) => main(u, q)),
);
export const acaciaOutline = acaciaRims.flat();
export function acaciaTrim(i: number, length: number) {
  if (i >= 159652 && i <= 159655) return { start: 0, end: 0 };
  if (i === 159656) return { start: 10, end: length };
  if (i === 56949) return { start: 0, end: 6 };
  // The entrance continues behind the pavement, over the dropped kerb.
  if (i === 239189) return { start: 5.75, end: length };
}

// One lane between the two bays. Return to the imported line on the last
// link, where the street splits around the hatched island.
const guide = [
  [-102, 0, 0],
  [-80, -0.9, 0],
  [24, -0.9, 0],
  [40, -1.2, 0],
  [46, -1.2, 0],
  [65.52, -0.795, 0.018],
];
const single = -0.07;
export const acaciaCentre = (u: number) => interpolate(guide, u);
export function acaciaPose(p: Pose, i: number): Pose {
  if (i >= 159652 && i <= 159655) {
    const { u } = frame(p, acaciaAxis);
    if (u < -102) return p;
    const slope = (acaciaCentre(u + 0.05) - acaciaCentre(u - 0.05)) / 0.1;
    return {
      ...at(u, acaciaCentre(u), acaciaAxis),
      yaw: acaciaAxis.yaw + Math.atan(slope),
    };
  }
  if (Math.abs(i) === 56949) {
    const { u: s } = frame(p, acaciaLane);
    const from = Math.sign(i) * 1.56;
    const t = Math.max(0, Math.min(1, (s + 48.5) / 10.5));
    const slope = ((single - from) * 6 * t * (1 - t)) / 10.5;
    return {
      ...at(s, blend(from, single, ease(s, -48.5, -38)), acaciaLane),
      yaw: acaciaLane.yaw + (i < 0 ? Math.PI : 0) + Math.atan(slope),
    };
  }
  return p;
}

// The centre of the car waits half a metre short of the painted line.
export const acaciaHold = acaciaBar.s - acaciaBar.width / 2 - 2.5 - 0.5;
export function acaciaClearance(p: Pose, length: number, width: number) {
  const { u } = frame(p, acaciaLane),
    yaw = p.yaw - acaciaLane.yaw;
  return (
    acaciaBar.s -
    acaciaBar.width / 2 -
    u -
    0.5 * (length * Math.abs(Math.cos(yaw)) + width * Math.abs(Math.sin(yaw)))
  );
}
export class AcaciaStop extends MarkedStop {
  constructor() {
    super([56949], acaciaClearance);
  }
}

// Smooth the two grades from the terrain model separately. Leave the
// raised block of the side street out of the main street's crossfall.
const street = groundProfile<Network>(-105, 92, (u) => at(u, -0.9, acaciaAxis));
const branch = groundProfile<Network>(-62, 6, (s) => at(s, 0, acaciaLane));
const crown = (d: number) => (Math.hypot(d, 0.83) - 0.83) * 0.015;
export function acaciaHeight(net: Network, p: Point, base: number) {
  const { u, q } = frame(p, acaciaAxis);
  if (u < -104 || u > 90 || q > 13 || q < -62) return base;
  const { u: s, q: t } = frame(p, acaciaLane);
  const near = ease(Math.abs(t), 9.5, 4.6);
  // The branch ends under the main street, before the opposite pavement.
  const k = near * ease(s, -60, -47) * ease(s, 7, 2);
  if (k)
    base = blend(
      base,
      interpolate(branch(net), s) - crown(t) * ease(s, -2, -9),
      k,
    );
  // Bring the side street to the grade of the main one over nineteen
  // metres. A shorter blend twists the wheels in the middle of the turn.
  const verge = ease(Math.abs(q + 1), 12, 6.6),
    mouth = q < 0 ? blend(verge, ease(q, -20, -1), near) : verge;
  // Nardo still owns the surface while this profile takes over.
  const w = ease(u, -104, -94) * ease(u, 90, 74) * mouth;
  if (w) base = blend(base, interpolate(street(net), u) - crown(q + 0.9), w);
  return base;
}

// Spacing similar to the ordinary streets, on the pavement and clear of
// the entrances. The images do not show where the real posts stand.
export const acaciaPosts = [
  ...[-75, -45, -17.6, 15, 47].map((u): [number, number, number] => [
    ...main(u, u < 0 ? 3.75 : 3.45),
    acaciaAxis.yaw + Math.PI / 2,
  ]),
  [...side(-25, 2.2), acaciaLane.yaw + Math.PI / 2] as [number, number, number],
];

// Occupancy and models are estimates. Keep the entrances, the crossings,
// the reserved bay and the sight lines from the side street clear.
export const acaciaCars: Parked[] = [];
const add = (p: Pose, index: number) => acaciaCars.push({ ...p, index });
for (const [i, u] of [
  -75.6, -69.8, -64.1, -52.4, -46.7, -40.8, -29.1, -23.3, -17.5,
].entries())
  add(at(u, -3.84, acaciaAxis), [1, 4, 0, 6, 3, 1, 8, 0, 2][i]);
for (const [i, u] of [
  -78.1, -72.2, -56.3, -50.6, -44.8, -39, -20.6, -14.9, 22.4, 28.1, 39.8, 45.6,
].entries())
  add(
    at(u, (u < 0 ? 3.1 : 2.76) - 1.13, acaciaAxis),
    [0, 3, 1, 4, 8, 2, 0, 6, 1, 0, 4, 3][i],
  );
for (const [i, u] of [27.2, 32.9, 38.7, 50.1].entries())
  add(at(u, -4.16, acaciaAxis), [4, 0, 1, 3][i]);
add(at(-16.2, 2.5, acaciaLane), 0);
add(at(-34, 2.5, acaciaLane), 1);
