import type { Network } from "./network.ts";
import { riseLink } from "./pirez-rise.ts";
import { courtLink as bend } from "./pirez-court.ts";
import { pirezWay } from "./pirez.ts";
import { blend } from "./profile.ts";

// The map t parameter must remain available to controls and route tracking.
// Measure distance on each displaced lane independently. On the outside of
// the turn a given increment of map t represents a longer actual journey.
function courtLink(p: { x: number; z: number }) {
  const up = riseLink(p.z);
  return up < 0 ? bend(p) : 5 + up;
}
type Sample = { s: number; yaw: number; dry: number; rain: number };
type Guide = ReturnType<typeof profile>;
const cache = new WeakMap<Network, Map<number, Guide>>();
function profile(nodes: Sample[]) {
  const n = nodes.length - 1,
    origin = nodes[0].s;
  const length = nodes[n].s - origin;
  function sample(t: number, field: "s" | "dry" | "rain") {
    const d = Math.min(n, Math.max(0, t * n)),
      i = Math.min(n - 1, Math.floor(d));
    return blend(nodes[i][field], nodes[i + 1][field], d - i);
  }
  function fraction(s: number) {
    if (s >= length) return s / length;
    let lo = 0,
      hi = n;
    const target = s + origin;
    while (hi > lo + 1) {
      const mid = (lo + hi) >> 1;
      if (nodes[mid].s > target) hi = mid;
      else lo = mid;
    }
    return (lo + (target - nodes[lo].s) / (nodes[hi].s - nodes[lo].s)) / n;
  }
  return {
    length,
    fraction,
    travel: (t: number) => sample(t, "s") - origin,
    limit: (t: number, wet: boolean) =>
      Math.sqrt(sample(t, wet ? "rain" : "dry")),
  };
}
function build(net: Network, first: number, result: Map<number, Guide>) {
  const edges = [first];
  for (let j = 1; j < 9; j++) {
    const from = edges[j - 1],
      prev = courtLink(net.segment(Math.abs(from)).a);
    const next = net
      .choices(from)
      .find(
        (i) =>
          net.way(i)[0] === pirezWay &&
          courtLink(net.segment(Math.abs(i)).a) === prev + Math.sign(first),
      );
    if (!next) return;
    edges.push(next);
  }
  const points: Sample[] = [];
  let last = net.point(first, 0, true),
    s = 0;
  for (const edge of edges) {
    const segment: Sample[] = [];
    const steps = Math.ceil(net.len(edge) / 0.16);
    if (points.length) segment.push(points.at(-1)!);
    for (let j = segment.length; j <= steps; j++) {
      const p = net.point(edge, j / steps, true);
      s += Math.hypot(p.x - last.x, p.z - last.z);
      const sample = { s, yaw: p.yaw, dry: 144, rain: 144 };
      points.push(sample);
      segment.push(sample);
      last = p;
    }
    result.set(edge, profile(segment));
  }
  // Limit lateral acceleration on the bend and propagate a braking envelope
  // backwards, including the approach on the previous street segment.
  // At the western end the next node is itself the pedestrian crossing.
  const exit = first < 0 ? 6.35 : 11.11;
  for (let j = points.length - 1; j >= 0; j--) {
    const p = points[j],
      a = points[Math.max(0, j - 2)],
      b = points[Math.min(points.length - 1, j + 2)];
    const d = b.yaw - a.yaw;
    const curvature = Math.max(
      0.001,
      Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / (b.s - a.s),
    );
    const next = points[j + 1];
    const ds = next ? next.s - p.s : 0;
    p.dry = Math.min(
      2.35 / curvature,
      next ? next.dry + 2 * 1.95 * ds : exit ** 2,
    );
    p.rain = Math.min(
      1.76 / curvature,
      next ? next.rain + 2 * 1.6 * ds : (exit * 0.9) ** 2,
    );
  }
}
export function courtGuide(net: Network, i: number) {
  if (!i || net.way(i)[0] !== pirezWay) return;
  let index = cache.get(net);
  if (!index) {
    index = new Map();
    cache.set(net, index);
  }
  const hit = index.get(i);
  if (hit) return hit;
  let first = i;
  const sign = Math.sign(i);
  let prev = courtLink(net.segment(Math.abs(i)).a);
  if (prev < 0) return;
  while (prev !== (sign > 0 ? 0 : 8)) {
    const back = net
      .choices(-first)
      .find(
        (e) =>
          net.way(e)[0] === pirezWay &&
          courtLink(net.segment(Math.abs(e)).a) === prev - sign,
      );
    if (!back) return;
    first = -back;
    prev -= sign;
  }
  build(net, first, index);
  return index.get(i);
}
