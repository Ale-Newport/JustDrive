import { feria, feriaRing } from "./feria.ts";
import { centre, ringWay, uv } from "./lazaro.ts";
import {
  clamp,
  distance,
  type Network,
  type Point,
  type Pose,
} from "./network.ts";
import { local } from "./parking.ts";

type Pair = [number, number];
// Arc length, not cubic parameter, controls motion. This keeps the speed
// continuous across graph nodes even where the lane does not follow the axis.
export function path(
  parts: Pair[][],
  project: (u: number, v: number) => Point = uv,
) {
  const points: (Point & { s: number })[] = [];
  for (const [a, b, c, d] of parts) {
    for (let j = points.length ? 1 : 0; j <= 96; j++) {
      const t = j / 96,
        h = 1 - t;
      const value = (i: number) =>
        h ** 3 * a[i] +
        3 * h * h * t * b[i] +
        3 * h * t * t * c[i] +
        t ** 3 * d[i];
      const p = project(value(0), value(1)),
        prev = points.at(-1);
      points.push({ ...p, s: prev ? prev.s + distance(p, prev) : 0 });
    }
  }
  const at = (s: number): Pose => {
    let lo = 0,
      hi = points.length - 1;
    while (hi > lo + 1) {
      const mid = (hi + lo) >> 1;
      if (points[mid].s > s) hi = mid;
      else lo = mid;
    }
    const a = points[lo],
      b = points[hi],
      t = clamp((s - a.s) / (b.s - a.s), 0, 1);
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      yaw: Math.atan2(b.z - a.z, b.x - a.x),
    };
  };
  return Object.assign(at, { lengthMetres: points.at(-1)!.s });
}

type Arm = { bearing: number; bend: Pair; handle: Pair };
const from: Record<number, Arm> = {
  756782663: { bearing: 0.68, bend: [4.6, -17.8], handle: [1.1, -28] },
  40890551: { bearing: 3.74, bend: [-4.1, 17.4], handle: [-1.25, 25] },
  40890552: { bearing: 2.55, bend: [13.9, 8.35], handle: [18, 6.53] },
  71234082: { bearing: -0.83, bend: [-15.9, -5.7], handle: [-23, -4.4] },
};
const to: Record<number, Arm> = {
  756782663: { bearing: -0.68, bend: [-5.3, -17.7], handle: [-2.05, -28] },
  40890551: { bearing: 2.48, bend: [4.5, 17.9], handle: [2, 26] },
  40890543: { bearing: 0.32, bend: [9.6, -10.7], handle: [11, -10.25] },
  71234083: { bearing: 4.08, bend: [-15.6, 8.15], handle: [-24, 8.18] },
};
function pair(p: Point): Pair {
  const a = local(p, centre);
  return [a.right, a.along];
}
function circle(a: number, arm = 0, radius = 11.9): Pair {
  return [
    radius * Math.sin(a) + arm * Math.cos(a),
    -radius * Math.cos(a) + arm * Math.sin(a),
  ];
}
function lane(net: Network, route: number[]) {
  const entry = route[0],
    exit = route.at(-1)!;
  const a = from[net.way(entry)[0]],
    b = to[net.way(exit)[0]];
  if (!a || !b) return;
  const start = pair(net.point(entry, 0, true)),
    end = pair(net.point(exit, 1, true));
  let delta = b.bearing - a.bearing;
  if (delta < -0.8) delta += Math.PI * 2;
  const parts: Pair[][] = [];
  if (delta < 0.45) {
    // For the first exit, smoothly round the corner outside the island.
    const mid = (a.bearing + b.bearing) / 2;
    const r = 13.6;
    parts.push(
      [start, a.handle, circle(mid, -4, r), circle(mid, 0, r)],
      [circle(mid, 0, r), circle(mid, 3, r), b.handle, end],
    );
  } else {
    const join = (p: Arm, reverse: number): Pair[] => {
      const end = circle(p.bearing),
        d = Math.hypot(end[0] - p.bend[0], end[1] - p.bend[1]);
      return [p.bend, circle(p.bearing, reverse * d * 0.4), end];
    };
    // Two cubics give enough room to establish a tangent before merging.
    const connect = (arm: Arm, p: Pair, sg: number) => {
      const [m, q, e] = join(arm, sg);
      const h: Pair = [
        m[0] + (arm.handle[0] - m[0]) * 0.29,
        m[1] + (arm.handle[1] - m[1]) * 0.29,
      ];
      const k: Pair = [2 * m[0] - h[0], 2 * m[1] - h[1]];
      return [
        [p, arm.handle, h, m],
        [m, k, q, e],
      ];
    };
    parts.push(...connect(a, start, -1));
    const steps = Math.ceil(delta / 1.1),
      step = delta / steps;
    for (let i = 0; i < steps; i++) {
      const lo = a.bearing + step * i,
        hi = lo + step,
        w = (4 / 3) * 11.9 * Math.tan(step / 4);
      parts.push([circle(lo), circle(lo, w), circle(hi, -w), circle(hi)]);
    }
    parts.push(
      ...connect(b, end, 1)
        .reverse()
        .map((part) => part.reverse()),
    );
  }
  return splitLane(net, route, path(parts));
}

