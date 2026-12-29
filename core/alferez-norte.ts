import type { Point } from "./network.ts";
import type { Parked } from "./parking.ts";
import { at, frame } from "./light-frame.ts";
import { albahaca, curbSegments, type Rim } from "./pirez.ts";
import { terraceRims, terraceWay } from "./alferez-terrace.ts";
import { palmRims, palmWay } from "./palm-crossing.ts";
import { forkLetters } from "./pirez-fork.ts";
import { ease, blend, interpolate } from "./profile.ts";
import { support, type Patch } from "./surface.ts";
import type { Mark } from "./markings.ts";
import {
  nearNorth,
  northSite,
  northPoint,
  northStart,
  northJoin,
  northEnd,
  northRow,
  northCentre,
  northHalf,
  northEdge,
  northNose,
  northRoot,
  northCuts,
  northInner,
  northDivider,
  northSurvey,
  northLine,
  northWidth,
} from "./norte-frame.ts";

const uv = (p: Point): [number, number] => {
  const { u, q } = frame(p, albahaca);
  return [u, q];
};
const clear = (u: number) => Math.max(0, northRow.lo - u, u - northRow.hi);
const edgeHeight = (u: number) => 0.022 + 0.122 * Math.min(1, clear(u) / 1.07);
export function northSlab(u: number, d: number) {
  const lip =
    edgeHeight(u) - 0.008 * Math.max(0, Math.min(1, (d - 0.18) / 0.06));
  return blend(lip, 0.144, Math.max(0, Math.min(1, (d - 0.84) / 1.7)));
}
export function northRamp(
  p: Point,
  yaw: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  const { u, q } = frame(p, northSite);
  const d = Math.abs(q - northCentre) - northHalf;
  if (clear(u) >= 3.34 || d < -0.44 || d > 2.78) return;
  const fade = (u: number, d: number) =>
    ease(clear(u), 3.1, 1.07) * ease(d, 2.54, 1.94);
  const rise = (u: number, q: number) => {
    const d = Math.abs(q) - northHalf;
    return northSlab(u, d) * ease(d, -0.2, 0.2) * fade(u, d);
  };
  support(
    u,
    q - northCentre,
    yaw - northSite.yaw,
    patch,
    tread,
    steer,
    scale,
    () => northHalf,
    rise,
    fade(u, d),
  );
}
function rim(u: number, q: number, d: number): Rim {
  const xy = (q: number) =>
    uv(u === northStart ? northJoin(q) : northPoint(u, q));
  return {
    edge: xy(q),
    back: xy(q + d),
    height: edgeHeight(u),
    depth: Math.abs(d),
    station: u,
    branch: false,
    dark: false,
  };
}
function stations(...cuts: number[]) {
  const result = [cuts[0]];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i],
      n = Math.ceil((b - a) / 0.45);
    for (let j = 1; j <= n; j++) result.push(j === n ? b : blend(a, b, j / n));
  }
  return result;
}
const trunk = stations(
  northStart,
  -27,
  northRow.lo - 1.07,
  northRow.lo,
  northRow.u - 0.22,
  northRow.u + 0.22,
  northRow.hi,
  northRow.hi + 1.07,
  -17,
  -8,
  0,
  northNose,
);
const main = stations(northRoot, 32, 46.37, northEnd);
function outside(u: number, side: number) {
  const depth =
    blend(2.1, 2.54, ease(u, northStart, -28)) -
    (side < 0 ? 0.9 * ease(u, 0, northRoot) : 0.44 * ease(u, 23, northEnd));
  return rim(
    u,
    u === northStart ? side * 3.12 : northEdge(u, side),
    side * depth,
  );
}
function shared(r: Rim, u: number): Rim {
  return { ...r, station: u };
}
const [east, west] = [-1, 1].map((s) => trunk.map((u) => outside(u, s)));
const side = northCuts.map((u) => outside(u, -1));
side[0] = east.at(-1)!;
side[side.length - 1] = shared(terraceRims[0][0], northRoot);
export const northIsland = [-1, 1].map((sign) =>
  northCuts.map((u) => {
    if (sign < 0 && u === northRoot) return shared(terraceRims[1][0], u);
    const a = northDivider(u),
      b = northInner(u);
    const r = rim(u, sign < 0 ? a : b, -sign * 0.52);
    // Back points run inside the island, including the two segments
    // sharing its rounded nose. These set the wheel contact normals.
    r.back = uv(northPoint(u + 0.57 * ease(u, 12, northNose), (a + b) / 2));
    return r;
  }),
);
const along = [
  ...northIsland[1],
  ...main.slice(1).map((u) => rim(u, northInner(u), -2.1)),
];
along[along.length - 1] = shared(palmRims[0][0], northEnd);
const lower = [...northCuts, ...main.slice(1)].map((u) => outside(u, 1));
lower[0] = west.at(-1)!;
lower[lower.length - 1] = shared(palmRims[1][0], northEnd);
export const northGrid = [
  [east, west],
  [side, northIsland[0]],
  [along, lower],
];
export const northRims = [
  [...east, ...side.slice(1)],
  [...west, ...lower.slice(1)],
  along.slice(northCuts.length - 1),
];
northRims[2][0] = rim(northRoot, northInner(northRoot), -2.1);
export const northSegments = curbSegments([...northRims, ...northIsland]);
export function northPavement(way: number, p: Point) {
  if ((way !== terraceWay && way !== palmWay) || !nearNorth(p)) return false;
  const { u, q } = frame(p, northSite);
  if (u < northStart || u > northEnd || q > northEdge(u, 1) + 0.04)
    return false;
  return u >= northRoot
    ? q >= northInner(u) - 0.04
    : q >= northEdge(u, -1) - 0.04 &&
        (u <= northNose || q >= northInner(u) || q <= northDivider(u));
}

