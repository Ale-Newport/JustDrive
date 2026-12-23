import type { Network, Point, Pose } from "./network.ts";
import type { Pair } from "./pilar.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { bodyCenter, hullDistance, trafficModel } from "./contact.ts";
import { cars } from "./vehicle.ts";
import survey from "./profesor-reina.json";

export type ReinaTurn = "WS" | "SE" | "ES";
export const reinaTurns: ReinaTurn[] = ["WS", "SE", "ES"];
type Guide = Lane & {
  reina: ReinaTurn;
  position: (s: number) => Pose;
  length: number;
  stop?: number;
};
const cache = new Map<ReinaTurn, Guide>();
const arms: Record<ReinaTurn, number[]> = {
  WS: [224653, 224654, 224655, 224656, 224657],
  SE: [224669, 224670],
  ES: [-224670, -224669],
};
const curves: Record<ReinaTurn, Pair[][]> = {
  WS: [
    [
      [-213.469, -7.14],
      [-210.27, -7.16],
      [-207.18, -6.8],
      [-204.05, -4.41],
    ],
    [
      [-204.05, -4.41],
      [-200.72, -1.86],
      [-199.87, 2.52],
      [-200.39, 6.54],
    ],
    [
      [-200.39, 6.54],
      [-200.92, 10.64],
      [-201.08, 13.01],
      [-203.264, 14.514],
    ],
  ],
  SE: [
    [
      [-201.496, 17.086],
      [-193.52, 11.6],
      [-181.49, 3.55],
      [-175.35, -1.46],
    ],
    [
      [-175.35, -1.46],
      [-171.76, -4.39],
      [-169.62, -7.62],
      [-166.57138, -7.64002],
    ],
  ],
  ES: [
    [
      [-166.58862, -10.75998],
      [-170.27, -10.74],
      [-171.55, -6.91],
      [-175.01, -4.53],
    ],
    [
      [-175.01, -4.53],
      [-183.87, 1.56],
      [-197.92, 10.83],
      [-203.264, 14.514],
    ],
  ],
};
export function reinaRoute(turn: ReinaTurn): Guide {
  const known = cache.get(turn);
  if (known) return { ...known };
  const ids = arms[turn];
  const curve = path(curves[turn], (u, q) => ({
    x: 46365.48 + u,
    z: 10128.6 + q,
  }));
  const length = curve.lengthMetres;
  const position = (s: number) => {
    const a = curve(s - 0.12),
      b = curve(s + 0.12);
    return { ...curve(s), yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  // Solve the intersection with the oblique STOP stripe along the curve.
  function stopStation() {
    let lo = 17.73,
      hi = length;
    for (let j = 0; j < 20; j++) {
      const mid = (lo + hi) * 0.5,
        p = curve(mid);
      const bar =
        (survey.flights[0].stop![0] + survey.flights[0].stop![1]) * 0.5 +
        0.39 -
        ((p.x - 46365.48 + 203.35) * 0.82) / 5.59;
      if (p.z - 10128.6 < bar) lo = mid;
      else hi = mid;
    }
    return (lo + hi) * 0.5;
  }
  const stations =
    turn === "WS"
      ? [0, 6.94, 12.5, 17.73, stopStation(), length]
      : turn === "SE"
        ? [0, length - 6.22, length]
        : [0, 6.63, length];
  const edges = ids.map((edge, j) => {
    const start = stations[j],
      length = stations[j + 1] - start;
    return {
      edge,
      next: ids[j + 1],
      length,
      position: (t: number) => position(start + t * length),
    };
  });
  const lane = {
    reina: turn,
    index: 0,
    edges,
    position,
    length,
    stop: turn === "ES" ? undefined : stations.at(-2),
  };
  cache.set(turn, lane);
  return { ...lane };
}
export function reinaLane(edge: number) {
  const turn =
    edge >= 224653 && edge <= 224657
      ? "WS"
      : edge === 224669 || edge === 224670
        ? "SE"
        : edge === -224669 || edge === -224670
          ? "ES"
          : undefined;
  if (!turn) return;
  const lane = reinaRoute(turn);
  lane.index = arms[turn].indexOf(edge);
  return lane;
}
export const onReina = (lane?: Lane): lane is Guide =>
  !!lane && "reina" in lane;
// At the island the graph axis of the slip runs through the eastbound
// lane. Project onto the fitted lanes to follow a real turn and keep a
// car travelling straight on Virgen del Pilar. The graph stays unchanged.
export function reinaMatch(
  net: Network,
  p: Point & { yaw?: number },
  i: number,
  t: number,
) {
  if (p.yaw === undefined) return;
  if (
    i === 224658 ||
    i === 224659 ||
    i === 224660 ||
    i === 224673 ||
    i === 25543
  ) {
    const sign = Math.cos(p.yaw - net.segment(i).yaw) >= 0 ? 1 : -1;
    const q = net.point(sign * i, sign > 0 ? t : 1 - t, true);
    return {
      t,
      score:
        Math.hypot(p.x - q.x, p.z - q.z) + 2.85 * Math.sin(p.yaw - q.yaw) ** 2,
    };
  }
  if (!((i >= 224653 && i <= 224657) || i === 224669 || i === 224670)) return;
  const sign = i >= 224669 && Math.cos(p.yaw - net.segment(i).yaw) < 0 ? -1 : 1;
  const l = reinaLane(i * sign)!;
  const e = l.edges[l.index];
  let u = sign > 0 ? t : 1 - t;
  for (let k = 0; k < 3; k++) {
    const q = e.position(u);
    u = Math.min(
      1,
      Math.max(
        0,
        u +
          ((p.x - q.x) * Math.cos(q.yaw) + (p.z - q.z) * Math.sin(q.yaw)) /
            e.length,
      ),
    );
  }
  const q = e.position(u);
  return {
    t: sign > 0 ? u : 1 - u,
    score:
      Math.hypot(p.x - q.x, p.z - q.z) + 2.85 * Math.sin(p.yaw - q.yaw) ** 2,
  };
}
export function reinaPose(edge: number, t: number) {
  // Match the last bend on the bisector and taper its heading over
  // the first few metres without moving the next graph junction.
  if (Math.abs(edge) === 25543) {
    const side = Math.sign(edge),
      u = edge > 0 ? t : 1 - t;
    const out = Math.atan2(-14.3, 20.8);
    const start = (Math.atan2(-22.1, 30.1) + out) / 2;
    const dx = 20.8 - 1.56 * side * (Math.sin(out) - Math.sin(start));
    const dz = -14.3 + 1.56 * side * (Math.cos(out) - Math.cos(start));
    const l = Math.hypot(dx, dz);
    const f = Math.max(0, 1 - 5 * u);
    const shift = u * f * f,
      d = f * (1 - 15 * u);
    const x = l * Math.cos(start) - dx,
      z = l * Math.sin(start) - dz;
    return {
      x: 46365.48 - 223.18 - 1.56 * side * Math.sin(start) + dx * u + x * shift,
      z: 10128.6 + 30.1 + 1.56 * side * Math.cos(start) + dz * u + z * shift,
      yaw: Math.atan2(dz + z * d, dx + x * d) + (side < 0 ? Math.PI : 0),
    };
  }
  const l = reinaLane(edge);
  return l?.edges[l.index].position(t);
}

type Driver = Pose & {
  edge: number;
  next: number;
  slot?: number;
  v: number;
  wait: number;
  done: boolean;
  lane?: Lane;
};
type Body = Pose & {
  v?: number;
  edge?: number;
  next?: number;
  bus?: number;
  done?: boolean;
};
export const reinaStop = (i: number) => i === 224656 || i === 224669;
export const reinaApproach = (i: number) =>
  i === 224658 || i === 224659 || i === -224660 || i === 224673 || reinaStop(i);
export const giveLine = survey.flights[0].priority![0];
// Near the merge a tangent intersects the opposite queue before the
// car straightens. Test the actual body path on this approach instead.
export function reinaGap(
  a: Driver & { t: number },
  l: Guide,
  b: Body & { slot?: number; index?: number },
) {
  if (b.slot === undefined && b.index === undefined) return;
  if (Math.cos(a.yaw - b.yaw) > -0.24) return;
  const spec = cars[trafficModel(a.slot ?? 0)],
    other = b.slot === undefined ? cars[b.index!] : cars[trafficModel(b.slot)];
  const p = b.slot === undefined ? bodyCenter(b, other) : b;
  let start = a.t * l.edges[l.index].length;
  for (let j = 0; j < l.index; j++) start += l.edges[j].length;
  const limit = Math.min(start + 14, l.length);
  for (let s = start; s <= limit; s += 0.18) {
    if (hullDistance(l.position(s), spec, p, other) < 0.43)
      return s - start + 3.1;
  }
  return Infinity;
}
export function reinaReserve(a: Driver, others: Body[], d: number, dt: number) {
  const i = a.edge;
  const left = i === -224660 && a.next === -224670;
  const stop = reinaStop(i),
    slip = i === 224656;
  const yieldWest = i === 224658 || i === 224659;
  if (!stop && !left && !yieldWest) return Infinity;
  if (a.done) return Infinity;
  const front = cars[trafficModel(a.slot ?? 0)].length / 2;
  const margin = (yieldWest ? giveLine - (a.x - 46365.48) : d) - front;
  if (stop) {
    if (margin < 1.38 && a.v < 0.07) a.wait += dt;
    if (a.wait < 1.5) return margin - 0.88 + 3.1;
  }
  // The turn off the western arm meets only southwest-bound traffic.
  // At the eastern end take turns before diverging or merging. The
  // main-road give-way is further east than the corresponding OSM node.
  const conflict = others.some((b) => {
    if (a === b) return false;
    const x = b.x - 46365.48,
      z = b.z - 10128.6,
      v = Math.max(0, b.v ?? 0);
    const pad = b.bus === undefined ? 0 : 6;
    if (slip) {
      return (
        x > -211 - pad &&
        x < -195 + 4 * v + pad &&
        Math.cos(b.yaw) < -0.36 &&
        Math.abs(z - 14.51 + 0.68 * (x + 203.26)) < 2.77 + pad
      );
    }
    if (x < -224 || x > -106 || z < -14.5 || z > 32) return false;
    const eastbound = Math.cos(b.yaw) > 0.42;
    const entering =
      z > -11.86 && z < -3.12 && x > -173 - pad && x < -157 + pad;
    const southApproach =
      eastbound && z > -6.31 && x > -182 - 3.7 * v - pad && x < -165 + pad;
    const westApproach =
      eastbound &&
      z < -6.31 &&
      z > -9.61 &&
      x > -183 - 3 * v - pad &&
      x < -157 + pad;
    if (left) return southApproach || westApproach || (entering && z > -9.54);
    const turning =
      (b.edge === -224660 && b.next === -224670 && b.done) ||
      b.edge === -224670;
    if (yieldWest)
      return southApproach || turning || (entering && x > -174 && z > -9.51);
    return turning || (entering && z > -9.78) || (westApproach && x > -178);
  });
  if (conflict) return margin - 0.88 + 3.1;
  if (margin < 1.38 && i !== 224658) a.done = true;
  return Infinity;
}
