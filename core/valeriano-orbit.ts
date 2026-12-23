import type { Network, Pose } from "./network.ts";
import { valerianoLink } from "./valeriano-lanes.ts";
import {
  valeriano,
  ringPoint,
  ringWays,
  laneRadius,
  radius,
} from "./valeriano.ts";

// Stations follow the outer lane, so branch points stay fixed during lane
// changes. Only the odometer uses the length of the actual spiral.
export const lap = 2 * Math.PI * laneRadius;
export const innerLane = 23;
export const change = 32;
const first = 8,
  look = 53,
  last = change + 10;
const angle = (p: Pose) => Math.atan2(p.z - valeriano.z, p.x - valeriano.x);

type Destination = { exit: number; station: number; limit: number };
const routes = new WeakMap<Network, Map<number, Destination[]>>();

export function destinations(net: Network, start: number) {
  let menu = routes.get(net);
  if (!menu) routes.set(net, (menu = new Map()));
  const known = menu.get(start);
  if (known) return known;
  const exits: Destination[] = [];
  let station = 0,
    edge = start;
  do {
    const link = valerianoLink(net, edge);
    if (!link) break;
    station += link.length;
    const options = net.choices(edge);
    for (const exit of options) {
      const arm = valerianoLink(net, exit);
      if (arm?.limit && !arm.entry)
        exits.push({ exit, station, limit: arm.limit });
    }
    edge = options.find((j) => ringWays.has(net.way(j)[0])) ?? 0;
  } while (edge && edge !== start && station < lap);
  menu.set(start, exits);
  return exits;
}

export type Orbit = {
  exit: number;
  station: number;
  limit: number;
  base: number;
  phase: "approach" | "outside" | "in" | "inside" | "out";
  begin: number;
  missed: number;
};
export function planOrbit(
  net: Network,
  start: number,
  draw: number,
): Orbit | undefined {
  const exits = destinations(net, start);
  if (exits.length !== 4) return;
  // Simulated demand. Short movements stay on the outer lane.
  const index = draw < 0.27 ? 0 : draw < 0.67 ? 1 : draw < 0.91 ? 2 : 3;
  const dest = exits[index];
  return {
    ...dest,
    base: 0,
    phase:
      index >= 2 && dest.station >= first + change + look + 4
        ? "approach"
        : "outside",
    begin: 0,
    missed: 0,
  };
}

type Actor = Pose & { v?: number; side?: number; orbit?: Orbit; bus?: number };
type Driver = Actor & { v: number };

// Only the driven vehicle has a measured body-frame lateral velocity.
// Project the motion towards the other lane, not the steering command.
// A tangent at the current bearing has zero instantaneous radial speed.
function approaching(a: Actor, target: number) {
  if (a.side === undefined) return false;
  const r = radius(a),
    delta = a.yaw - angle(a) + Math.PI / 2;
  const direction = Math.sin(delta);
  const radial = (a.v ?? 0) * direction + a.side * Math.cos(delta);
  const remaining = Math.abs(r - target) - 3.15;
  if (radial * (target - r) > 0 && remaining <= 1.65 * Math.abs(radial))
    return true;
  // A stopped car can still have its bonnet across the divider. Retain
  // its swept strip until the body straightens or moves clear. Steering
  // input alone never reserves the neighbouring lane.
  return (
    r > innerLane &&
    r < laneRadius &&
    direction * (target - r) > 0 &&
    remaining <= 2.4 * Math.abs(direction) &&
    Math.cos(delta) > 0.7
  );
}

// Reject the whole swept interval, including a fast rear approach, a
// neighbouring change and the rear of a bus just leaving the roundabout.
export function canCross(a: Driver, others: Actor[], out: boolean) {
  const centre = out ? laneRadius : innerLane;
  const bearing = angle(a);
  for (const b of others) {
    if (b === a) continue;
    const r = radius(b);
    if (r < innerLane - 2.6 || r > laneRadius + (out ? 6 : 2.6)) continue;
    if (
      !changing(b) &&
      Math.abs(r - centre) > 3.15 &&
      (!out || r < centre) &&
      !approaching(b, centre)
    )
      continue;
    const delta = bearing - angle(b);
    const gap = centre * Math.atan2(Math.sin(delta), Math.cos(delta));
    const alignment = Math.cos(b.yaw - (angle(b) - Math.PI / 2));
    const other = (b.v ?? 0) * alignment;
    const ours = (a.v * centre) / ((innerLane + laneRadius) * 0.5);
    const room = b.bus === undefined ? 8.2 : 13.6;
    if (
      gap >= 0
        ? gap < room + Math.max(0, ours - other) * 3.2
        : -gap < room + Math.max(0, other - ours) * 4.2
    )
      return false;
  }
  return true;
}
const changing = (a: Actor) =>
  a.orbit?.phase === "in" || a.orbit?.phase === "out";
export function independent(a: Actor, b: Actor) {
  if (changing(a) || changing(b)) return false;
  const r = radius(a),
    s = radius(b);
  return Math.abs(r - s) > 3.1 && !approaching(a, s) && !approaching(b, r);
}

export function steerOrbit(a: Driver, o: Orbit, s: number, others: Actor[]) {
  if (o.phase === "approach" && s >= first) {
    if (canCross(a, others, false)) {
      o.begin = s;
      o.phase = "in";
    } else o.phase = "outside";
  }
  if (changing(a) && s - o.begin >= change)
    o.phase = o.phase === "in" ? "inside" : "outside";
  // After missing an exit, look for a safe opening farther upstream.
  // An entry queue can occupy the same narrow search interval on every
  // lap. Keep the swept-area test and the latest safe start unchanged.
  // A second pass against the same queue can repeat the blockage.
  // Search up to half a lap ahead then, without moving the deadline.
  const search = look + (o.missed ? 16 : 0) + (o.missed > 1 ? 18 : 0);
  if (o.phase === "inside" && o.station - s <= search) {
    if (o.station - s < last) {
      // Stay inside past the missed branch, keeping the same destination.
      o.station += lap;
      o.missed++;
    } else if (canCross(a, others, true)) {
      o.begin = s;
      o.phase = "out";
    }
  }
  if (o.phase === "in" || o.phase === "approach") return -1;
  return Number(
    o.phase === "out" ||
      (o.phase === "outside" && o.begin > 0) ||
      o.station - s <=
        (o.phase === "inside" ? search + 7 : Math.max(14, a.v * 3)),
  );
}

function spiral(o: Orbit, s: number) {
  const u = Math.min(1, Math.max(0, (s - o.begin) / change));
  const f = u ** 3 * (10 + u * (6 * u - 15));
  const sign = o.phase === "out" ? 1 : -1;
  const h =
    o.phase === "in" || o.phase === "out"
      ? sign > 0
        ? 1 - f
        : f
      : Number(o.phase === "inside");
  const width = laneRadius - innerLane;
  const r = laneRadius - width * h;
  const slope =
    h > 0 && h < 1 ? (sign * width * 30 * (u * (1 - u)) ** 2) / change : 0;
  const scale = r / laneRadius;
  return { r, scale, slope };
}
export function orbitPose(o: Orbit, p: Pose, local: number) {
  const { r, scale, slope } = spiral(o, o.base + local);
  const pos = ringPoint(p.yaw + Math.PI / 2, r);
  pos.yaw += Math.atan2(slope, scale);
  return pos;
}
export function orbitAdvance(o: Orbit, s: number, travel: number) {
  const metric = (at: number) => {
    const { scale, slope } = spiral(o, at);
    return Math.hypot(scale, slope);
  };
  return travel / metric(s + (0.5 * travel) / metric(s));
}
