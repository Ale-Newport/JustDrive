import type { Network, Pose } from "./network.ts";
import { beside, plazaPoint } from "./barranco.ts";
import { barryGap, barryAxis, barryWalks } from "./barry.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { frame } from "./light-frame.ts";
import { cars } from "./vehicle.ts";
import { busBody } from "./bus-body.ts";
import { trafficModel } from "./contact.ts";

// E and S are the two legs of the bend, W is the side street.
// Match the pose at both ends, including the tangent of the preceding lane.
const turns = {
  ES: [89704, 89705, 89706, 228908],
  EW: [89704, 89705, 89706, 57013],
  SE: [-228908, -89706, -89705, -89704],
  SW: [-228908, 57013],
  WE: [-57013, -89706, -89705, -89704],
  WS: [-57013, 228908],
};
export type BarryTurn = keyof typeof turns;
export const barryTurns = Object.keys(turns) as BarryTurn[];
const terminals = {
  E: [89703, -89703],
  S: [-228909, 228909],
  W: [-57014, 57014],
};
const handles: Record<BarryTurn, [number, number]> = {
  ES: [8.1, 7.6],
  EW: [11.05, 5.63],
  SE: [7.2, 8.35],
  SW: [7.43, 6.45],
  WE: [7.12, 8.45],
  WS: [4.8, 4.14],
};
type Route = Lane & {
  barry: BarryTurn;
  position: (s: number) => Pose;
  length: number;
  exit: number;
  start: number[];
};
const cache = new WeakMap<Network, Map<BarryTurn, Route>>();
export function barryRoute(net: Network, turn: BarryTurn): Route {
  let routes = cache.get(net);
  if (!routes) cache.set(net, (routes = new Map()));
  const prev = routes.get(turn);
  if (prev) return { ...prev };
  const ids = turns[turn];
  const entry = terminals[turn[0] as keyof typeof terminals][0];
  const exit = terminals[turn[1] as keyof typeof terminals][1];
  const first = net.point(entry, 1, true),
    last = net.point(exit, 0, true);
  const control = (p: Pose, d: number) =>
    beside(p.x - 46365.48, p.z - 10128.6, p.yaw, d, 0);
  const [a, b] = handles[turn];
  const straight = turn[0] === "W" ? 3.11 : 0;
  const parts = [
    [
      control(first, straight),
      control(first, straight + a),
      control(last, -b),
      control(last, 0),
    ],
  ];
  if (straight)
    parts.unshift([0, 1, 2, 3].map((i) => control(first, (i * straight) / 3)));
  const trace = path(parts, plazaPoint),
    length = trace.lengthMetres;
  const position = (s: number) => {
    const l = trace(s - 0.085),
      r = trace(s + 0.085);
    return {
      ...trace(s),
      yaw:
        s <= 1e-6
          ? first.yaw
          : s >= length - 1e-6
            ? last.yaw
            : Math.atan2(r.z - l.z, r.x - l.x),
    };
  };
  const total = ids.reduce((sum, id) => sum + net.len(id), 0);
  let u = 0;
  const start: number[] = [];
  const edges = ids.map((edge, j) => {
    const base = u,
      span = (net.len(edge) / total) * length;
    start.push(u);
    u += span;
    return {
      edge,
      next: ids[j + 1] ?? exit,
      length: span,
      position: (t: number) => position(base + t * span),
    };
  });
  const result = {
    barry: turn,
    index: 0,
    position,
    edges,
    start,
    exit,
    length,
  };
  routes.set(turn, result);
  return { ...result };
}
export function barryLane(
  net: Network,
  edge: number,
  next: number,
  random: () => number,
) {
  if (edge === 89704 && next === 89705)
    return barryRoute(net, random() < 0.5 ? "EW" : "ES");
  if (edge === -228908) return barryRoute(net, next === 57013 ? "SW" : "SE");
  if (edge === -57013) return barryRoute(net, next === 228908 ? "WS" : "WE");
}
export const onBarry = (lane?: Lane): lane is Route =>
  !!lane && "barry" in lane;
export const barryEntry = (edge: number) =>
  edge === 89704 || edge === -228908 || edge === -57013;
export const inBarry = (edge: number) =>
  Math.abs(edge) === 228908 ||
  (Math.abs(edge) >= 89704 && Math.abs(edge) <= 89706) ||
  Math.abs(edge) === 57013 ||
  edge === -57014;

