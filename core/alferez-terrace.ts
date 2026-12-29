import type { Network, Point } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import {
  northEdge,
  northRoot,
  closestWalk,
  northWalk,
  walkLength,
} from "./norte-frame.ts";
import { palmAxis } from "./palm-crossing.ts";
import { blend, interpolate, ease } from "./profile.ts";
import { albahaca, curbSegments, type Rim } from "./pirez.ts";
import type { Parked } from "./parking.ts";
import type { Mark } from "./markings.ts";
import survey from "./terrace-parking.json";
import { support, type Patch } from "./surface.ts";

export const terraceWay = 429074817;
export const terraceAxis = {
  x: survey.site.x,
  z: survey.site.z,
  yaw: Math.atan2(174.4, -24),
};
export const terraceEnd = Math.hypot(174.4, 24);
export const terracePoint = (u: number, q: number) => at(u, q, terraceAxis);
// The service street has a single running lane. The lateral coordinate
// follows the original six links, including the two curved entries. Keep
// the measured endpoints and carry the same tangent across every seam.
const knots = [
  [46079.7, 10651.7, -0.785],
  [46083, 10658.1, -0.675],
  [46086.4, 10664.6, -0.46],
  [46086.6, 10675.8, 0],
  [46062.6, 10850.2, 0],
  [46057.2, 10864.1, 0.419],
  [46050.3, 10873.1, 0.684],
].map(([x, z, m]) => {
  const { u, q } = frame({ x, z }, terraceAxis);
  return [u, q + (z === 10664.6 ? 0.46 : z === 10658.1 ? -0.14 : 0), m, z];
});
export const terraceMin = knots[0][0],
  terraceMax = knots.at(-1)![0];
// Parking changes sides twice. Keep the two slow shifts clear of the
// last and first bumpers, with zero curvature where the straight resumes.
function shift(u: number, start: number) {
  const t = Math.max(0, Math.min(1, (u - start) / 17));
  return t ** 3 * (10 + t * (-15 + t * 6));
}
export const terraceCentre = -1.87;
function along(s: number) {
  return (
    interpolate(knots, s) +
    // Shift gently towards the island once the parking row begins.
    0.36 *
      ease(s, terraceEnd, terraceEnd + 6.6) *
      ease(s, terraceEnd + 14.43, terraceEnd + 7.82) +
    0.286 * ease(s, -11.1, -3.2) * ease(s, 8.6, 0.5) +
    0.196 * ease(s, 0, 10) * ease(s, terraceEnd, terraceEnd - 10) +
    (terraceCentre - 0.196) * shift(s, 19.5) * shift(terraceEnd - s, 19.5)
  );
}
export function terraceLane(s: number, dir: number) {
  const p = terracePoint(s, along(s));
  p.yaw +=
    Math.atan2(along(s + 0.002) - along(s - 0.002), 0.004) +
    (dir < 0 ? Math.PI : 0);
  return p;
}
export function terracePose(startZ: number, t: number, dir: number) {
  const j = knots.findIndex((a) => Math.abs(a[3] - startZ) < 0.04);
  if (j > 0)
    return terraceLane(
      blend(knots[j - 1][0], knots[j][0], dir > 0 ? 1 - t : t),
      -dir,
    );
}

