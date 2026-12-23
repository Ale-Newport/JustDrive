import survey from "./pirez.json";
import transit from "./transit.json";
import { at } from "./light-frame.ts";
import type { Mark } from "./markings.ts";
import type { Pose } from "./network.ts";
import { support, type Patch } from "./surface.ts";
export { survey as pirezSurvey };
export const pirezWay = 158895468,
  pirezNode = 1716711833;
const [[x, z], [endX, endZ]] = transit.axis;
export const albahaca = { x, z, yaw: Math.atan2(endZ - z, endX - x) };
const [south, north] = survey.edges[1].map((o) => o.u);
export const branchAxis = (south + north) * 0.5;
export const branchHalf = (north - south) * 0.5;
export const pirez: Pose = {
  ...at(branchAxis, 0, albahaca),
  yaw: albahaca.yaw + Math.PI / 2,
};
const stripes = survey.stripes
  .map(([, s]) => ({
    q: branchAxis - s!.x,
    width: s!.width,
    lo: s!.lo,
    hi: s!.hi,
  }))
  .reverse();
const lo = Math.min(...stripes.map((s) => s.lo)),
  hi = Math.max(...stripes.map((s) => s.hi));
export const pirezRow = {
  node: pirezNode,
  lo,
  hi,
  u: (lo + hi) * 0.5,
  stripes,
  station: 20.73646343394,
};
export function pirezSetback(edge: number) {
  const b = survey.bars[edge > 0 ? 0 : 1][0];
  return Math.abs(b.x - pirezRow.station) + 0.5 * b.width;
}
export const pirezMarks: Mark[] = [];
function line(x: number, y: number, X: number, Y: number, width: number) {
  pirezMarks.push({ a: [x, y], b: [X, Y], width });
}
for (const { lo, hi, q, width } of stripes)
  line(branchAxis - q, lo, branchAxis - q, hi, width);
for (const [i, [b]] of survey.bars.entries()) {
  const s = i ? 1 : -1;
  line(
    branchAxis + s * 0.14,
    b.x,
    branchAxis + s * (branchHalf - 0.29),
    b.x,
    b.width,
  );
}
for (const [b] of survey.bands) line(b!.x, -5.27, b!.x, 0.19, b!.width);
for (const [m] of survey.give)
  line(m.x - m.width / 2, 6.65, m.x + m.width / 2, 6.65, 0.405);
const [a, b, c, d] = survey.triangle[0];
line(c + 0.075, a + 0.19, d - 0.075, a + 0.19, 0.38);
for (const u of [c + 0.075, d - 0.075])
  line(u, a + 0.15, (c + d) / 2, b, 0.164);
for (const [, m] of survey.dashes)
  line(m.x - m.width / 2, 0.397, m.x + m.width / 2, 0.397, 0.138);
line(144.72, 0.306, 153.18, 0.397, 0.144);
line(161.32, 0.397, 173.3, 0.46, 0.144);
line(173.3, 0.46, 178, 0.32, 0.144);
line(178, 0.32, 183.65, -0.29, 0.144);
line(148.38, -4.39, 150.55, -5.42, 0.12);
line(144.8, 5.99, 157.5, 5.99, 0.105);
line(157.5, 5.99, 171.6, 6.055, 0.105);
line(157.47, 6.94, 157.5, 16.79, 0.125);
line(157.39, 25.08, 157.2, 29.64, 0.125);
export const pirezGrates: Mark[] = [];
for (const [u, q] of [
  [151.75, -5.53],
  [172.9, -5.53],
  [169.46, 6.134],
]) {
  pirezGrates.push({ a: [u - 0.39, q], b: [u + 0.39, q], width: 0.34 });
}
for (const [u, q] of [
  [south + 0.216, 14.33],
  [north - 0.216, 26.65],
]) {
  pirezGrates.push({ a: [u, q - 0.39], b: [u, q + 0.39], width: 0.34 });
}

type UV = [number, number];
export type Rim = {
  edge: UV;
  back: UV;
  station: number;
  depth: number;
  height: number;
  branch: boolean;
  dark: boolean;
};
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export const clear = (q: number) => Math.max(lo - q, q - hi);
export const pirezLip = (q: number) => 0.022 + 0.122 * clamp(clear(q) / 1.07);
export function pirezPaving(q: number, d: number) {
  const lip = pirezLip(q) - 0.008 * clamp((d - 0.18) / 0.06);
  return lip + (0.144 - lip) * clamp((d - 0.84) / 1.7);
}

export const mainEnd = 187.18954066343528,
  branchEnd = 29.73446471213272;
export const mouth = 6.35;
const west = -5.75;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const outer = (u: number, side: number, depth = 0): UV => {
  const bend = -0.0137889180342;
  const t = clamp((u - 177.6) / (mainEnd - 177.6)),
    off = side * (3.12 + depth);
  return [
    u - t * off * Math.sin(bend),
    mix(
      (side < 0 ? west : mouth) + side * depth,
      -0.30549446378 + off * Math.cos(bend),
      t,
    ),
  ];
};
export const sideRoad = (q: number, side: number, depth = 0): UV => {
  const bend = 1.591871830166,
    off = -side * (3.12 + depth),
    t = clamp((q - 26.9) / (branchEnd - 26.9));
  return [
    mix(
      branchAxis + side * (branchHalf + depth),
      157.11716552709 - off * Math.sin(bend),
      t,
    ),
    q + t * off * Math.cos(bend),
  ];
};
// The north corner is flared. The short south corner has a tighter
// radius and a narrow pavement against the perimeter wall.
const shape = (s: number) =>
  s > 0
    ? { ru: 6.4, rq: 7.65, depth: 2.58 }
    : { ru: 1.75, rq: 1.74, depth: 1.35 };
