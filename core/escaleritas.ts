import plan from "./gc23.json";
import type { Point } from "./network.ts";

const [x, z, inner, divider, outer, count, phase] = plan.circle;
export const escaleritas = {
  x,
  z,
  inner,
  divider,
  outer,
  count,
  phase,
  kerb: inner - 0.34,
};
export const roundWays = new Set([
  33549899, 1326128572, 1326128573, 1327124570, 1326128571, 1327272331,
]);
const arms = new Set([
  820510170, 203236850, 179223595, 178175785, 176322942, 32005222, 203236849,
  203236860, 203236859,
]);
export function upperWay(way: number) {
  return roundWays.has(way) || arms.has(way);
}
export const radius = (p: Point) => Math.hypot(p.x - x, p.z - z);
export function roundPose(a: Point, b: Point, t: number) {
  const u = Math.atan2(a.z - z, a.x - x),
    d = Math.atan2(b.z - z, b.x - x) - u;
  const angle = u + t * Math.atan2(Math.sin(d), Math.cos(d));
  const r = (divider + outer) * 0.5;
  return {
    x: x + Math.cos(angle) * r,
    z: z + Math.sin(angle) * r,
    yaw: angle - Math.PI / 2,
  };
}
export function outerLine(theta: number) {
  const angle = (theta * 180) / Math.PI;
  // Conservatively leave flank openings wherever an arm meets the circle.
  return (
    (angle > -128 && angle < -37) ||
    (angle > 109 && angle < 121) ||
    (angle > 39 && angle < 54) ||
    (angle > 1 && angle < 13)
  );
}
export function circlePaint(p: Point) {
  const r = radius(p);
  if (Math.abs(r - inner) < 0.086) return true;
  const a = Math.atan2(p.z - z, p.x - x);
  if (Math.abs(r - outer) < 0.086) return outerLine(a);
  const t = ((a - phase) * count) / (Math.PI * 2);
  return Math.abs(r - divider) < 0.08 && Math.abs(t - Math.round(t)) < 1 / 6;
}
