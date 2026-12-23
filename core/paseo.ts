import survey from "./paseo.json";
import { at, frame, feloWest } from "./light-frame.ts";
import { avenues, crossSection, avenueSlab, type Avenue } from "./avenue.ts";
import { ease, interpolate, blend } from "./profile.ts";
import type { Point } from "./network.ts";

export { survey as paseoSurvey };
export const paseoAxis = {
  ...at(0, survey.offset, feloWest),
  yaw: feloWest.yaw + Math.atan(survey.slope),
};
export const paseoPoint = (u: number, q: number) => at(u, q, paseoAxis);
export const paseoFrame = (p: Point) => frame(p, paseoAxis);
function median(values: number[]) {
  const a = values.sort((a, b) => a - b);
  return (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2;
}
export const paseoBands = [0, 1].map((i) =>
  median(survey.flights.flatMap((f) => f.edges.map((p) => p[i]))),
);
export const paseoMeasured = survey.matches.map((row) =>
  median(row.filter((t): t is number => t !== null)),
);
const intervals = paseoMeasured.slice(1).map((u, i) => u - paseoMeasured[i]);
export const paseoPitch = median(intervals.filter((v) => v > 2.65 && v < 3.45));
export const paseoHalf = 3.12;
export const paseoStart = -239.6,
  paseoEnd = 174.42;
export const paseoCuts: number[] = [];
// Retain measured bands where repeated. Subdivide only the occluded gaps.
const anchors = [paseoStart, ...paseoMeasured, paseoEnd];
for (let i = 1; i < anchors.length; i++) {
  const a = anchors[i - 1],
    len = anchors[i] - a;
  const n = Math.max(1, Math.round(len / paseoPitch));
  for (let j = 0; j < n; j++) paseoCuts.push(a + (len * j) / n);
}
paseoCuts.push(paseoEnd);

// The two road frames meet a single paving grid at opposite edges.
// Compute each cut in the road's own coordinates, including its skew.
const joins = avenues.map((a) => {
  const flank = a === avenues[0] ? paseoHalf : -paseoHalf;
  const p = frame(paseoPoint(0, flank), a.site);
  const slope = Math.tan(a.site.yaw - paseoAxis.yaw);
  return (u: number) => p.q - (u - p.u) * slope;
});
export const paseoEdge = (a: Avenue, u: number) =>
  joins[a === avenues[0] ? 0 : 1](u);

export function avenueFoot(p: Point) {
  const { q } = paseoFrame(p);
  if (Math.abs(q) < paseoHalf) return 0.145;
  const a = avenues[q > 0 ? 0 : 1];
  const t = frame(p, a.site),
    s = crossSection(a, t.u);
  const depth = Math.max(s.left - t.q, t.q - s.right);
  if (depth <= 0) return 0;
  return avenueSlab(a, t.u, depth, t.q < s.left) * ease(depth, 0, 0.065);
}

// The two directions have their own longitudinal profiles. Filter the
// formation before joining them under the walk, so the road does not take
// the slope of the neighbouring axis at junctions or sector boundaries.
const west = 11.46,
  east = -12.36;
function formation(key: object, surface: (x: number, z: number) => number) {
  function strip(q: number) {
    const samples = Array.from({ length: 216 }, (_, i) => {
      const p = paseoPoint(2 * i - 248, q);
      return surface.call(key, p.x, p.z);
    });
    const z = samples
      .slice(2, -2)
      .map(
        (_, i) =>
          (samples[i] +
            4 * samples[i + 1] +
            6 * samples[i + 2] +
            4 * samples[i + 3] +
            samples[i + 4]) /
          16,
      );
    return z
      .slice(1, -1)
      .map((_, i) => [i * 2 - 242, z[i + 1], (z[i + 2] - z[i]) / 4]);
  }
  return { west: strip(west), east: strip(east) };
}
const profiles = new WeakMap<object, ReturnType<typeof formation>>();
export function paseoHeight(
  key: object,
  x: number,
  z: number,
  base: number,
  surface: (x: number, z: number) => number,
) {
  const { u, q } = paseoFrame({ x, z });
  if (u <= -237 || u >= 173 || Math.abs(q) >= 22.75) return base;
  let profile = profiles.get(key);
  if (!profile) {
    profile = formation(key, surface);
    profiles.set(key, profile);
  }
  const w =
    ease(u, -237, -211) * ease(u, 173, 149) * ease(Math.abs(q), 22.75, 17.92);
  const fall = 0.013;
  const right = (q: number) =>
    interpolate(profile!.west, u) - fall * (q - west);
  const left = (q: number) => interpolate(profile!.east, u) + fall * (q - east);
  const level =
    q >= 6
      ? right(q)
      : q <= -6
        ? left(q)
        : interpolate(
            [
              [-6, left(-6), fall],
              [6, right(6), -fall],
            ],
            q,
          );
  return blend(base, level, w);
}

// Furniture is placed in selected gaps between the mapped hedge lines.
// The measurements locate the paving only. Bench models are illustrative.
export const paseoBenches = [
  -192, -160, -121, -101, -60, -39, -20, 19, 38, 58, 98, 118, 146,
].map((u, i) => {
  const q = i % 2 === 0 ? -3.19 : 2.99;
  return { ...paseoPoint(u, q), u, q, bin: i % 3 === 0 };
});