export function splitLane(
  net: Network,
  route: number[],
  curve: ReturnType<typeof path>,
  approach?: [number, number],
) {
  // Filter the small changes in curvature where an arc meets a flare.
  // Use the physical distance along the curve for the kernel, fading it
  // near each end so the endpoints remain tied to the imported lanes.
  const sample = (s: number) => {
    const w = Math.min(3.9, s, curve.lengthMetres - s);
    if (w < 0.001) return curve(s);
    let x = 0,
      z = 0;
    for (let j = -4; j <= 4; j++) {
      const p = curve(s + (j * w) / 4);
      x += p.x * (5 - Math.abs(j));
      z += p.z * (5 - Math.abs(j));
    }
    const a = curve(s - w * 0.65),
      b = curve(s + w * 0.65);
    return { x: x / 25, z: z / 25, yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  const lengths = route.map((i) => net.len(i));
  if (approach) {
    lengths[0] = approach[0];
    lengths[lengths.length - 1] = approach[1];
  }
  const rest = lengths.slice(1, -1).reduce((a, b) => a + b, 0);
  const share = Math.min(
    (0.91 * curve.lengthMetres) / (lengths[0] + lengths.at(-1)!),
    1,
  );
  lengths[0] *= share;
  lengths[lengths.length - 1] *= share;
  const ratio = (curve.lengthMetres - lengths[0] - lengths.at(-1)!) / rest;
  for (let i = 1; i < lengths.length - 1; i++) lengths[i] *= ratio;
  let at = 0;
  const edges = route.map((edge, i) => {
    const s = at,
      length = lengths[i];
    at += length;
    return {
      edge,
      length,
      next: route[i + 1],
      position: (t: number) => sample(s + t * length),
    };
  });
  return { edges, index: 0 };
}

export type Lane = NonNullable<ReturnType<typeof lane>>;
export function ringLane(
  net: Network,
  entry: number,
  first: number,
  random: () => number,
) {
  const route = [entry];
  let i = first;
  for (let n = 0; n < 24; n++) {
    route.push(i);
    const options = net.choices(i),
      exit = options.find((j) => !net.way(j)[9]);
    if (exit && (random() < 0.5 || n >= 14)) return lane(net, [...route, exit]);
    const next = options.find((j) => net.way(j)[0] === ringWay);
    if (!next || next === first) return;
    i = next;
  }
}

// Remaining path along the circulating carriageway. Close on a curve
// does not necessarily mean travelling towards this particular entry.
export function approachingEntry(
  net: Network,
  ring: number,
  other: Pose,
  edge: number,
  extra = 0,
) {
  if (!edge || !net.way(edge)[9]) return false;
  const merge = net.from(ring),
    speed = Math.max(0, Number("v" in other ? other.v : 5));
  const horizon = Math.min(34 + extra, 5.5 + extra + speed * 2.7);
  if (feriaRing.has(net.way(ring)[0])) {
    // The logical node is upstream of the geometric merge. The car
    // remains a conflict while its rear sweeps across the incoming lane.
    const node = net.node(merge);
    const bearing = (p: Point) => Math.atan2(p.z - feria.z, p.x - feria.x);
    const delta = bearing(other) - bearing(node);
    const along = 9.8 * Math.atan2(Math.sin(delta), Math.cos(delta));
    return (
      distance(other, feria) < 20 &&
      along > -9.1 - extra * 0.5 &&
      along < horizon + 3
    );
  }
  if (distance(other, net.node(merge)) > horizon + 4) return false;
  let along = net.len(edge) * (1 - net.project(other, edge).t);
  for (let j = 0; j < 40 && along < horizon; j++) {
    if (net.to(edge) === merge) return true;
    const next = net.choices(edge).find((i) => net.way(i)[9]);
    if (!next || next === ring) break;
    along += net.len(next);
    edge = next;
  }
  return false;
}
