import plan from "./transit.json";
import type { Point, Way } from "./network.ts";

const [[x, z], [endX, endZ]] = plan.axis;
export const albahaca = { x, z, yaw: Math.atan2(endZ - z, endX - x) };
const c = Math.cos(albahaca.yaw),
  s = Math.sin(albahaca.yaw);
export const corridor = (r: Way, z: number) =>
  r[0] === 44886592 && z > 10660 && z < 10810;
export const busBays = (r: Way, z: number) => corridor(r, z) && z > 10790;
export const schoolCrossing = (id: number) =>
  id === 569077103 || id === 4278326020;
export const laneCentre = plan.lines[1];
export const halfLane = (plan.lines[2] - laneCentre) / 2;
export const curb = 6.05;
export function schoolPaint(p: Point) {
  const dx = p.x - x,
    dz = p.z - z;
  const d = c * dx + s * dz,
    q = c * dz - s * dx;
  for (const crossing of plan.crossings) {
    if (d >= crossing.lo && d <= crossing.hi)
      return crossing.stripes.some((v) => Math.abs(v - q) <= 0.25);
  }
  return false;
}
