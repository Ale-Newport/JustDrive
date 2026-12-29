import survey from "./diego.json";
import { at, frame } from "./light-frame.ts";
import type { Network, Point } from "./network.ts";
import type { Parked } from "./parking.ts";
import { coverage } from "./paint-area.ts";
import type { Mark } from "./markings.ts";
import { groundProfile, blend, ease, interpolate } from "./profile.ts";
import { support, type Patch } from "./surface.ts";
import { sackPoint, sackCorners } from "./fondo-saco.ts";

export const diegoAxis = { ...survey.site, yaw: Math.atan2(-23.3, 3.9) };
export const diegoPoint = (u: number, q: number) => at(u, q, diegoAxis);
export const diegoFrame = (p: Point) => frame(p, diegoAxis);
export const diegoWay = survey.way,
  diegoNode = survey.crossing;
export const diegoStart = -52.62,
  diegoEnd = 42.5;
export const diegoSection = (way: number, z: number) =>
  way === diegoWay && z > 10642 && z < 10736;

const [ma, prior] = survey.flights;
const offset =
  ma.bands.slice(1).reduce((t, b, j) => t + b![0] - prior.bands[j + 1]![0], 0) /
  14;
const stripes = ma.bands.map((band, i) => {
  // The westernmost stripe is hidden. Bring only its transverse profile
  // into register. Both longitudinal extents come from the current image.
  const [q, width] = band ?? [prior.bands[i]![0] + offset, prior.bands[i]![1]];
  const [u, length] = ma.runs[q < 0 ? 0 : 1];
  return { q, width, lo: u - length / 2, hi: u + length / 2 };
});
export const diegoRow = {
  node: diegoNode,
  u: 0,
  stripes,
  lo: Math.min(...stripes.map((s) => s.lo)),
  hi: Math.max(...stripes.map((s) => s.hi)),
};
export const diegoSetback = (edge: number) => {
  const [u, width] = ma.bars[edge > 0 ? 1 : 0];
  return Math.abs(u) + width / 2;
};
const west = 9.85,
  east = 5.61;
export const diegoCentre = (east - west) / 2,
  diegoHalf = (east + west) / 2;
const [[southbound, middle, northbound], [, upper]] = ma.stems;
const slope = (upper![0] - middle![0]) / 24;
const centre = (u: number) => middle![0] + slope * (u + 12);
const lanes = [southbound![0] - middle![0], northbound![0] - middle![0]];
const approach = (u: number, dir: number) => {
  const lane = centre(u) + lanes[dir > 0 ? 1 : 0];
  const transition = u < 0 ? ease(u, diegoStart, -33) : ease(u, diegoEnd, 25);
  return blend((u < 0 ? -0.01 : 0.09) + 1.56 * dir, lane, transition);
};
export function diegoLane(u: number, dir: number) {
  const p = diegoPoint(u, approach(u, dir));
  p.yaw +=
    Math.atan2(approach(u + 0.02, dir) - approach(u - 0.02, dir), 0.04) +
    (dir < 0 ? Math.PI : 0);
  return p;
}

const [northJoin, southJoin] = sackCorners.map(({ path }) => {
  const t = path.at(-1)!;
  return diegoFrame(sackPoint(t.u, t.q));
});
const westEdge = [
  [diegoStart, 3.13, 0],
  [-43, 7.79, 0],
  [-33, 7.79, 0],
  [southJoin.u, -southJoin.q, 0],
  [northJoin.u, -northJoin.q, 0],
  [-18, west, 0],
  [19, west, 0],
  [29, 10.15, 0],
  [35, 10.15, 0],
  [39.5, 3.03, 0],
];
const eastEdge = [
  [-49.6, 3.11, 0],
  [-43.35, 10.18, 0],
  [-4.32, 10.24, 0],
  [-3.02, east, 0],
  [2.98, east, 0],
  [4.32, 10.27, 0],
  [17.52, 10.34, 0],
  [20.4, 6.31, 0],
  [26.8, 6.31, 0],
  [29, 10.32, 0],
  [34, 10.37, 0],
  [diegoEnd, 3.21, 0],
];
export function diegoLip(u: number, side: number) {
  return side < 0 ? -interpolate(westEdge, u) : interpolate(eastEdge, u);
}
export function diegoOpening(u: number, side: number) {
  return side < 0
    ? (u > southJoin.u && u < northJoin.u) || u > 39.5
    : u < -49.6 || (u > 20.4 && u < 26.8);
}
export function diegoPavement(way: number, p: Point) {
  if (way !== diegoWay) return false;
  const { u, q } = diegoFrame(p);
  return (
    u >= diegoStart &&
    u <= diegoEnd &&
    q >= diegoLip(u, -1) &&
    q <= diegoLip(u, 1)
  );
}
export const diegoSlab = (u: number, d: number) => {
  const head = blend(0.018, 0.122, ease(Math.abs(u), 2.1, 3));
  return blend(head, 0.139, ease(d, 0, 1.52)) + 0.008 * Math.max(0, d - 1.52);
};
export const diegoStations = [
  ...new Set([
    ...westEdge.map((s) => s[0]),
    ...eastEdge.map((s) => s[0]),
    ...Array.from({ length: 379 }, (_, j) => -52.25 + j * 0.25),
    ...Array.from({ length: 89 }, (_, j) => -5.5 + j * 0.125),
  ]),
].sort((a, b) => a - b);
export function stripKerbs(
  stations: number[],
  lip: typeof diegoLip,
  opening: typeof diegoOpening,
  crossing: number,
) {
  return stations.slice(1).flatMap((v, i) => {
    const u = stations[i],
      mid = (u + v) / 2;
    const height = diegoSlab(mid - crossing, 0);
    if (height < 0.072) return [];
    return [-1, 1]
      .filter((s) => !opening(mid, s))
      .map((side) => {
        const a = diegoPoint(u, lip(u, side)),
          b = diegoPoint(v, lip(v, side));
        const length = Math.hypot(b.x - a.x, b.z - a.z),
          tx = (b.x - a.x) / length,
          tz = (b.z - a.z) / length;
        return {
          x: a.x,
          z: a.z,
          tx,
          tz,
          nx: side * tz,
          nz: -side * tx,
          height,
          length,
        };
      });
  });
}
export const diegoKerbs = stripKerbs(diegoStations, diegoLip, diegoOpening, 0);

