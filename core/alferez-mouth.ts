import { at, frame } from "./light-frame.ts";
import { albahaca, curbSegments, type Rim } from "./pirez.ts";
import { terraceRims, terraceWay } from "./alferez-terrace.ts";
import { forkPoint, forkSite, forkRims } from "./pirez-fork.ts";
import {
  mouthDashes,
  mouthSeam,
  mouthNose,
  mouthRoot,
  mouthCuts,
  mouthWestStart,
  centreOffset,
  islandEast,
  islandWest,
} from "./mouth-frame.ts";
import { blend, ease, interpolate } from "./profile.ts";
import type { Mark } from "./markings.ts";
import type { Point } from "./network.ts";
import type { Parked } from "./parking.ts";

const exit = mouthSeam;
const atExit = (q: number) => at(0, q, exit);
const end = frame(atExit(0), forkSite);
export const mouthEnd = end.u;
const tangent = Math.tan(exit.yaw - forkSite.yaw);
const uv = (p: Point): [number, number] => {
  const { u, q } = frame(p, albahaca);
  return [u, q];
};
const west = [
  [mouthNose, mouthWestStart, -0.038],
  [44, 5.16, -0.035],
  [mouthEnd, end.q + exit.west, tangent],
];
// Keep a gap beside parked vehicles. The actual kerb is hidden by the
// parking row for part of its length. End on the standard road section.
const east = [
  [17.66, -11.53, -0.01],
  [21, -12.49, 0.072],
  [27, -11.37, 0.237],
  [35, -8.96, 0.29],
  [44, -6.61, 0.221],
  [mouthEnd, end.q - exit.east, 0.19],
];
export const mouthEdge = (s: number, side: number) =>
  interpolate(side < 0 ? east : west, s);
function rim(s: number, q: number, d: number): Rim {
  return {
    edge: uv(forkPoint(s, q)),
    back: uv(forkPoint(s, q + d)),
    station: s,
    height: 0.144,
    depth: Math.abs(d),
    branch: false,
    dark: false,
  };
}
const from = terraceRims.map((r) => r.at(-1)!);
const lower = forkRims[0].at(-1)!;
const toe = mouthCuts.map((u, j) => {
  const s = 1 - j / (mouthCuts.length - 1);
  const side = (k: number) => {
    const q = k === 1 ? islandWest(u) : islandEast(u);
    const a = rim(u, q, -k * (0.37 + 0.39 * s));
    a.back = uv(
      forkPoint(
        u - 0.4 * ease(u, 25.9, mouthNose),
        blend(q, k === 1 ? islandEast(u) : islandWest(u), 0.5),
      ),
    );
    return a;
  };
  return [j ? side(-1) : from[1], j ? side(1) : lower];
});
export const mouthIsland = [toe.map((p) => p[0]), toe.map((p) => p[1])];
const sideRoad = mouthCuts.map((u, j) =>
  j ? rim(u, mouthEdge(u, -1), -1.64) : from[0],
);
const split = forkRims[1].at(-1)!;
function approach(side: number, first: Rim) {
  const path = [first];
  for (let i = 1; i <= 88; i++) {
    const u = blend(mouthNose, mouthEnd, i / 88),
      depth = side < 0 ? blend(1.64, 2.1, ease(u, 47, mouthEnd)) : 2.1;
    const r = rim(
      u,
      mouthEdge(u, side),
      side * blend(depth, 2.54, ease(u, 42, mouthEnd)),
    );
    if (i === 88) {
      r.edge = uv(atExit(side === 1 ? exit.west : -exit.east));
      r.back = uv(atExit(side === 1 ? exit.west + 2.54 : -exit.east - 2.54));
    }
    path.push(r);
  }
  return path;
}
const eastRow = approach(-1, sideRoad.at(-1)!);
const westRow = approach(1, split);
export const mouthGrid = [
  [sideRoad, mouthIsland[0]],
  [eastRow, westRow],
];
export const mouthRims = [[...sideRoad, ...eastRow.slice(1)], westRow];
export const mouthSegments = curbSegments([...mouthRims, ...mouthIsland]);
export function mouthPavement(way: number, p: Point) {
  if ((way !== 158805039 && way !== terraceWay) || p.z < 10847 || p.z > 10895)
    return false;
  const { u, q } = frame(p, forkSite);
  if (
    u < mouthRoot ||
    u > mouthEnd ||
    q < mouthEdge(u, -1) - 0.05 ||
    q > mouthEdge(u, 1) + 0.05
  )
    return false;
  return u >= mouthNose || q <= islandEast(u) || q >= islandWest(u);
}

export const mouthMarks: Mark[] = [],
  mouthGrates: Mark[] = [];
const paint = (
  u: number,
  q: number,
  v: number,
  r: number,
  width: number,
  group = mouthMarks,
) => group.push({ a: uv(forkPoint(u, q)), b: uv(forkPoint(v, r)), width });
let u = 33.96,
  q = centreOffset(u);
for (const v of [38, 42, 46, mouthEnd]) {
  const r = v === mouthEnd ? end.q + exit.line : centreOffset(v);
  if (v === mouthEnd)
    mouthMarks.push({
      a: uv(forkPoint(u, q)),
      b: uv(atExit(exit.line)),
      width: 0.147,
    });
  else paint(u, q, v, r, 0.147);
  u = v;
  q = r;
}
for (const [u, q, v, r] of mouthDashes) paint(u, q, v, r, 0.148);
for (const [side, s] of [
  [-1, 21.5],
  [-1, 28.5],
  [-1, 38],
  [1, 31],
  [1, 41],
]) {
  const q = (t: number) => mouthEdge(t, side) - side * 0.245;
  paint(s - 0.39, q(s - 0.39), s + 0.39, q(s + 0.39), 0.34, mouthGrates);
}
export const mouthCars: Parked[] = [];
for (const [sign, stations] of [
  [1, [31.52, 37.4, 43.68, 50.35]],
  [-1, [24.86, 31.63, 39.12, 45.75, 52.13]],
] as const) {
  for (const [i, s] of stations.entries()) {
    const q =
      s > mouthEnd
        ? sign === 1
          ? 4.076
          : -4.57
        : mouthEdge(s, sign) - sign * 1.04;
    const p = forkPoint(s, q);
    p.yaw +=
      Math.atan(
        s > mouthEnd
          ? sign === 1
            ? -0.025
            : 0.037
          : mouthEdge(s + 0.5, sign) - mouthEdge(s - 0.5, sign),
      ) + (sign < 0 ? Math.PI : 0);
    mouthCars.push({
      ...p,
      index: sign < 0 ? [2, 7, 0, 1, 3][i] : [3, 1, 0, 2][i],
    });
  }
}
