import plan from "./fondos.json";
import type { Network, Point, Pose } from "./network.ts";

const [x, z] = plan.start;
const dx = plan.end[0] - x,
  dz = plan.end[1] - z;
export const fondosWay = plan.way,
  length = Math.hypot(dx, dz),
  cx = dx / length,
  cz = dz / length;
export const origin: Pose = { x, z, yaw: Math.atan2(dz, dx) };
export const [west, east] = plan.widths;
export const carriage = { lo: -west, hi: east };
export const bays = { lo: -west - 2.08, hi: east + 2.06 };
export function frame(p: Point) {
  const u = (p.x - x) * cx + (p.z - z) * cz;
  return { u, q: (p.z - z) * cx - (p.x - x) * cz - centre(u) };
}
export function easing(t: number) {
  const a = Math.max(0, Math.min(1, t));
  return a * a * a * (10 + a * (6 * a - 15));
}
// Fade the survey offset to the graph outside the measured stretch.
export function centre(u: number) {
  const base = plan.origin + plan.slope * u;
  if (u < 0)
    return (
      base * easing((u + 56.34) / 56.34) +
      0.01655 * -u * (1 - easing((u + 56.34) / 56.34))
    );
  if (u > length) return base * (1 - easing((u - length) / 50.79));
  return base;
}
export function lane(u: number, side: number) {
  const v = side < 0 ? -west * 0.5 : east * 0.5;
  return (
    1.56 * side +
    (v - 1.56 * side) * easing((u + 55) / 52) * easing((324 - u) / 48)
  );
}
export function station(u: number, q: number): Pose {
  const offset = centre(u) + q;
  return {
    x: x + cx * u - cz * offset,
    z: z + cz * u + cx * offset,
    yaw: origin.yaw + Math.atan((centre(u + 0.25) - centre(u - 0.25)) * 2),
  };
}
export function section(id: number, az: number) {
  return id === fondosWay && az <= 11797.3 && az >= 11489.5;
}
export function rightLane(p: Pose) {
  const { u } = frame(p);
  if (u <= -55 || u >= 324) return;
  return station(u, lane(u, 1));
}
export function changeSite(net: Network) {
  for (const i of net.near(x, z, 12)) {
    const w = net.way(i);
    if (w[0] !== fondosWay || !w[4] || w[5] !== 2 || w[8]) continue;
    const { a, b } = net.segment(i);
    if (
      Math.hypot(a.x - x, a.z - z) < 0.1 &&
      Math.hypot(b.x - plan.end[0], b.z - plan.end[1]) < 0.1
    )
      return { edge: i, t: 14 / length };
  }
}
export const stripe = 0.075;
export function marked(p: Point) {
  const { u, q } = frame(p);
  if (u < 0 || u > length) return false;
  if (Math.abs(q) < stripe)
    return plan.dashes.some(([a, b]) => u >= a && u <= b);
  if (Math.abs(q + west) < 0.06) return u % 3 < 0.8;
  return Math.abs(q - east) < 0.06 && u % 1.8 < 1;
}
