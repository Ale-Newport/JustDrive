import survey from "./pirez-rise.json";
import { at, frame } from "./light-frame.ts";
import { albahaca, curbSegments, type Rim } from "./pirez.ts";
import { blend, ease, interpolate } from "./profile.ts";
import { support, type Patch } from "./surface.ts";
import type { Mark } from "./markings.ts";
import type { Network, Point, Pose } from "./network.ts";

export { survey as riseSurvey };
export const riseNode = survey.site.node;
export const riseEnd = 16;
export const riseStart = 15.6;
const exit = Math.atan2(35.3, 13.6);
const axis = survey.site;
const middle =
  (survey.crossings[0].stripes[0]!.q + survey.crossings[0].stripes[5]!.q) / 2;
export const riseAxis = at(0, middle, axis);
const stripes = survey.crossings[0].stripes.map((p) => ({
  ...p!,
  q: p!.q - middle,
}));
export const riseRow = {
  node: riseNode,
  stripes,
  u: 1,
  lo: Math.min(...stripes.map((p) => p.lo)),
  hi: Math.max(...stripes.map((p) => p.hi)),
};
export function riseSetback(edge: number) {
  const [x, width] = survey.crossings[0].bars[edge > 0 ? 0 : 1]!;
  return Math.abs(x) + width / 2;
}
const xy = (p: Point): [number, number] => {
  const { u, q } = frame(p, albahaca);
  return [u, q];
};

// The north end matches the lot exactly. The coordinate of the road node
// stays at 96.3 even though the painted crossing is one metre uphill.
const fromCurb = (t: number) => {
  const pts = survey.kerbs[0].road.filter(([z]) => Math.abs(t - z) <= 2);
  return pts.reduce((s, [, x]) => s + x, 0) / pts.length + 3.12;
};
const knots: [number, Pose][] = [
  [riseStart, { x: 46043.8, z: 10715.6, yaw: Math.PI / 2 }],
  ...(
    [
      [28, 0],
      [40, -0.054],
      [59, -0.06],
      [73, -0.082],
      [84, -0.11],
    ] as const
  ).map(([z, s]): [number, Pose] => [
    z,
    {
      x: 46000 + fromCurb(z) - (z === 84 ? 0.54 : z === 73 ? 0.14 : 0),
      z: 10700 + z,
      yaw: Math.atan2(1, s),
    },
  ]),
  [95, at(-1.3, 0, riseAxis)],
  [100.3, at(4, 0, riseAxis)],
  [96.3 + riseEnd, at(riseEnd, 0, { ...axis, yaw: exit })],
];
const xs = knots.map(([t, p]) => [t, p.x, Math.cos(p.yaw)]);
const zs = knots.map(([t, p]) => [t, p.z, Math.sin(p.yaw)]);
export function riseLane(t: number, side: number): Pose {
  const x = interpolate(xs, t),
    z = interpolate(zs, t);
  const yaw =
    t <= riseStart
      ? Math.PI / 2
      : t >= 96.3 + riseEnd
        ? exit
        : Math.atan2(
            interpolate(zs, t + 0.001) - interpolate(zs, t - 0.001),
            interpolate(xs, t + 0.001) - interpolate(xs, t - 0.001),
          );
  const p = at(0, side * 1.56, { x, z, yaw });
  if (side < 0) p.yaw += Math.PI;
  return p;
}
export function riseLink(z: number) {
  if (Math.abs(z - 10707.6) < 0.06) return 0;
  if (Math.abs(z - 10719.3) < 0.06) return 1;
  if (Math.abs(z - 10786.8) < 0.06) return 2;
  if (Math.abs(z - 10796.3) < 0.06) return 3;
  return -1;
}
const nodes = [7.6, 19.3, 86.8, 96.3, 96.3 + Math.hypot(35.3, 13.6)];
export function risePose(a: Point, t: number, dir: number) {
  const j = riseLink(a.z);
  if (j < 0) return;
  const s = blend(nodes[j], nodes[j + 1], dir > 0 ? t : 1 - t);
  if (s < riseStart || s > 96.3 + riseEnd) return;
  return riseLane(s, dir);
}
const west = [
  [15.6, 2.1, 0],
  [24, 1.66, 0],
  [46, 1.35, 0],
  [58, 1.77, 0.12],
  [71, 4.14, 0.24],
  [81, 7.26, 0],
  [87, 7.2, -0.12],
  [94, 3.54, -0.48],
  [102, 1.74, 0],
  [112.3, 2.1, 0],
];
const east = [
  [15.6, 2.1, 0],
  [22, 1.17, 0],
  [77, 1.12, 0],
  [91, 1.46, 0.21],
  [97, 3.12, 0],
  [104, 1.28, 0],
  [112.3, 2.1, 0],
];
const clear = (s: number) => Math.max(0, riseRow.lo - s, s - riseRow.hi);
const edgeHeight = (s: number) => 0.022 + 0.122 * Math.min(1, clear(s) / 1.07);
export function riseSlab(s: number, d: number) {
  const lip =
    edgeHeight(s) - 0.008 * Math.max(0, Math.min(1, (d - 0.18) / 0.06));
  return blend(lip, 0.144, Math.min(1, Math.max(0, (d - 0.84) / 1.7)));
}
const cuts = [
  riseStart,
  85,
  91.2,
  93.2,
  96.3 + riseRow.lo - 1.07,
  96.3 + riseRow.lo,
  97.08,
  97.52,
  96.3 + riseRow.hi,
  96.3 + riseRow.hi + 1.07,
  102,
  96.3 + riseEnd,
].sort((a, b) => a - b);
export const riseStations = [cuts[0]];
for (let j = 1; j < cuts.length; j++) {
  const n = Math.ceil((cuts[j] - cuts[j - 1]) / 0.54);
  for (let i = 1; i <= n; i++)
    riseStations.push(blend(cuts[j - 1], cuts[j], i / n));
}
export const halfRise = 3.12;
export const riseRims = [-1, 1].map((side) =>
  riseStations.map((t): Rim => {
    const c = riseLane(t, 0);
    const station = t - 96.3;
    const depth = interpolate(side < 0 ? east : west, t);
    return {
      station,
      depth,
      height: edgeHeight(station),
      branch: false,
      dark: false,
      edge: xy(at(0, side * halfRise, c)),
      back: xy(at(0, side * (halfRise + depth), c)),
    };
  }),
);
export const riseSegments = curbSegments(riseRims);