export const northMarks: Mark[] = [],
  northGrates: Mark[] = [];
function line(a: Point, b: Point, width: number, group = northMarks) {
  group.push({ a: uv(a), b: uv(b), width });
}
for (const { lo, hi, q, width } of northRow.stripes)
  line(northPoint(lo, q), northPoint(hi, q), width);
line(
  northPoint(-8, northLine(-8)),
  northPoint(10.64, northLine(10.64)),
  northWidth,
);
const [ma, prior, old] = northSurvey.flights;
const word = northPoint(ma.letters[0], ma.letters[1]);
word.yaw += Math.PI - 0.321;
for (const [i, letter] of forkLetters.entries()) {
  const path = letter
    .split(" ")
    .map((p) =>
      at(
        (2 - Number(p[1])) * 0.337,
        (Number(p[0]) - 1 + (i - 1.5) * 3.1) * 0.177,
        word,
      ),
    );
  for (let k = 1; k < path.length; k++) line(path[k - 1], path[k], 0.128);
}
const parking = [
  [-11, -5.54, -0.134],
  [3, -7.42, -0.168],
  [14, -9.6, -0.206],
  [21, -10.97, -0.12],
  [26, -11.28, -0.015],
  [31, -11.4, -0.01],
];
for (const [i, first] of ma.parking.entries()) {
  const read = first ?? prior.parking[i] ?? old.parking[i];
  const u = read?.[0] ?? -10.2 + 1.9 * i,
    h = Math.min(1.19, read?.[1] ?? 0.968) / 2;
  const dash = (s: number) => northPoint(s, interpolate(parking, s));
  line(dash(u - h), dash(u + h), 0.139);
}
for (const [sign, list] of [
  [-1, [-28.3, -13.6, 4.76, 19.5]],
  [1, [-28.4, -14, 2.53, 19.6, 35, 48]],
] as const)
  for (const u of list) {
    const lip = (s: number) => northPoint(s, northEdge(s, sign) - sign * 0.23);
    line(lip(u - 0.39), lip(u + 0.39), 0.34, northGrates);
  }
export const northPin = {
  ...northPoint(12.04, -4.71),
  yaw: northSite.yaw + Math.PI - 0.54,
};
export const northCars: Parked[] = [];
for (const [u, sign, index] of [
  [-6.64, -1, 2],
  [-0.65, -1, 3],
  [5.16, -1, 0],
  [27.92, -1, 2],
  [23.18, -1, 2],
  [18.5, 1, 1],
  [33.5, 1, 0],
  [39.72, 1, 2],
  [45.84, 1, 3],
]) {
  const q = northEdge(u, sign) - sign * (u === 23.18 ? 0.972 : 1.1);
  const p = northPoint(u, q);
  p.yaw +=
    Math.atan2(northEdge(u + 0.5, sign) - northEdge(u - 0.5, sign), 1) +
    (sign < 0 ? Math.PI : 0);
  northCars.push({ ...p, index });
}
