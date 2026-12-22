import data from "./signals.json";
import type { Point, Pose } from "./network.ts";

export const { sites, plan } = data;
export const [central, feloWest, feloEast, escaleritasWest, escaleritasEast] =
  sites;
export type Site = (typeof sites)[number];
export function frame(p: Point, s: Pose = central) {
  const c = Math.cos(s.yaw),
    d = Math.sin(s.yaw),
    x = p.x - s.x,
    z = p.z - s.z;
  return { u: c * x + d * z, q: c * z - d * x };
}
export function at(u: number, q: number, s: Pose = central) {
  const c = Math.cos(s.yaw),
    d = Math.sin(s.yaw);
  return { x: s.x + c * u - d * q, z: s.z + d * u + c * q, yaw: s.yaw };
}
