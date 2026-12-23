import survey from "./patio-alto.json";
import { hillFrame, promenadeLevel } from "./graderio.ts";
import { at, frame } from "./light-frame.ts";
import type { Network, Point } from "./network.ts";
import type { Parked } from "./parking.ts";
import { ease, interpolate, blend } from "./profile.ts";
import { grateContact, type Patch } from "./surface.ts";

export const sackWay = survey.way;
const [[x, z], [a, b]] = survey.spine;
export const sackAxis = { x: a / 10, z: b / 10, yaw: Math.atan2(z - b, x - a) };
export const sackPoint = (u: number, q: number) => at(u, q, sackAxis);
export const sackFrame = (p: Point) => frame(p, sackAxis);
export const sackEnd = 72,
  sackStart = -12;
const {
  edges: [left, right],
  slope,
  covers,
} = survey;
export { covers };
// The photographs resolve the kerb along the rows. The apron between
// the last parking spaces and the garden is a hand fit to the curve.
const apron = [
  [sackStart, 9.78, 0.57],
  [-7, 11.86, 0.084],
  [-3.4, 11.8, -0.17],
  [-1, 10.8, -0.94],
  [0.79, 8.06, -2.36],
  [2.12, 5.23, -1.23],
  [4, 3.8, -0.36],
  [6, right + 6 * slope, slope],
];
const taper = (u: number) => ease(u, 63, sackEnd);
export function sackLip(u: number, side: number) {
  const q =
    side < 0
      ? left + Math.max(0, u) * slope
      : u < 6
        ? interpolate(apron, u)
        : right + u * slope;
  return blend(q, side * 1.95, taper(u));
}
export function sackPavement(way: number, p: Point) {
  if (way !== sackWay) return false;
  const { u, q } = sackFrame(p);
  if (u > sackEnd) {
    const { path } = sackCorners[q < 0 ? 0 : 1];
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j];
      if (u <= b.u)
        return (
          Math.abs(q) <= Math.abs(blend(a.q, b.q, (u - a.u) / (b.u - a.u)))
        );
    }
    return false;
  }
  return u >= sackStart && q >= sackLip(u, -1) && q <= sackLip(u, 1);
}
export function sackLane(u: number, dir: number) {
  const centre = (x: number) =>
    ((left + right) * 0.5 + slope * x) * ease(x, 0, 6) * (1 - taper(x));
  const p = sackPoint(u, centre(u));
  p.yaw +=
    Math.atan((centre(u + 0.01) - centre(u - 0.01)) / 0.02) +
    (dir > 0 ? Math.PI : 0);
  return p;
}

const levels = new WeakMap<Network, number[][]>();
function profile(net: Network) {
  let knots = levels.get(net);
  if (knots) return knots;
  const sample = (u: number) => {
    const p = sackPoint(u, 0.3);
    return net.groundHeight(p.x, p.z);
  };
  const smooth = (u: number) =>
    (sample(u - 10) +
      4 * sample(u - 5) +
      6 * sample(u) +
      4 * sample(u + 5) +
      sample(u + 10)) /
    16;
  knots = [];
  for (let u = -15; u <= 75; u += 5)
    knots.push([u, smooth(u), (smooth(u + 5) - smooth(u - 5)) / 10]);
  levels.set(net, knots);
  return knots;
}
export function sackHeight(net: Network, x: number, z: number, h: number) {
  const { u, q } = sackFrame({ x, z });
  if (u < -14 || u > 74 || q < -6 || q > 17) return h;
  const weight =
    ease(u, -14, sackStart) *
    ease(u, 74, 60) *
    ease(q, -6, -3.18) *
    ease(q, sackLip(u, 1) + 4.2, sackLip(u, 1) + 1.85);
  if (!weight) return h;
  let height = interpolate(profile(net), u) + 0.011 * (q - 0.3);
  // Meet both branches of the upper walk without a bump at the kerb.
  if (u < 0)
    height = blend(
      promenadeLevel(net, hillFrame({ x, z }).u),
      height,
      ease(u, sackStart, 0),
    );
  return blend(h, height, weight);
}
// Each road panel terminates at the same two points as its wheel barrier.
export const sackStations = Array.from({ length: 157 }, (_, i) =>
  i < 90 ? sackStart + i * 0.2 : 6 + (i - 90),
);
export const sackKerbHeight = 0.135;
function kerb(u: number, q: number, v: number, r: number, side: number) {
  const a = sackPoint(u, q),
    b = sackPoint(v, r),
    length = Math.hypot(b.x - a.x, b.z - a.z),
    tx = (b.x - a.x) / length,
    tz = (b.z - a.z) / length;
  return {
    x: a.x,
    z: a.z,
    tx,
    tz,
    nx: side * tz,
    nz: -side * tx,
    height: sackKerbHeight,
    length,
  };
}
export const sackKerbs = sackStations.slice(1).flatMap((v, i) => {
  const u = sackStations[i];
  return [-1, 1].map((side) =>
    kerb(u, sackLip(u, side), v, sackLip(v, side), side),
  );
});
export const endCrossings = Array.from({ length: 17 }, (_, j) =>
  blend(sackLip(sackStart, -1), sackLip(sackStart, 1), j / 16),
);
for (let j = 1; j < endCrossings.length; j++)
  sackKerbs.push(
    kerb(sackStart, endCrossings[j - 1], sackStart, endCrossings[j], 1),
  );

