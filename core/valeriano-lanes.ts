import { path } from "./ring-lanes.ts";
import { circleGap, type Link } from "./circle-gap.ts";
import {
  valeriano,
  ringWays,
  ringArms,
  ringLane,
  radius,
  outer,
  laneRadius,
} from "./valeriano.ts";
import type { Network, Pose } from "./network.ts";

// Handle length as a fraction of each branch chord. The shortest
// approach needs more curvature before the merge than the south legs.
const handles: Record<number, [number, number]> = {
  158806405: [0.2, 0.4],
  158806408: [0.38, 0.2],
  31545092: [0.44, 0.32],
  31545102: [0.3, 0.44],
  40890543: [0.3, 0.48],
  40890552: [0.46, 0.3],
  158857616: [0.36, 0.34],
  820950676: [0.3, 0.48],
};
const cache = new WeakMap<Network, Map<number, Link>>();
const bearing = (p: Pose) => Math.atan2(p.z - valeriano.z, p.x - valeriano.x);
const handle = (p: Pose, d: number): [number, number] => [
  p.x + Math.cos(p.yaw) * d,
  p.z + Math.sin(p.yaw) * d,
];

// Each of the eight branches has one graph edge next to the ring.
// Match the actual adjacent lanes, even at the split between two ways.
export function valerianoLinks(net: Network) {
  const known = cache.get(net);
  if (known) return known;
  const links = new Map<number, Link>();
  const nearby = [...net.near(valeriano.x, valeriano.z, 65)];
  const ring = nearby.filter((i) => ringWays.has(net.way(i)[0]));
  for (const i of ring) {
    const { a, b } = net.segment(i);
    const position = (t: number) => ringLane(a, b, t);
    const span = bearing(position(0)) - bearing(position(1));
    const length = laneRadius * Math.atan2(Math.sin(span), Math.cos(span));
    links.set(i, { position, length, entry: 0, back: 0, hold: 0, merge: 0 });
  }
  for (const i of nearby) {
    const id = net.way(i)[0];
    if (!ringArms.has(id)) continue;
    const enter = ring.find((j) => net.to(i) === net.from(j));
    const exit = ring.find((j) => net.to(j) === net.from(i));
    if (!enter && !exit) continue;
    const before =
      exit ??
      nearby.find((j) => net.to(j) === net.from(i) && net.way(j)[0] === id);
    const after =
      enter ??
      nearby.find((j) => net.from(j) === net.to(i) && net.way(j)[0] === id);
    if (!before || !after) continue;
    const a = net.point(before, 1, true),
      b = net.point(after, 0, true);
    const len = Math.hypot(a.x - b.x, a.z - b.z);
    const [start, end] = handles[id];
    const curve = path(
      [
        [
          handle(a, 0),
          handle(a, len * start),
          handle(b, -len * end),
          handle(b, 0),
        ],
      ],
      (x, z) => ({ x, z }),
    );
    const length = curve.lengthMetres;
    let hold = length;
    let bend = 0;
    for (let j = 1; j <= 48; j++) {
      const delta =
        curve((length * j) / 48).yaw - curve((length * (j - 1)) / 48).yaw;
      bend = Math.max(
        bend,
        (Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) * 48) / length,
      );
    }
    if (enter)
      while (hold > 0 && radius(curve(hold)) < outer + 3.09) hold -= 0.05;
    links.set(i, {
      position: (t) => curve(length * t),
      length,
      entry: enter ? id : 0,
      limit: Math.min(4.1, Math.sqrt(2.15 / bend)),
      merge: bearing(b),
      hold: Math.max(0, hold),
      back: length - Math.max(0, hold),
    });
  }
  cache.set(net, links);
  return links;
}
export function valerianoLink(net: Network, i: number) {
  if (i <= 0) return;
  const id = net.way(i)[0];
  if (ringWays.has(id) || ringArms.has(id)) return valerianoLinks(net).get(i);
}
// A driver's closest graph edge can flicker between a tangent and the
// ring during a lane change. Test the occupied annulus instead. Estimate the
// time until our tail clears the shared arc: branch speed, launch and a
// margin for the rear overhang. Speeds are expressed on the outer circle.
export function driverYield(
  link: Link,
  t: number,
  player: Pose,
  speed: number,
  wet: boolean,
) {
  const remaining = link.hold - t * link.length;
  if (!link.entry || remaining <= -1.7) return Infinity;
  const r = radius(player);
  if (r < 20.4 || r > outer) return Infinity;
  const delta = bearing(player) - link.merge;
  const lead = laneRadius * Math.atan2(Math.sin(delta), Math.cos(delta));
  const travel = (Math.max(0, speed) * laneRadius) / r;
  const horizon = link.back / (link.limit ?? 4.1) + (wet ? 2.7 : 2.25);
  const reserve = Math.max(21, link.back + 8 + travel * horizon);
  return lead > -8 && lead < reserve ? remaining + 3.1 : Infinity;
}

export const valerianoGap = circleGap(
  ringWays,
  valerianoLink,
  bearing,
  laneRadius,
);