export function terraceLink(way: number, z: number) {
  return (
    way === terraceWay &&
    [10675.8, 10664.6, 10658.1, 10850.2, 10864.1, 10873.1].some(
      (t) => Math.abs(z - t) < 0.05,
    )
  );
}
const lower = (u: number) => -Math.max(0, u) * 0.0258;
const east = (u: number) => -10.71 - 0.00399 * u;
// The DTM is wider than the two parallel streets. A single transverse
// slope put the parked vehicles into a bank and drew terrain through the
// pavement. Sample two profiles, joining them before each access lane.
function sample(net: Network) {
  const line = (q: (s: number) => number) => {
    const raw = Array.from({ length: 148 }, (_, i) => {
      const u = i * 2 - 196;
      const p = at(u, q(u), palmAxis);
      return net.groundHeight(p.x, p.z);
    });
    const smooth = raw
      .slice(2, -2)
      .map(
        (_, i) =>
          (raw[i] +
            4 * raw[i + 1] +
            6 * raw[i + 2] +
            4 * raw[i + 3] +
            raw[i + 4]) /
          16,
      );
    return smooth
      .slice(1, -1)
      .map((h, i) => [2 * i - 190, h, (smooth[i + 2] - smooth[i]) / 4]);
  };
  const main = line(lower),
    service = line(east);
  const top = service.filter(([u]) => u >= -90 && u <= 22);
  for (const u of [-144, 62]) {
    const anchor = main.find(([x]) => x === u)!;
    const join = [u, anchor[1] - 0.016 * (east(u) - lower(u)), anchor[2]];
    if (u < 0) top.unshift(join);
    else top.push(join);
  }
  const start = frame(northWalk[0], palmAxis),
    end = northWalk.at(-1)!;
  const bottom = interpolate(top, start.u) - 0.016 * (start.q - east(start.u));
  const crest = net.groundHeight(end.x, end.z);
  const landing = net.groundHeight(northWalk[3].x, northWalk[3].z);
  return { main, top, bottom, landing, crest };
}
const profiles = new WeakMap<Network, ReturnType<typeof sample>>();
export function terraceHeight(net: Network, x: number, z: number, h: number) {
  if (!net.heights || !net.palmas) return h;
  const { u, q } = frame({ x, z }, palmAxis);
  if (q > 7 || q < -26 || u < -188 || u > 94) return h;
  let curves = profiles.get(net);
  if (!curves) {
    curves = sample(net);
    profiles.set(net, curves);
  }
  const d = lower(u) - q;
  // The eastern walk runs below the sports enclosure. Fade the
  // road profile into the original slope across the two gardens.
  const north = ease(u, -100, -124);
  const lip = 9.18 + 8.36 * ease(u, -166, -124);
  const bank = blend(ease(-q, 25.8, 20.25), ease(-q, lip + 9.4, lip), north);
  const outer = ease(u, -188, -178) * ease(u, 86.72, 71);
  const top = interpolate(curves.top, u) - 0.016 * (q - east(u));
  const base = interpolate(curves.main, u) + 0.016 * d;
  const long = ease(u, -120, -97) * ease(u, 32, 12);
  const deck = blend(
    base,
    top,
    ease(-q, 4.2 + long * 3.48, 6.12 + long * 2.15) *
      ease(u, -144, -132) *
      ease(u, 63, 51),
  );
  const road = blend(
    h,
    deck,
    outer *
      Math.max(
        ease(d, 2.51, 4.9),
        ease(u, -140, -152) * ease(d, 1.8, 3.8),
        ease(u, 50, 68) * ease(q, 7, 2),
      ) *
      bank,
  );
  if (q < -10.1 && u > -172 && u < -94) {
    const { along, distance } = closestWalk(x, z);
    const mid = northWalk[3].s;
    const floor =
      along < mid
        ? blend(curves.bottom, curves.landing, along / mid)
        : blend(
            curves.landing,
            curves.crest,
            (along - mid) / (walkLength - mid),
          );
    const s = u + Math.hypot(146.1, 20.7);
    const limit = Math.max(
      10.1,
      -northEdge(Math.min(s, northRoot), -1) +
        2.68 -
        0.98 * ease(s, 0, northRoot),
    );
    const weight =
      ease(distance, 3.8, 0.93) *
      ease(-q, limit, Math.min(15.34, limit + 1.25)) *
      ease(-q, 26, 25.19) *
      ease(u, -94, -99.2);
    return blend(road, floor, weight);
  }
  return road;
}
// Keep the coarse ground below the retaining wall, where a five-metre
// terrain cell spans both the pavement below and the higher service road.
export function terraceTerrain(x: number, z: number, h: number, net: Network) {
  const { u, q } = frame({ x, z }, palmAxis);
  if (u > 56 && u < 92 && q < -6 && q > -20)
    return Math.min(h, net.height(x, z) - 0.48);
  if (q > -2 || q < -18 || u < -185 || u > 56) return h;
  const p = at(u, -3, palmAxis);
  const low = net.height(p.x, p.z);
  return Math.min(h, low - 0.46);
}
export function terracePavement(way: number, p: Point) {
  if (way !== terraceWay) return false;
  const { u, q } = frame(p, terraceAxis);
  return u > 0 && u < terraceEnd && q >= -terraceWidth(u) - 0.1 && q <= 2.1;
}
export function terraceWidth(u: number) {
  return 1.95 + 1.23 * ease(u, terraceEnd, terraceEnd - 9);
}
type UV = [number, number];
export const terraceXY = (u: number, q: number): UV => {
  const a = frame(terracePoint(u, q), albahaca);
  return [a.u, a.q];
};
// Link each assumed opening to one dropped kerb using the centre of
// the corresponding OSM facade. Only the east pavement has driveways.
export const terraceGates = survey.gates;
const threshold = 1.72,
  shoulder = 2.53;
