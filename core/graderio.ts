import type { Network, Point } from "./network.ts";
import survey from "./graderio.json";
import { at, frame } from "./light-frame.ts";
import { blend, ease, interpolate } from "./profile.ts";
import { northWalk } from "./norte-frame.ts";

export { survey as hillSurvey };
const unpack = ([x, z]: number[]) => ({ x: x / 10, z: z / 10 });
const [corner, base] = survey.wall.map(unpack);
export const stairFrame = {
  ...base,
  yaw: Math.atan2(corner.x - base.x, base.z - corner.z),
};
export const hillPoint = (u: number, v: number) => at(u, -v, stairFrame);
export function hillFrame(p: Point) {
  const { u, q } = frame(p, stairFrame);
  return { u, v: -q };
}
export const pitchRing = survey.court.path.map(unpack);
const [a, b] = pitchRing.slice(2);
export const courtFrame = { ...a, yaw: Math.atan2(b.z - a.z, b.x - a.x) };
export const courtPoint = (u: number, q: number) => at(u, q, courtFrame);
export const courtLayout = {
  west: survey.fit.u[0] ?? survey.views[0].u[0]![0],
  east: survey.fit.u[4]!,
  centre: survey.fit.u[2]!,
  north: survey.fit.q[0],
  south: survey.fit.q[1],
  left: survey.fit.u[1]!,
  right: survey.fit.u[3]!,
};
// Reserve a metre at every change of direction. The footprint fixes
// both axes. Individual riser positions are inferred, not surveyed.
export const flights = [
  { x: -5.22, v: 1.1, dx: 1, dv: 0, run: 3.17, count: 10, before: 0 },
  { x: -1.07, v: 2.08, dx: 0, dv: 1, run: 2.86, count: 9, before: 10 },
  { x: -1.07, v: 6, dx: 0, dv: 1, run: 2.86, count: 9, before: 19 },
];
export const stepTotal = flights.reduce((n, f) => n + f.count, 0);
export const halfStair = 0.98;
const foot = northWalk[0],
  head = northWalk.at(-1)!;
export const upperLine = survey.walk.path.map(unpack);
export const upperRoute = survey.route.path.map(unpack);
function profile(net: Network) {
  const ground = (p: Point) => net.groundHeight(p.x, p.z);
  const low = net.height(foot.x, foot.z);
  const high = ground(head);
  const end = upperRoute.at(-1)!;
  const top = ground(end);
  const x0 = hillFrame(head).u,
    x1 = hillFrame(end).u;
  const knots = [head, upperRoute[2], upperRoute[3], end].map((p, i) => {
    const x = hillFrame(p).u;
    return [x, ground(p), i === 0 ? 0 : (top - high) / (x1 - x0)];
  });
  const pitch = ground(courtPoint(courtLayout.centre, -10.4));
  return { low, high, rise: (high - low) / stepTotal, knots, pitch };
}
const profiles = new WeakMap<Network, ReturnType<typeof profile>>();
export function hillProfile(net: Network) {
  let p = profiles.get(net);
  if (!p) {
    p = profile(net);
    profiles.set(net, p);
  }
  return p;
}

export function promenadeLevel(net: Network, u: number) {
  return interpolate(hillProfile(net).knots, u);
}
// The 5 m grid does not resolve the cut behind the service lane.
// Protect both the lower walk and the sports enclosure. Use a ramp
// beneath the stair mesh, with a flat landing between flights.
export function hillHeight(net: Network, x: number, z: number, h: number) {
  if (!net.palmas || !net.heights) return h;
  const { u, v } = hillFrame({ x, z });
  // Also keeps the lower anchor outside of the recursive height sample.
  if (u <= -6.63 || (u <= -5.8 && v >= 3.65) || u >= 49 || v < 0 || v > 23.1)
    return h;
  const { low, rise, knots, high } = hillProfile(net);
  const weight =
    ease(u, -6.63, -6.22) *
    ease(u, 49, 45.3) *
    ease(v, 0, 0.2) *
    ease(v, 23.1, 21.3);
  const floor = interpolate(knots, u);
  if (v >= 8.86) {
    // Extend the tangent to the last ramp span right up to its mitre.
    // The other footway leaves this same point across the apron.
    const end = frame({ x, z }, head);
    const pitch =
      (high - net.groundHeight(northWalk[3].x, northWalk[3].z)) /
      (head.s - northWalk[3].s);
    const ramp = high + Math.min(0, end.u) * pitch;
    const target = blend(floor, ramp, ease(Math.abs(end.q), 1.46, 1.04));
    return blend(h, target, weight * ease(u, -3.38, -2.05));
  }
  if (u >= 0.1) return blend(h, floor, weight * ease(v, 6.1, 8.48));
  let count = 0;
  for (const f of flights) {
    const t = ((u - f.x) * f.dx + (v - f.v) * f.dv) / f.run;
    count += f.count * Math.max(0, Math.min(1, t));
  }
  const ramp = low + rise * count;
  const side = blend(ease(v, 3.65, 2.1), 1, ease(u, -3.38, -2.05));
  return blend(h, ramp, weight * side);
}

export function hillTerrain(net: Network, x: number, z: number, h: number) {
  if (!net.palmas || !net.heights) return h;
  const { u, v } = hillFrame({ x, z });
  const { low, pitch } = hillProfile(net);
  // Prevent long triangles of the coarse ground cutting through the
  // switchback or the level pitch. Vertical walls close the cut.
  // The top landing sits beside the lower branch of the path. Clip
  // the west edge of the landing down to the toe of its retaining wall.
  if (u >= -8 && u < 2.8 && v >= -1.6 && v < (u < 0 ? 24 : 15))
    h = Math.min(h, low - 0.18);
  const p = frame({ x, z }, courtFrame);
  if (p.u > -4.5 && p.u < 44.6 && p.q > -44.9 && p.q < 4.6)
    h = Math.min(h, pitch - 0.34);
  return h;
}
