import data from "./mall.json";
import { frame } from "./light-frame.ts";
import type { Point } from "./network.ts";

export const boulevards = data.map((r) => {
  const [x, z] = r.end;
  return {
    ...r,
    yaw: Math.atan2(z - r.z, x - r.x),
    length: Math.hypot(x - r.x, z - r.z),
  };
});
export type Boulevard = (typeof boulevards)[number];
const roads = new Map(boulevards.map((r) => [r.way, r]));
export const mallZebras = new Set(
  data.flatMap((r) => r.crossings.map((c) => c.node)),
);
export function boulevard(way: number, p: Point, pad = 0) {
  const road = roads.get(way);
  if (!road) return;
  const { u, q } = frame(p, road);
  return u >= -pad && u <= road.length + pad && Math.abs(q) < 15
    ? road
    : undefined;
}
export function kerbWidth(road: Boulevard, u: number) {
  const [a, b] = road.crossings;
  const start = 0.5 * a.count,
    end = 0.5 * b.count;
  const blend = (v: number) => Math.max(0, Math.min(1, 1 - v / 9));
  return (
    4.93 + (start - 4.93) * blend(u) + (end - 4.93) * blend(road.length - u)
  );
}
export function stripeCenters(count: number) {
  return Array.from({ length: count }, (_, i) => i - (count - 1) / 2);
}
export function mallPaint(road: Boulevard, p: Point) {
  const { u, q } = frame(p, road);
  if (u < 4 || u > road.length - 4) {
    const zebra = road.crossings[+(u > 4)],
      v = frame(p, zebra),
      l = v.q + (zebra.count - 1) * 0.5;
    return (
      Math.abs(v.u) <= zebra.length * 0.5 &&
      l >= -0.25 &&
      l <= zebra.count - 0.75 &&
      Math.abs(l - Math.round(l)) <= 0.25
    );
  }
  if (u < 6 || u > road.length - 6) return false;
  return Math.abs(q) <= 0.069
    ? u % 6 < 3
    : Math.abs(Math.abs(q) - 3.2) < 0.054 && u % 3 < 1;
}