const gateDistance = (u: number) => {
  let d = Infinity;
  for (const gate of terraceGates) d = Math.min(d, Math.abs(u - gate.u));
  return d;
};
export const driveway = (u: number) =>
  Math.max(
    0,
    Math.min(1, (shoulder - gateDistance(u)) / (shoulder - threshold)),
  );
const lip = (u: number) => 0.144 - 0.117 * driveway(u);
export function terraceSlab(u: number, d: number) {
  const toe = lip(u) - 0.008 * Math.max(0, Math.min(1, (d - 0.18) / 0.06));
  return blend(toe, 0.144, Math.max(0, Math.min(1, (d - 0.24) / 0.6)));
}
export function drivewayContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  if (p.x < 46067 || p.x > 46089 || p.z < 10718 || p.z > 10824) return;
  const { u, q } = frame(p, terraceAxis);
  const d = -q - terraceWidth(u);
  if (d < -0.44 || d > 2.34 || gateDistance(u) > 3.84) return;
  const fade = (u: number, d: number) =>
    ease(gateDistance(u), 3.6, shoulder) * ease(d, 2.1, 1.52);
  support(
    u,
    q,
    yaw - terraceAxis.yaw,
    patch,
    tread,
    steer,
    scale,
    terraceWidth,
    (s, t) => {
      const depth = -t - terraceWidth(s);
      return terraceSlab(s, depth) * ease(depth, -0.2, 0.2) * fade(s, depth);
    },
    fade(u, d),
    -1,
  );
}
// Both margins must share a station for the road triangles. Snap a
// sample to each change in slope, retaining the two junction endpoints.
const stations = Array.from({ length: 321 }, (_, i) => (i * terraceEnd) / 320);
for (const gate of terraceGates)
  for (const offset of [-shoulder, -threshold, threshold, shoulder]) {
    const u = gate.u + offset;
    stations[Math.round((u * 320) / terraceEnd)] = u;
  }
export const terraceRims = [-1, 1].map((side) =>
  stations.map((u): Rim => {
    const q = side < 0 ? -terraceWidth(u) : 1.95;
    const depth = side < 0 ? 1.64 : 0.73;
    return {
      edge: terraceXY(u, q),
      back: terraceXY(u, q + side * depth),
      depth,
      station: u,
      height: side < 0 ? lip(u) : 0.144,
      dark: false,
      branch: false,
    };
  }),
);
export const terraceSegments = curbSegments(terraceRims);
// The paint follows three rows in all three flights. The occupancy is
// simulated. Leave two long intervals free along the retaining wall.
export const terraceCars: Parked[] = [];
export const terraceMarks: Mark[] = survey.paint.flatMap((run) =>
  run.map((dash) => {
    const [u, q, length] = dash.map(Number);
    return {
      a: terraceXY(u - length / 2, q),
      b: terraceXY(u + length / 2, q),
      width: 0.139,
    };
  }),
);
export const terraceGrates: Mark[] = [];
for (const [i, u] of [
  11.62, 17.5, 38, 44, 50, 81, 88, 95, 126, 132, 138, 158.62, 164.5,
].entries()) {
  const wall = u > 30 && u < 150;
  const p = terracePoint(u, wall ? 0.91 : -2.16);
  if (!wall) p.yaw += Math.PI;
  terraceCars.push({ ...p, index: [2, 1, 8, 2, 3, 5, 0, 8][i % 8] });
}
for (const side of [-1, 1]) {
  for (
    let station = side < 0 ? 14 : 22;
    station < terraceEnd - 7;
    station += 26
  ) {
    // Keep the simulated grates out of the driveway slopes.
    const u =
      side < 0 && gateDistance(station) < 3.6 ? station + 4.25 : station;
    const q = side < 0 ? -terraceWidth(u) + 0.22 : 1.73;
    terraceGrates.push({
      a: terraceXY(u - 0.39, q),
      b: terraceXY(u + 0.39, q),
      width: 0.34,
    });
  }
}
