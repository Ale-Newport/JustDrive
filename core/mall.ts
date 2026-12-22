import data from "./mall.json";
import survey from "./commercial.json";
import { frame, at } from "./light-frame.ts";
import type { Point } from "./network.ts";

export const boulevards = data.map((r) => {
  const [x, z] = r.end;
  const measurements = survey.find((m) => m.way === r.way)!;
  return {
    ...measurements,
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
export const mallStops = new Set(
  survey.flatMap((r) => r.stops.map((s) => s.id)),
);

type Line = Boulevard["middle"];
export const stripeQ = (line: Line, u: number) => line.q + u * line.slope;

// Stream the same intervals the tyres sample. Preserve phase at the intermediate
// OSM node and on either side of a rendering tile boundary.
export function* paintBands(road: Boulevard) {
  const end = road.length - 6;
  for (const line of [road.left, road.right]) {
    if (line) yield { line, start: 6, end, half: 0.054 };
  }
  const { first, step, size } = road.pattern;
  for (let u = first; u - size / 2 < end; u += step) {
    const start = Math.max(6, u - size / 2);
    if (u + size / 2 > start)
      yield {
        line: road.middle,
        start,
        end: Math.min(end, u + size / 2),
        half: 0.069,
      };
  }
}
export function commercialLane(road: Boulevard, u: number) {
  const path = (v: number) => {
    const center = 0.5 * (stripeQ(road.middle, v) + stripeQ(road.right, v));
    const k = Math.min(1, Math.max(0, Math.min(v, road.length - v) / 18));
    return 1.56 + (center - 1.56) * k * k * (3 - 2 * k);
  };
  const p = at(u, path(u), road);
  p.yaw += Math.atan((path(u + 0.05) - path(u - 0.05)) / 0.1);
  return p;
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
  const {
    left,
    middle,
    right,
    pattern: { first, step, size },
  } = road;
  if (
    Math.abs(q - stripeQ(right, u)) < 0.054 ||
    (left && Math.abs(q - stripeQ(left, u)) < 0.054)
  )
    return true;
  const phase = u - first;
  return (
    Math.abs(q - stripeQ(middle, u)) < 0.069 &&
    Math.abs(phase - Math.round(phase / step) * step) <= size * 0.5
  );
}