type Driver = Pose & {
  slot?: number;
  v: number;
  wait: number;
  eastRestart?: number;
  done: boolean;
  edge: number;
  t: number;
};
type Body = Pose & { v?: number; bus?: number; edge?: number; lane?: Lane };
const centre = plazaPoint(-263.84, -43.34);
// Prefer vehicles already traversing the bend. Do not hold the queue
// for parked vehicles or for drivers receding up the side road.
function conflict(
  a: Driver,
  others: Body[],
  left: boolean,
  crossesEast = false,
) {
  return others.some((p) => {
    if (p === a) return false;
    const { u, q } = frame(centre, p);
    const reach = p.bus !== undefined ? busBody.length / 2 + 3.8 : 5.7;
    // The rear inside corner of a long vehicle on the south bend
    // sweeps into the outbound lane before the cab reaches the STOP.
    // Wait at the bar even for the right turn, until the tail clears.
    // Include a coach stationary in the running lane on the curve,
    // where it can pull away before the car reaches the narrowest part.
    if (
      !left &&
      p.bus !== undefined &&
      p.edge !== undefined &&
      p.edge >= -228912 &&
      p.edge <= -228909 &&
      Math.sin(p.yaw) < -0.5
    ) {
      const curve = frame(p, centre);
      if (curve.q > 2 && curve.q < 27 && Math.abs(curve.u) < 6.5) return true;
    }
    // A coach can reach the narrow arc while a vehicle is pulling out
    // of the STOP. Its bearing on the approach still points west. A
    // stationary coach queued behind a car can restart at the same time.
    if (
      !left &&
      p.bus !== undefined &&
      p.edge !== undefined &&
      p.edge >= -228915 &&
      p.edge <= -228913 &&
      Math.cos(p.yaw) < -0.65
    ) {
      if ((p.v ?? 0) > 0.15) return true;
      if (
        others.some((lead) => {
          if (lead === p || lead === a || Math.cos(lead.yaw - p.yaw) < 0.6)
            return false;
          const { u, q } = frame(lead, p);
          return u > busBody.length / 2 && u < 15 && Math.abs(q) < 2.6;
        })
      )
        return true;
    }
    const west = frame(p, barryAxis);
    if (west.u < 4.6 && Math.abs(west.q) < 3.15) return false;
    // The driver turning left must wait until the rear of a westbound
    // vehicle has left the shared exit, even once its heading has changed.
    if (
      left &&
      onBarry(p.lane) &&
      p.lane.barry[0] === "E" &&
      Math.hypot(u, q) < 11
    )
      return true;
    const fromEast = Math.cos(p.yaw - barryWalks[0].axis.yaw) >= 0.48;
    if (left && !fromEast) return false;
    // A left turn from rest crosses the through lane well before its
    // centre reaches the junction. Allow the rear overhang to clear that
    // lane, including the slow turn out of the STOP on a wet grade.
    const speed = p.v ?? 0;
    if (
      crossesEast &&
      fromEast &&
      u > 0 &&
      Math.abs(q) < 5.35 &&
      a.eastRestart
    ) {
      // A stopped car just short of the east zebra can restart as
      // soon as the walker reaches the pavement. Watch that lane
      // through the first instant of the restart.
      const here = frame(p, barryWalks[0].axis);
      if (here.u > -12 && here.q > 0 && here.q < 4.65) return true;
    }
    if (crossesEast && u > 0 && speed > 0.22) {
      // Bound the distance reachable in six seconds, including a
      // restart after yielding at the portals. Assume 1.6 m/s² until
      // 6 m/s, retaining the actual speed if already higher.
      const rise = Math.max(0, 6 - speed);
      const travel = 6 * (speed + rise) - (rise * rise) / 3.2;
      if (fromEast && Math.abs(q) < 5.35) return u < reach + 5.2 + travel;
      // The approach from the plaza bends through almost 70 degrees.
      // Its initial tangent points past the junction, even when the
      // approaching driver will merge into the same outgoing lane.
      const south = frame(p, centre);
      if (
        south.q > 4 &&
        south.q < 28 &&
        Math.abs(south.u) < 7.1 &&
        Math.sin(p.yaw) < -0.5
      )
        return south.q < reach + travel;
    }
    return (
      Math.hypot(u, q) < reach ||
      (u > 0 && u < reach + Math.max(0, p.v ?? 0) * 4.3 && Math.abs(q) < 5.35)
    );
  });
}
export function barryReserve(
  a: Driver,
  lane: Lane | undefined,
  others: Body[],
  dt: number,
  crossings?: Set<number>,
) {
  const approach = a.edge === -57015 || a.edge === -57014 || a.edge === -57013;
  if (!approach && !onBarry(lane)) return;
  const spec = cars[trafficModel(a.slot ?? 0)];
  if (approach) {
    a.eastRestart = crossings?.has(barryWalks[0].node)
      ? 0.75
      : Math.max(0, (a.eastRestart ?? 0) - dt);
    const gap = barryGap(a, spec.length, spec.width);
    if (a.edge === -57013 && gap < 1.17 && a.v < 0.06) {
      a.wait += dt;
      if (a.wait >= 1.5) a.done = true;
    }
    if (
      !a.done ||
      (gap > 0 &&
        conflict(a, others, false, onBarry(lane) && lane.barry === "WE"))
    )
      return 3.1 + gap - 0.62;
  } else if (onBarry(lane) && lane.barry === "SW" && lane.index === 0) {
    const remaining = 1.73 - lane.edges[0].length * a.t;
    if (remaining > 0 && conflict(a, others, true))
      return 3.1 + remaining - 0.8;
  }
  return Infinity;
}
