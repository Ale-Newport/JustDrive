import { path, type Lane } from "./ring-lanes.ts";
import { at, frame } from "./light-frame.ts";
import { angle, type Pose, type Network } from "./network.ts";
import type { Pair } from "./pilar.ts";

// Tangent fillets in the two throats. Keep the OSM succession of
// links and the stations of the zebra crossings at their outer ends.
export const estateTurns = [
  [25534, 224674, 224675, 7.05],
  [-25535, 224674, 224675, 10.2],
  [-224674, 25535, 25536, 10.7],
  [-224674, -25534, -25533, 5.08],
  [188759, 25534, 25535, 5.45],
  [188759, -25533, -25532, 8.48],
] as const;
type Guide = Lane & {
  estate: number;
  direction: number;
  entry: number;
  exit: number;
  length: number;
  position: (s: number) => Pose;
  radius: number;
};
const routes = new WeakMap<Network, Map<number, Guide>>();
function build(net: Network, k: number): Guide {
  const [i, j, next, radius] = estateTurns[k];
  const a = net.point(i, 0, true),
    b = j === 224674 ? net.point(224675, 0, true) : net.point(j, 1, true);
  // Leave room for the front overhang opposite the parked car.
  const clearance =
    i === 188759 && j === 25534
      ? 0.86
      : i === -224674 && j === 25535
        ? 0.28
        : 0;
  const exit = { ...at(0, -clearance, b), yaw: b.yaw };
  const { u, q } = frame(exit, a);
  const turn = angle(b.yaw - a.yaw);
  const run = q / Math.sin(turn),
    lead = u - run * Math.cos(turn);
  const tangent = radius * Math.tan(Math.abs(turn) / 2);
  const start = Math.max(0, lead - tangent),
    finish = Math.max(0, run - tangent);
  const control = (4 / 3) * radius * Math.tan(Math.abs(turn) / 4);
  const p = (a: Pose, d: number): Pair => {
    const { x, z } = at(d, 0, a);
    return [x, z];
  };
  const parts: Pair[][] = [];
  if (start > 0.001) parts.push([0, 1, 2, 3].map((n) => p(a, (n * start) / 3)));
  parts.push([
    p(a, start),
    p(a, start + control),
    p(exit, -finish - control),
    p(exit, -finish),
  ]);
  if (finish > 0.001) {
    const blend = clearance ? Math.min(finish, 12) : 0;
    if (blend)
      parts.push([
        p(exit, -finish),
        p(exit, -finish + blend / 3),
        p(b, -finish + (blend * 2) / 3),
        p(b, -finish + blend),
      ]);
    parts.push([3, 2, 1, 0].map((n) => p(b, (-n * (finish - blend)) / 3)));
  }
  const trace = path(parts, (x, z) => ({ x, z })),
    length = trace.lengthMetres;
  const position = (s: number) => {
    const l = trace(s - 0.09),
      r = trace(s + 0.09);
    return {
      ...trace(s),
      yaw:
        s <= 1e-5
          ? a.yaw
          : s >= length - 1e-5
            ? b.yaw
            : Math.atan2(r.z - l.z, r.x - l.x),
    };
  };
  const middle = (start + length - finish) / 2;
  return {
    estate: k,
    direction: Math.sign(turn),
    entry: start,
    exit: length - finish,
    length,
    position,
    radius,
    index: 0,
    edges: [
      {
        edge: i,
        next: j,
        length: middle,
        position: (t) => position(t * middle),
      },
      {
        edge: j,
        next,
        length: length - middle,
        position: (t) => position(middle + (length - middle) * t),
      },
    ],
  };
}
export function estateGuide(net: Network, k: number) {
  let map = routes.get(net);
  if (!map) routes.set(net, (map = new Map()));
  let route = map.get(k);
  if (!route) {
    route = build(net, k);
    map.set(k, route);
  }
  return { ...route };
}
export function estateLane(net: Network, edge: number, next: number) {
  if (edge !== 25534 && edge !== -25535 && edge !== -224674 && edge !== 188759)
    return;
  const k = estateTurns.findIndex(([i, j]) => i === edge && j === next);
  if (k >= 0) return estateGuide(net, k);
}
export const onEstate = (lane?: Lane): lane is Guide =>
  !!lane && "estate" in lane;

// Use one longitudinal axis for the two junctions. A turn cuts
// across the through lane well before the shared OSM vertex.
type Driver = Pose & {
  edge: number;
  done: boolean;
  t: number;
  lane?: Lane;
  v: number;
};
type Body = Pose & Partial<Driver> & { bus?: number };
const north = -8.5,
  south = -43.2;
export const nearEstateTurn = (i: number) =>
  i === -224676 ||
  i === 188757 ||
  i === -224675 ||
  i === 188758 ||
  i === 188759 ||
  i === -224674 ||
  (Math.abs(i) >= 25533 && Math.abs(i) <= 25536);
function crossing(b: Body) {
  if (b.edge === -224675) return north;
  if (b.edge === 188758) return south;
  if (!onEstate(b.lane)) return;
  const g = b.lane,
    k = g.estate;
  const travel =
    (g.index ? g.edges[0].length : 0) + g.edges[g.index].length * (b.t ?? 0);
  if (k === 1 || travel > g.exit + 1) return;
  if (k === 0 && (travel < g.entry - 1 || travel > g.exit - 2)) return;
  return k < 4 ? north : south;
}

export function estateReserve(
  net: Network,
  a: Driver,
  others: Body[],
  d: number,
) {
  const i = a.edge;
  const lane = onEstate(a.lane) ? a.lane : undefined;
  const left = lane?.estate === 0;
  const stop = i === -224676 || i === 188757;
  const road = Math.abs(i) >= 25533 && Math.abs(i) <= 25536;
  const sign = Math.sign(i);
  const axis = net.point(25534, 1);
  const self = frame(a, axis);
  let hold = Infinity;
  for (const b of others) {
    if (b === a || Math.abs(b.x - a.x) > 84 || Math.abs(b.z - a.z) > 84)
      continue;
    const point = frame(b, axis);
    const v = Math.max(0, b.v ?? 0);
    const heading = Math.cos(b.yaw - axis.yaw);
    const pad = b.bus === undefined ? 0 : 6;
    // Wait clear of the zebra until there is room to turn. A car
    // already across the stop must be allowed to leave the crossing.
    if (
      (stop && a.done && d > 3.4) ||
      (left && lane.index === 0 && self.u < north - 5.8)
    ) {
      const site = i === 188757 ? south : north;
      const longitudinal = (site - point.u) * Math.sign(heading);
      const relevant = !left || heading < 0;
      // A parked player well upstream is not a continuous stream of
      // traffic. Keep their physical envelope at the merge itself.
      const approach = v < 0.4 ? 10 : Math.max(31, 5.5 * v);
      if (
        relevant &&
        Math.abs(heading) > 0.52 &&
        Math.abs(point.q) < 7 + pad &&
        longitudinal > -10 - pad &&
        longitudinal < approach + pad
      ) {
        hold = Math.min(hold, stop ? d - 0.83 : north - self.u - 6.7 + 3.1);
      }
    }
    if (!road) continue;
    const site = crossing(b);
    if (site === undefined) continue;
    const k = onEstate(b.lane) ? b.lane.estate : undefined;
    if (sign > 0 && (k === 0 || k === 3 || k === 5)) continue;
    const reach = sign * (site - self.u);
    if (reach > 3 && reach < 65) hold = Math.min(hold, reach - 10.5 + 3.1);
  }
  return hold;
}