// End the west wall at the opening of the path beside the pitches.
export const pathBreak = { start: -10, end: -7 };
const westCorner = riseRims[1]
  .filter((r) => r.station <= pathBreak.start)
  .at(-1)!;
export const pathCorner = at(...westCorner.back, albahaca);
export const riseMarks: Mark[] = [];
export const riseGrates: Mark[] = [];
function line(a: Point, b: Point, width: number, array = riseMarks) {
  array.push({ a: xy(a), b: xy(b), width });
}
for (const { lo, hi, q, width } of stripes)
  line(at(lo, q, riseAxis), at(hi, q, riseAxis), width);
for (const [i, bar] of survey.crossings[0].bars.entries()) {
  const [u, w] = bar!;
  const s = i ? -1 : 1;
  line(at(u, s * 0.12, riseAxis), at(u, s * 2.85, riseAxis), w);
}
// Only the modern photograph resolves the arrow shaft.
const arrow = {
  x: 46000 + survey.kerbs[0].arrow.x,
  z: 10760.46,
  yaw: Math.PI / 2 + 0.065,
};
line(at(-1.96, 0, arrow), at(1.47, 0, arrow), 0.15);
for (let i = 0; i < 5; i++) {
  const h = 0.45 - 0.092 * i,
    d = 1.13 + 0.233 * i;
  line(at(d, -h, arrow), at(d, h, arrow), 0.26);
}
for (const [t, side] of [
  [22, 1],
  [31, -1],
  [47, 1],
  [60, -1],
  [72, 1],
  [87, -1],
  [91, 1],
  [103, -1],
]) {
  const c = riseLane(t, 0);
  line(at(-0.39, side * 2.88, c), at(0.39, side * 2.88, c), 0.34, riseGrates);
}
export function riseRamp(
  p: Point,
  heading: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  const { u, q } = frame(p, riseAxis);
  const d = Math.abs(q) - halfRise;
  if (clear(u) > 3.34 || d < -0.44 || d > 5.84) return;
  const fade = (x: number, y: number) =>
    ease(clear(x), 3.1, 1.07) * ease(y, 5.6, 2.54);
  const rise = (x: number, y: number) => {
    const depth = Math.abs(y) - halfRise;
    return riseSlab(x, depth) * ease(depth, -0.2, 0.2) * fade(x, depth);
  };
  support(
    u,
    q,
    heading - riseAxis.yaw,
    patch,
    tread,
    steer,
    scale,
    () => halfRise,
    rise,
    fade(u, d),
  );
}