export const diegoMarks: Mark[] = stripes.map(({ lo, hi, q, width }) => ({
  a: [lo, q],
  b: [hi, q],
  width,
}));
for (const [u, width] of ma.bars)
  diegoMarks.push({ a: [u, centre(u)], b: [u, u < 0 ? 5.47 : -4.6], width });
for (const [a, b] of [
  [-49.3, -30],
  [-19.1, ma.bars[1][0]],
  [ma.bars[0][0], 17.85],
  [25.1, 41.4],
]) {
  diegoMarks.push({ a: [a, centre(a)], b: [b, centre(b)], width: middle![1] });
}
for (const a of [-29.34, -27.29, -25.24, -23.19, -21.14, 18.48, 20.53, 22.58])
  diegoMarks.push({
    a: [a, centre(a)],
    b: [a + 1.24, centre(a + 1.24)],
    width: 0.24,
  });
// Shafts are visible in shadow. Fit the head and the lateral ends of
// each holding line by hand, retaining the opposed arrow directions.
for (const [dir, stem] of [
  [1, northbound!],
  [-1, southbound!],
] as const) {
  const [q, width] = stem;
  const tip = dir > 0 ? -7.06 : -11.87;
  diegoMarks.push({ a: [tip - 5 * dir, q], b: [tip - 0.24 * dir, q], width });
  for (let j = 0; j < 12; j++) {
    const u = tip - j * 0.157 * dir;
    diegoMarks.push({
      a: [u, q],
      b: [u - 0.158 * dir, q],
      width: 0.066 + 0.079 * j,
    });
  }
}
export function stripContact(
  marks: Mark[],
  crossing: number,
  west: number,
  east: number,
) {
  const ink = coverage(marks);
  return function (
    p: Point,
    yaw: number,
    patch: Patch,
    tread = 0.2,
    steer = 0,
    scale = 1,
  ) {
    const { u: station, q } = diegoFrame(p),
      heading = yaw - diegoAxis.yaw;
    const share = ink(station, q, heading + steer, tread, 0, scale);
    if (share > 0) {
      patch.paintShare = share;
      patch.height = 0.001 * share;
      if (share >= 0.5) patch.material = "paint";
    }
    const u = station - crossing;
    const side = q > 0 ? 1 : -1;
    const lip = side > 0 ? east : west;
    const d = Math.abs(q) - lip;
    if (Math.abs(u) >= 3.24 || d < -0.44 || d > 2.89) return;
    const fade = (x: number, h: number) =>
      ease(Math.abs(x), 3, 2.52) * ease(h, 2.65, 2.05);
    const rise = (x: number, y: number) => {
      const depth = side * y - lip;
      return diegoSlab(x, depth) * ease(depth, -0.2, 0.2) * fade(x, depth);
    };
    support(
      u,
      q,
      heading,
      patch,
      tread,
      steer,
      scale,
      () => lip,
      rise,
      fade(u, d),
      side,
    );
  };
}
export const diegoContact = stripContact(diegoMarks, 0, west, east);

const profile = groundProfile<Network>(-55, 45, (u) =>
  diegoPoint(u, centre(u)),
);
export function diegoHeight(net: Network, x: number, z: number, h: number) {
  const { u, q } = diegoFrame({ x, z });
  if (u <= diegoStart || u >= diegoEnd || Math.abs(q) >= 14) return h;
  const lateral = blend(
    13.8,
    6.7,
    ease(Math.abs(u + 25), 9, 4) * ease(q, 0, -3.3),
  );
  const weight =
    ease(u, diegoStart, -40) *
    ease(u, diegoEnd, 31) *
    ease(Math.abs(q), lateral, lateral - 3.1);
  if (!weight) return h;
  const crown = 0.009 * (Math.hypot(q - centre(u), 0.42) - 0.42);
  return blend(h, interpolate(profile(net), u) - crown, weight);
}
// Illustrative occupation, leaving the school gate, both ramps and
// the two parking aisles free. The surveyed trees sit behind the bays.
export const diegoCars: Parked[] = [];
for (const [side, positions] of [
  [
    1,
    [
      -41.7, -39.2, -36.7, -34.2, -31.7, -29.2, -24.2, -21.7, -19.2, -16.7,
      -14.2, -9.2, -6.7, 5.9, 8.4, 10.9, 13.4, 15.9, 30.5, 33,
    ],
  ],
  [
    -1,
    [
      -16.1, -13.5, -10.9, -8.3, -5.7, 5.3, 7.9, 10.5, 13.1, 15.7, 20.9, 23.5,
      26.1, 28.7, 31.3, 33.9,
    ],
  ],
] as const)
  for (const [j, u] of positions.entries()) {
    const index = [0, 5, 3, 8, 2, 1, 4, 0, 8, 3, 5][(j + side + 1) % 11];
    const p = diegoPoint(u, diegoLip(u, side) - side * 2.56);
    diegoCars.push({
      ...p,
      index,
      yaw:
        p.yaw +
        (j % 4 === 2 ? -0.5 : 0.5) * Math.PI +
        (side < 0 ? -0.195 : 0) +
        0.017 * Math.sin(u),
    });
  }
