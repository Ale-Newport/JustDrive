import survey from "./palm-crossing.json";
import { at, frame } from "./light-frame.ts";
import { albahaca, curbSegments, type Rim } from "./pirez.ts";
import { blend, ease, interpolate } from "./profile.ts";
import { forty, type Mark } from "./markings.ts";
import { support, type Patch } from "./surface.ts";
import type { Point, Pose } from "./network.ts";
import type { Parked } from "./parking.ts";

export { survey as palmSurvey };
export const palmWay = 158805039;
export const palmNode = survey.site.node;
export const palmAxis = { ...survey.site, yaw: Math.atan2(146.1, -20.7) };
const exit = { ...palmAxis, yaw: Math.atan2(33.8, -3.9) };
const length = Math.hypot(146.1, 20.7);
export const palmStart = 51 - length;
export const palmEnd = 12;
export const palmHalf = 4.88;
const [ma, historic] = survey.flights;
const stripes = ma.stripes.map(({ q, width, run }, j) => {
  // The crown hides the end of one marking in MA. Infer its length
  // from its neighbours, retaining the older, clearer transverse profile.
  const [u, l] = run ?? [
    -0.55,
    (ma.stripes[j - 1].run![1] + ma.stripes[j + 1].run![1]) * 0.5,
  ];
  return {
    q: run ? q : historic.stripes[j].q,
    width: run ? width : historic.stripes[j].width,
    lo: u - l / 2,
    hi: u + l / 2,
  };
});
export const palmRow = {
  node: palmNode,
  stripes,
  u: -0.55,
  lo: Math.min(...stripes.map((p) => p.lo)),
  hi: Math.max(...stripes.map((p) => p.hi)),
};
// No independent bar could be measured here. Set back from the first
// stripe faced by the vehicle, keeping this virtual line out of the paint.
export const palmSetback = (dir: number) =>
  (dir > 0 ? -palmRow.lo : palmRow.hi) + 1.62;
export function nearPalm(p: Point) {
  return p.x > 46050 && p.x < 46081 && p.z > 10698 && p.z < 10814;
}
export function palmPoint(u: number, q: number): Pose {
  if (u <= 2) return at(u, q, palmAxis);
  const a = at(u, q, palmAxis),
    b = at(u, q, exit);
  const t = ease(u, 2, palmEnd);
  return {
    x: blend(a.x, b.x, t),
    z: blend(a.z, b.z, t),
    yaw: blend(a.yaw, b.yaw, t),
  };
}
export function palmHalfWidth(u: number) {
  return interpolate(
    [
      [palmStart, 5.29, 0],
      [-86, 5.29, 0],
      [-19, 5.29, 0],
      [-9, palmHalf, 0],
      [4.5, palmHalf, 0],
      [palmEnd, 4.81, 0],
    ],
    u,
  );
}
const halfTrack = (u: number) =>
  1.56 + 0.58 * ease(u, -27, -10) + 0.69 * ease(u, 0, palmEnd);
export function palmLane(u: number, side: number) {
  const pt = (s: number) => palmPoint(s, side * halfTrack(s));
  const p = pt(u),
    a = pt(u - 0.001),
    b = pt(u + 0.001);
  p.yaw = Math.atan2(b.z - a.z, b.x - a.x) + (side < 0 ? Math.PI : 0);
  return p;
}
export function palmPose(z: number, t: number, dir: number) {
  const station = dir > 0 ? t : 1 - t;
  const u =
    Math.abs(z - 10651.7) < 0.05
      ? (station - 1) * length
      : Math.abs(z - 10797.8) < 0.05
        ? station * Math.hypot(33.8, 3.9)
        : Infinity;
  if (u >= palmStart && u <= 17) return palmLane(u, dir);
}
export function palmPavement(way: number, p: Point) {
  if (way !== palmWay || !nearPalm(p)) return false;
  const { u, q } = frame(p, palmAxis);
  return (
    u >= palmStart && u <= palmEnd && Math.abs(q) <= palmHalfWidth(u) + 0.25
  );
}
type UV = [number, number];
const xy = (u: number, q: number): UV => {
  const p = frame(palmPoint(u, q), albahaca);
  return [p.u, p.q];
};
const clear = (u: number) => Math.max(0, palmRow.lo - u, u - palmRow.hi);
const edgeHeight = (u: number) => 0.022 + 0.122 * Math.min(1, clear(u) / 1.07);
export function palmSlab(u: number, d: number) {
  const low =
    edgeHeight(u) - 0.008 * Math.max(0, Math.min(1, (d - 0.18) / 0.06));
  return blend(low, 0.144, Math.max(0, Math.min(1, (d - 0.84) / 1.7)));
}
const cuts = [
  palmStart,
  -86,
  -19,
  -9,
  palmRow.lo - 1.07,
  palmRow.lo,
  palmRow.u - 0.22,
  palmRow.u + 0.22,
  palmRow.hi,
  palmRow.hi + 1.07,
  4.5,
  palmEnd,
];
const stations = [palmStart];
for (let j = 1; j < cuts.length; j++) {
  const n = Math.ceil((cuts[j] - cuts[j - 1]) / 0.58);
  for (let i = 1; i <= n; i++)
    stations.push(blend(cuts[j - 1], cuts[j], i / n));
}
export function palmDepth(u: number, side: number) {
  const edge = side < 0 ? 2.36 : 3.26;
  const taper = side > 0 ? ease(u, -14, -4) * ease(u, 11, 4) : 0;
  return blend(
    2.1,
    blend(edge, 1.79, taper),
    ease(u, palmStart, -85) * ease(u, palmEnd, 6),
  );
}
export const palmRims = [-1, 1].map((s) =>
  stations.map((u): Rim => {
    const edge = palmHalfWidth(u),
      depth = palmDepth(u, s);
    return {
      station: u,
      depth,
      height: edgeHeight(u),
      branch: false,
      dark: false,
      edge: xy(u, s * edge),
      back: xy(u, s * (edge + depth)),
    };
  }),
);
export const palmSegments = curbSegments(palmRims);
export function palmRamp(
  p: Point,
  yaw: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  const { u, q } = frame(p, palmAxis);
  const d = Math.abs(q) - palmHalf;
  // The ramp ends behind this pavement. Do not apply a second lip
  // on the other side of the retaining wall in the service lane.
  if (clear(u) >= 3.34 || d < -0.44 || d > 2.36) return;
  const depth = palmDepth(u, Math.sign(q));
  if (d >= depth) return;
  const fade = (u: number, d: number) =>
    ease(clear(u), 3.1, 1.07) * ease(d, depth, depth - 0.6);
  const rise = (u: number, q: number) => {
    const d = Math.abs(q) - palmHalf;
    return palmSlab(u, d) * ease(d, -0.2, 0.2) * fade(u, d);
  };
  support(
    u,
    q,
    yaw - palmAxis.yaw,
    patch,
    tread,
    steer,
    scale,
    () => palmHalf,
    rise,
    fade(u, d),
  );
}