// Sample the same pre-existing formation once along the centreline. A
// bridge between two filtered slopes prevents a shock at the graph node
// where the straight northern link gives way to the much steeper ramp.
type Ground = (x: number, z: number) => number;
function profile(ground: Ground) {
  const ys = Array.from({ length: 69 }, (_, i) => {
    const p = riseLane(i * 2, 0);
    return ground(p.x, p.z);
  });
  const mid = ys
    .slice(2, -2)
    .map(
      (_, i) =>
        (ys[i] + 4 * ys[i + 1] + 6 * ys[i + 2] + 4 * ys[i + 3] + ys[i + 4]) /
        16,
    );
  const approach = mid
    .slice(1, -1)
    .map((h, i) => [(i + 3) * 2, h, (mid[i + 2] - mid[i]) / 4])
    .filter(([s]) => s <= 76);
  // Where the two decks join there can only be one road height. Anchor
  // both the ordinate and slope on Alférez before the two kerbs overlap.
  const upperX = (z: number) => 46059 - ((z - 10797.8) * 3.9) / 33.8;
  const samples = Array.from({ length: 44 }, (_, i) => {
    const z = 10766 + 2 * i;
    return ground(upperX(z), z);
  });
  const upper = samples
    .slice(1, -1)
    .map((y, i) => [10768 + 2 * i, y, (samples[i + 2] - samples[i]) / 4]);
  const main = (p: Point) =>
    interpolate(upper, p.z) + 0.016 * (p.x - upperX(p.z));
  const end = riseLane(124, 0);
  approach.push([
    124,
    main(end),
    main(riseLane(124.5, 0)) - main(riseLane(123.5, 0)),
  ]);
  return { upperX, main, approach };
}
const profiles = new WeakMap<Network, ReturnType<typeof profile>>();
export function riseHeight(
  net: Network,
  x: number,
  z: number,
  h: number,
  ground: Ground,
) {
  if (!net.palmas || !net.heights) return h;
  let rows = profiles.get(net);
  if (!rows) {
    rows = profile(ground);
    profiles.set(net, rows);
  }
  const p = { x, z };
  let t = z - 10700;
  for (let j = 0; j < 3; j++) {
    const c = riseLane(t, 0);
    t += frame(p, c).u;
  }
  const site = riseLane(t, 0);
  const side = frame(p, site).q;
  const reach =
    halfRise +
    interpolate(
      side < 0 ? east : west,
      Math.max(riseStart, Math.min(112.3, t)),
    ) +
    0.3;
  const dx = x - rows.upperX(z);
  const end = ease(z, 10848, 10837);
  const left =
    ease(Math.abs(side), reach + 3.2, reach) *
    ease(t, 16, 24) *
    ease(t, 142, 133);
  const right = ease(Math.abs(dx), 8.7, 4.2) * ease(z, 10781, 10799);
  const weight = Math.max(left, right) * end;
  if (!weight) return h;
  const pavement = rows.main(p);
  const crossfall = blend(
    -0.016 * side,
    pavement - rows.main(site),
    ease(t, 101, 124),
  );
  const branch = t < 124 ? interpolate(rows.approach, t) + crossfall : pavement;
  // Interpolate across the island only. A fixed radius bleeds the lower
  // grade under the left-hand tyres of vehicles driving along Alférez.
  const width = Math.max(2.4, rows.upperX(z) - site.x - 6.1);
  const join = ease(dx - side, -width, width);
  const leftWeight = left * end;
  const rightWeight = right * end;
  return blend(
    blend(h, branch, leftWeight),
    blend(h, pavement, rightWeight),
    join,
  );
}