function round(side: number) {
  const { ru, rq, depth } = shape(side),
    end = side > 0 ? north : south;
  return Array.from({ length: side > 0 ? 19 : 11 }, (_, i) => {
    const t = (Math.PI * 0.5 * i) / (side > 0 ? 18 : 10);
    const position = (d: number): UV => [
      end + side * (ru - (ru - d) * Math.sin(t)),
      mouth + rq - (rq - d) * Math.cos(t),
    ];
    return {
      edge: position(0),
      back: position(depth),
      depth,
      height: 0.144,
      station: t * (ru + rq) * 0.5,
      branch: false,
      dark: Math.floor((t * (ru + rq)) / 4) % 2 === 1,
    };
  });
}
export const corners = [round(-1), round(1)];
function grid(a: number, b: number, breaks: number[]) {
  const cuts = [a, b, ...breaks.filter((p) => p > a && p < b)];
  for (let t = a + 0.73; t < b; t += 0.73)
    if (cuts.every((q) => Math.abs(t - q) > 0.07)) cuts.push(t);
  return cuts.sort((x, y) => x - y);
}
const tiles = survey.tiles.map(([m]) => [
  m!.x - m!.width / 2,
  m!.x + m!.width / 2,
]);
export const spine = grid(148, mainEnd, [
  ...tiles.flat(),
  south - 1.75,
  south,
  north,
  north + 6.4,
  177.6,
]);
export const arm = grid(mouth, branchEnd, [
  mouth + 1.74,
  mouth + 7.65,
  lo - 1.07,
  lo,
  pirezRow.u - 0.22,
  pirezRow.u + 0.22,
  hi,
  hi + 1.07,
  26.9,
]);
function kerb(t: number, s: number, branch: boolean): Rim {
  const profile = branch ? sideRoad : outer;
  let depth = 2.58;
  if (s < 0) depth = branch ? mix(1.35, 2.58, clamp((t - 8.09) / 6)) : depth;
  else if (!branch && t < 154)
    depth = mix(2.58, 1.35, clamp((t - 148) / (south - 1.75 - 148)));
  const taper = branch
    ? clamp((t - 26.9) / (branchEnd - 26.9))
    : clamp((t - 177.6) / (mainEnd - 177.6));
  depth = mix(depth, 2.1, taper);
  return {
    edge: profile(t, s),
    back: profile(t, s, depth),
    depth,
    station: t,
    branch,
    height: branch ? pirezLip(t) : 0.144,
    dark:
      !branch && s > 0 && tiles.some(([a, b]) => t >= a - 1e-6 && t < b - 1e-6),
  };
}
export const pirezRims = [
  spine.map((t) => kerb(t, -1, false)),
  spine.filter((t) => t <= south - 1.75).map((t) => kerb(t, 1, false)),
  spine.filter((t) => t >= north + 6.4).map((t) => kerb(t, 1, false)),
  ...corners,
  ...[-1, 1].map((s) =>
    arm.filter((t) => t >= mouth + shape(s).rq).map((t) => kerb(t, s, true)),
  ),
];
export const pirezSegments = pirezRims
  .flatMap((row) =>
    row.slice(1).map((next, j) => {
      const rim = row[j],
        p = at(...rim.edge, albahaca),
        q = at(...next.edge, albahaca),
        r = at(...rim.back, albahaca);
      const dx = q.x - p.x,
        dz = q.z - p.z,
        length = Math.hypot(dx, dz);
      const side = Math.sign((r.x - p.x) * dz - (r.z - p.z) * dx);
      return {
        x: p.x,
        z: p.z,
        nx: (-side * dz) / length,
        nz: (side * dx) / length,
        tx: dx / length,
        tz: dz / length,
        length,
        height: (rim.height + next.height) / 2,
      };
    }),
  )
  .filter((s) => s.height > 0.072);

export function pirezRamp(
  u: number,
  q: number,
  heading: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  if (clear(q) >= 3.1) return;
  const lateral = branchAxis - u,
    side = Math.sign(lateral),
    d = Math.abs(lateral) - branchHalf;
  // Ease out the support beyond the top landing over a wheelbase.
  // A sudden drop behind the pavement creates a fictitious second kerb.
  if (d < -0.24 || d > 5.6) return;
  const fade = (x: number, y: number) =>
    smooth((3.1 - clear(x)) / 2.03) * smooth((5.6 - y) / 3.06);
  const rise = (x: number, y: number) => {
    const depth = side * y - branchHalf;
    return pirezPaving(x, depth) * smooth((depth + 0.2) / 0.4) * fade(x, depth);
  };
  support(
    q,
    lateral,
    heading - Math.PI / 2,
    patch,
    tread,
    steer,
    scale,
    () => branchHalf,
    rise,
    fade(q, d),
    side,
  );
}
