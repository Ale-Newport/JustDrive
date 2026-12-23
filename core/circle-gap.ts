import type { Network, Pose } from "./network.ts";
export type Link = {
  length: number;
  entry: number;
  limit?: number;
  merge: number;
  back: number;
  hold: number;
  position: (t: number) => Pose;
};

type Driver = Pose & { edge: number; t: number; v: number };
export function circleGap(
  ways: Set<number>,
  link: (net: Network, i: number) => Link | undefined,
  bearing: (p: Pose) => number,
  outer: number,
) {
  function span(a: number, b: number) {
    return outer * Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }

  // A long tangent shares the circulating lane well before its logical merge
  // node. Reserve the full overlap, including a stationary queue on the ring.
  return function (
    net: Network,
    a: Driver,
    b: Driver,
    along: number,
    across: number,
  ) {
    const us = link(net, a.edge),
      them = link(net, b.edge);
    const ring = ways.has(net.way(a.edge)[0]),
      other = ways.has(net.way(b.edge)[0]);
    let gap = Infinity;
    if (
      us?.entry &&
      us.hold - a.t * us.length > -1.7 &&
      (other ||
        (them?.entry &&
          them.entry !== us.entry &&
          them.hold - b.t * them.length < -1.7))
    ) {
      const dist = span(bearing(b), us.merge);
      if (dist < Math.max(21, us.back + 8 + b.v * 3.6) && dist > -8)
        gap = us.hold - a.t * us.length + 3.1;
    }
    if (ring && other) {
      const ds = span(bearing(a), bearing(b));
      if (ds > 0 && ds < 35) gap = Math.min(gap, ds - 3.5);
    }
    if (
      (ring || us) &&
      (other || them) &&
      along > 0 &&
      along < 14 &&
      Math.abs(across) < 3.15 &&
      Math.cos(a.yaw - b.yaw) > 0.36
    ) {
      // A driver waiting outside the ring yields to the circulating lane.
      const waiting = them?.entry && them.hold - b.t * them.length > -1.7;
      if (!ring || !waiting) gap = Math.min(gap, along - 3.53);
    }
    return gap;
  };
}