export const palmMarks: Mark[] = [],
  palmGrates: Mark[] = [];
function line(
  u: number,
  q: number,
  v: number,
  r: number,
  width = 0.129,
  marks = palmMarks,
) {
  marks.push({ a: xy(u, q), b: xy(v, r), width });
}
for (const { lo, hi, q, width } of stripes) line(lo, q, hi, q, width);
// The solid northern line was visible on two earlier flights. Follow
// those samples only until the pattern diverges from the MA layout.
const border = (s: number, flight: typeof ma) => {
  const row = flight.lines.find((r) => r.u === s)!;
  return row.center![0];
};
line(-65, border(-65, historic), -37, border(-37, historic));
line(-37, border(-37, historic), -30, border(-30, ma));
line(-30, border(-30, ma), -18, border(-18, ma));
for (const side of [-1, 1]) {
  const q = ma.arrows[side > 0 ? 1 : 0].reduce((a, p) => a + p![0], 0) / 10;
  const dx = (n: number) => -29.25 + side * n;
  line(dx(-2.31), q, dx(1.7), q, 0.24);
  for (const d of [-1, 1]) {
    line(dx(0.61), q + d * 0.38, dx(2.24), q, 0.177);
    line(dx(0.91), q + d * 0.17, dx(2.1), q, 0.21);
  }
  // Digits follow the imported road attribute. Only oval placement
  // and orientation are inferred from the aerial profiles.
  forty((x, y, X, Y, w = 0.105) =>
    line(
      -33.94 - y * side * 1.17,
      q + side * x,
      -33.94 - Y * side * 1.17,
      q + side * X,
      w,
    ),
  );
  line(-18, border(-18, ma), -9.75, 0.71 * side, 0.167);
  line(-9.75, 0.71 * side, -2.86, 0.79 * side, 0.167);
  line(2.13, 0.77 * side, 5.65, side * 0.88, 0.166);
  for (const u of [-82, -58, -36, -8]) {
    const k = side * (palmHalfWidth(u) - 0.217);
    line(u - 0.39, k, u + 0.39, k, 0.34, palmGrates);
  }
}
for (const { fit } of ma.hatch) {
  const [x, m, w] = fit!;
  const lo = -0.72,
    hi = Math.min(0.72, (-2.87 - x) / m);
  line(x + lo * m, lo, x + hi * m, hi, w);
}
line(2.12, -0.77, 3.17, 0.77, 0.431);
line(4.21, -0.79, 5.33, 0.81, 0.444);
export const palmCars: Parked[] = [];
for (const [s, models] of [
  [-1, [1, 5, 2, -1, 8, 7, -1, 0, 3, -1, 2, 3]],
  [1, [3, -1, 8, 2, 4, 0, 2, -1, 1, 7, -1, 3]],
] as const)
  models.forEach((index, j) => {
    if (index < 0) return;
    const u = -83.8 + 5.86 * j;
    const p = palmPoint(u, s * (palmHalfWidth(u) - 1.075));
    if (s < 0) p.yaw += Math.PI;
    palmCars.push({ ...p, index });
  });
