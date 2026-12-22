import plan from "./matias.json";
import type { Point, Pose, Network } from "./network.ts";

const [x, z] = plan.start,
  dx = plan.end[0] - x,
  dz = plan.end[1] - z;
export const length = Math.hypot(dx, dz),
  cx = dx / length,
  cz = dz / length;
export const matias: Pose = { x, z, yaw: Math.atan2(dz, dx) };
export const arenaWay = plan.way,
  zebra = plan.zebra,
  crossingU = (zebra.lo + zebra.hi) / 2;
export const pathWidth = plan.width;
export const atCourt = (u: number, q: number) => ({
  x: x + u * cx - q * cz,
  z: z + u * cz + q * cx,
});
export const coordinates = (p: Point) => ({
  u: (p.x - x) * cx + (p.z - z) * cz,
  q: (p.z - z) * cx - (p.x - x) * cz,
});
export function arenaSite(net: Network) {
  for (const i of net.near(x, z, 12)) {
    const w = net.way(i);
    if (
      w[0] !== plan.way ||
      w[8] ||
      net.controls.get(net.to(i))?.[1] !== zebra.node
    )
      continue;
    const { a, b } = net.segment(i);
    if (
      Math.hypot(a.x - x, a.z - z) < 0.1 &&
      Math.hypot(b.x - plan.end[0], b.z - plan.end[1]) < 0.1
    )
      return { edge: i, t: 264 / length };
  }
}
export function arenaPaint(p: Point) {
  const { u, q } = coordinates(p);
  return (
    u >= zebra.lo &&
    u <= zebra.hi &&
    zebra.centres.some((v) => Math.abs(v - q) <= 0.25)
  );
}

// Cubic interpolation with a centred tangent at each measured station.
// Both bicycle wheels and the track mesh follow the same curve.
const knots = plan.track;
const slope = knots.map((_, j) => {
  const a = knots[Math.max(0, j - 1)],
    b = knots[Math.min(knots.length - 1, j + 1)];
  return (b[1] - a[1]) / (b[0] - a[0]);
});
export function cycleAxis(u: number) {
  let i = 0;
  while (i < knots.length - 2 && knots[i + 1][0] < u) i++;
  const [a, p] = knots[i],
    [b, r] = knots[i + 1];
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return (
    p +
    (r - p) * t * t * (3 - 2 * t) +
    (b - a) * t * (1 - t) * ((1 - t) * slope[i] - t * slope[i + 1])
  );
}
export function cycleLine(u: number, dir: number) {
  const q = cycleAxis(u) + dir * pathWidth * 0.25;
  const tangent = Math.atan((cycleAxis(u + 0.25) - cycleAxis(u - 0.25)) * 2);
  return {
    ...atCourt(u, q),
    yaw: matias.yaw + tangent + (dir < 0 ? Math.PI : 0),
  };
}
export const kerbHeight = (u: number) =>
  0.028 +
  0.106 * Math.min(1, Math.max(0, Math.abs(u - crossingU) - 2.15) / 1.45);

const clamp = (x: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, x));
function blend(u: number, a: number, b: number) {
  const t = clamp((u - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
const pivots = [
  [0, 0],
  [335.986, 0],
  [468.45, 1.271],
  [505.28, -0.101],
  [534.99, -2.998],
  [561.83, -7.373],
];
export function axis(u: number) {
  for (let i = 1; i < pivots.length; i++) {
    const [a, l] = pivots[i - 1],
      [b, h] = pivots[i];
    if (u <= b) return l + ((h - l) * (u - a)) / (b - a);
  }
  return pivots.at(-1)![1];
}
export const curb = (u: number) =>
  axis(u) +
  3.36 +
  0.44 * blend(u, 211, 242) +
  2.96 * blend(u, 244, 258) * (1 - blend(u, 284, 305)) -
  0.3 * blend(u, 392, 470);

export const westCurb = (u: number) => axis(u) - 3.17;