// Join the last slab to the actual endpoints of the procedural
// sidewalks of Calle Diego Betancor Suárez (24 m and 3 m stations).
export const sackCorners = [-1, 1].map((side) => {
  const a = side > 0 ? { x: 46222.9, z: 10735.3 } : { x: x / 10, z: z / 10 };
  const target =
    side > 0 ? { x: x / 10, z: z / 10 } : { x: 46231.6, z: 10683.4 };
  const site = { ...a, yaw: Math.atan2(target.z - a.z, target.x - a.x) };
  const end = (d: number) => sackFrame(at(side > 0 ? 24 : 3, -3.12 - d, site));
  const d = end(0),
    last = end(2.1);
  const path = Array.from({ length: 13 }, (_, j) => {
    const t = j / 12;
    return {
      u: blend(sackEnd, d.u, t * (2 - t)),
      q: blend(1.95 * side, d.q, t * t),
    };
  });
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1],
      r = path[i];
    sackKerbs.push(kerb(p.u, p.q, r.u, r.q, side));
  }
  return { path, last, side };
});

// Signed area between the axes and a corner inside a disc. Split the
// integral at the intersection of the horizontal edge and the circle.
function quadrant(x: number, y: number, r: number) {
  const a = Math.min(Math.abs(x), r),
    b = Math.min(Math.abs(y), r);
  const integral = (t: number) =>
    0.5 *
    (t * Math.sqrt(Math.max(0, r * r - t * t)) + r * r * Math.asin(t / r));
  const cut = Math.min(a, Math.sqrt(Math.max(0, r * r - b * b)));
  return (
    Math.sign(x * y) * (cut * b + (a > cut ? integral(a) - integral(cut) : 0))
  );
}
export function discShare(
  x: number,
  z: number,
  yaw: number,
  tread: number,
  scale: number,
  r: number,
) {
  const a = tread * 0.35 * scale,
    b = tread * 0.5;
  if (a <= 0 || b <= 0) return 0;
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    u = Math.abs(x * c + z * s),
    v = Math.abs(z * c - x * s);
  if (Math.max(0, u - a) ** 2 + Math.max(0, v - b) ** 2 >= r * r) return 0;
  if ((u + a) ** 2 + (v + b) ** 2 <= r * r) return 1;
  const area =
    quadrant(u + a, v + b, r) -
    quadrant(u - a, v + b, r) -
    quadrant(u + a, v - b, r) +
    quadrant(u - a, v - b, r);
  return Math.max(0, Math.min(1, area / (4 * a * b)));
}
export function coverContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = sackFrame(p);
  for (const [x, z, r] of covers) {
    if (
      Math.abs(x - u) > r + tread * scale + tread ||
      Math.abs(z - q) > r + tread * scale + tread
    )
      continue;
    grateContact(
      (a, b, theta, width, _shear, k = 1) =>
        discShare(a, b, theta, width, k, r),
      u - x,
      q - z,
      yaw - sackAxis.yaw,
      patch,
      tread,
      steer,
      scale,
    );
  }
}

// Representative occupancy. Preserve a clear reversing space and two
// gaps in the longitudinal rows. Vehicle types and poses are illustrative.
export const sackCars: Parked[] = [
  ...[8.1, 13.6, 19.5, 30.7, 36.3, 42.2, 47.9, 53.42, 59.15].map((u, i) => [
    u,
    sackLip(u, -1) + 1,
    [1, 2, 8, 4, 0, 2, 3, 5, 8][i],
    Math.PI + slope + ((i % 3) - 1) * 0.008,
  ]),
  ...[9, 14.7, 20.23, 26.1, 31.9, 37.5, 48.91, 54.24, 60.1].map((u, i) => [
    u,
    sackLip(u, 1) - 1,
    [3, 0, 5, 8, 3, 1, 2, 8, 1][i],
    slope + ((i % 3) - 1) * 0.011,
  ]),
  [-9.55, -1.36, 8, Math.PI + 0.04],
  [-9.53, 0.99, 5, 0],
  [-9.7, 3.4, 3, -0.05],
  [-9.8, 5.82, 2, 0.07],
  [-9.5, 8.12, 1, Math.PI - 0.09],
  [-5.91, 9.55, 0, 1.52],
  [-3.56, 9.59, 2, -1.6],
  [-1.42, 8.4, 3, -1.42],
].map(([u, q, index, angle]) => ({
  ...sackPoint(u, q),
  index,
  yaw: sackAxis.yaw + angle,
}));
