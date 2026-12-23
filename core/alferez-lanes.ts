import { alferez, northAxis, westAxis, eastAxis } from "./alferez.ts";
import { at, frame } from "./light-frame.ts";
import { angle, distance, type Network, type Point } from "./network.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { offset } from "./parking.ts";

type Pair = [number, number];
const pair = (p: Point): Pair => [p.x, p.z];
const south = { ...northAxis, yaw: 1.709969 };
const north = { ...northAxis, yaw: 1.721555 - Math.PI };
const roads = [north, eastAxis, south, westAxis];
export function alferezArm(net: Network, i: number) {
  if (
    !alferez.ways.includes(net.way(i)[0]) ||
    distance(net.node(net.to(i)), alferez) > 0.25
  )
    return -1;
  const yaw = net.segment(i).yaw;
  return roads.findIndex((s) => Math.abs(angle(s.yaw - yaw - Math.PI)) < 0.035);
}
// Round the steering path before splitting the distance across the two
// edges. Keep the two opposing paths to La Feria on either side of the
// painted triangle on the southern branch.
export function alferezLane(
  net: Network,
  entry: number,
  exit: number,
): Lane | undefined {
  const a = alferezArm(net, entry),
    b = alferezArm(net, -exit);
  if (a < 0 || b < 0 || a === b) return;
  const westSlip = a === 3 && b === 2;
  const extend = a === 1 && b === 0;
  const extra = extend
    ? net.choices(exit).find((i) => net.way(i)[0] === net.way(exit)[0])
    : undefined;
  const last = extra ?? exit;
  const out = net.len(exit) + (extra ? net.len(extra) : 0);
  const right = (a - b + 4) % 4 === 1;
  const approach = Math.min(
    net.len(entry),
    westSlip ? 23 : extend ? 16 : right ? 12 : 11,
  );
  const departure = Math.min(
    out,
    westSlip ? 23 : extend ? 16 : right ? 13 : 11,
  );
  const p = net.point(entry, 0, true),
    q = net.point(last, 1, true);
  const begin = net.point(entry, 1 - approach / net.len(entry), true);
  const end = net.point(last, 1 - (out - departure) / net.len(last), true);
  const parts: Pair[][] = [];
  const straight = (u: typeof p, v: typeof p) => {
    const l = distance(u, v) / 3;
    if (l > 0.001)
      parts.push([
        pair(u),
        pair(offset(u, l, 0)),
        pair(offset(v, -l, 0)),
        pair(v),
      ]);
  };
  straight(p, begin);
  if (westSlip || extend || (a === 0 && b === 1)) {
    const turn = angle(end.yaw - begin.yaw);
    const local = frame(end, begin);
    const v = local.q / Math.sin(turn),
      u = local.u - v * Math.cos(turn);
    const r = Math.min(u, v) / Math.tan(turn / 2);
    const centre = offset(begin, u - Math.min(u, v), r);
    const pos = (t: number) =>
      offset({ ...centre, yaw: begin.yaw + t * turn }, 0, -r);
    const h = (4 / 3) * Math.tan(turn / 8) * r;
    straight(begin, pos(0));
    for (const t of [0, 0.5]) {
      const x = pos(t),
        y = pos(t + 0.5);
      parts.push([
        pair(x),
        pair(offset(x, h, 0)),
        pair(offset(y, -h, 0)),
        pair(y),
      ]);
    }
    straight(pos(1), end);
  } else {
    const h = right ? 0.62 : 0.52;
    parts.push([
      pair(begin),
      pair(offset(begin, approach * h, 0)),
      pair(offset(end, -departure * h, 0)),
      pair(end),
    ]);
  }
  straight(end, q);
  const f = path(parts, (x, z) => ({ x, z })),
    split =
      net.len(entry) -
      approach +
      ((f.lengthMetres - net.len(entry) + approach - out + departure) *
        approach) /
        (approach + departure);
  const length = f.lengthMetres - split;
  const tail = extra ? Math.min(length * 0.6, net.len(extra)) : 0;
  const edges = [
    {
      edge: entry,
      length: split,
      next: exit,
      position: (t: number) => f(split * t),
    },
    {
      edge: exit,
      length: length - tail,
      next: extra ?? 0,
      position: (t: number) => f(split + (length - tail) * t),
    },
  ];
  if (extra)
    edges.push({
      edge: extra,
      length: tail,
      next: 0,
      position: (t) => f(f.lengthMetres - tail * (1 - t)),
    });
  return { index: 0, edges };
}

type Arrival = Point & {
  edge: number;
  t: number;
  next: number;
  v: number;
  lane?: Lane;
};
type Reservation = { arrival: Arrival; started: number; to: number };
// Yield before the painted nose on the west-to-south slip. Account for
// the through vehicle outside the driver's instantaneous heading.
const slip = (l: Lane) =>
  Math.abs(angle(l.edges[0].position(0).yaw - westAxis.yaw - Math.PI)) < 0.01 &&
  Math.abs(angle(l.edges[1].position(1).yaw - south.yaw)) < 0.01;

// While curving into the southbound lane the tangent cuts across the
// opposite queue, although the two traced lanes are already separated.
export function oppositeSlip(a: Arrival, incoming: number) {
  return (
    a.lane?.index === 1 &&
    a.edge === -incoming &&
    a.lane.edges.length === 2 &&
    distance(a, alferez) < 27 &&
    slip(a.lane)
  );
}

export function mergeGap(a: Arrival, others: Arrival[]) {
  const lane = a.lane;
  if (!lane || lane.edges.length !== 2 || distance(a, alferez) > 33)
    return Infinity;
  const remaining = (p: Arrival) => {
    const l = p.lane!;
    return (
      l.edges[l.index].length * (1 - p.t) +
      (l.index === 0 ? l.edges[1].length : 0)
    );
  };
  const d = remaining(a);
  if (
    d > 32 ||
    Math.abs(angle(lane.edges[1].position(1).yaw - south.yaw)) > 0.01
  )
    return Infinity;
  const turning = slip(lane);
  const commitment = 12.5;
  let gap = Infinity;
  for (const b of others) {
    if (
      a === b ||
      !b.lane ||
      b.lane.edges.length !== 2 ||
      b.lane.edges[1].edge !== lane.edges[1].edge
    )
      continue;
    const ahead = remaining(b);
    const delta = d - ahead;
    // The inside bend can hide the lead car from the straight-ahead
    // projection. Follow it by arc length. Once past the yield line the
    // turning car can also occupy the through lane, even when stopped.
    if (turning && !slip(b.lane) && d > commitment) {
      if (delta > -4 && delta < 10) gap = Math.min(gap, d - 11.4);
    } else if (
      delta > 0 &&
      (turning || (ahead <= commitment && slip(b.lane)))
    ) {
      gap = Math.min(gap, delta - 3.55);
    }
  }
  return gap;
}
// One conflict area for the central turns. The deflected slip lane runs
// outside the area. Queue northbound and southbound before the priority
// traffic, leaving the skew crossing free while the front vehicle waits.
export class FeriaPriority {
  private owner?: Reservation;
  private held = new WeakMap<Arrival, number>();
  constructor(private net: Network) {}
  gap(
    a: Arrival,
    time: number,
    dt: number,
    others: Arrival[],
    player: Point,
    buses: (Point & { v: number; yaw: number })[],
    walk: (node: number) => boolean,
  ) {
    if (
      !alferez.ways.includes(this.net.way(a.edge)[0]) ||
      distance(a, alferez) > 43
    )
      return;
    const entry = alferezArm(this.net, a.edge);
    const approach =
      this.net.controls.get(this.net.to(a.edge))?.[1] ===
        alferez.stripes[0].node &&
      Math.cos(this.net.segment(a.edge).yaw - northAxis.yaw) > 0;
    if (entry < 0 && !approach) return;
    const arm = approach ? 0 : entry;
    const to = approach || !a.next ? -1 : alferezArm(this.net, -a.next);
    const d = frame(a, roads[arm]).u;
    const prior = this.owner;
    if (
      prior &&
      (!others.includes(prior.arrival) ||
        (prior.to >= 0 &&
          frame(prior.arrival, roads[prior.to]).u > 12 &&
          prior.arrival.lane?.index !== 0) ||
        (prior.to < 0 && distance(prior.arrival, alferez) > 14.9) ||
        distance(prior.arrival, alferez) > 30 ||
        time - prior.started > 20)
    )
      this.owner = undefined;
    if (this.owner?.arrival === a) {
      if (to >= 0) this.owner.to = to;
      return Infinity;
    }
    if (arm === 3 && to === 2) return Infinity;
    const margin = d - [14.65, 14, 13.4, 14][arm];
    if (approach && margin < 1 && a.v < 0.18)
      this.held.set(a, (this.held.get(a) ?? 0) + dt);
    const wait = () => margin + 3.1;
    if (approach && ((this.held.get(a) ?? 0) < 1.1 || walk(0))) return wait();
    if (d > 22 || this.owner || distance(player, alferez) < 9) return wait();
    if (to === 0 && walk(0)) return wait();
    for (const bus of buses) {
      const rel = frame(alferez, bus);
      // The left turn from La Feria reaches the north crossing after
      // about seven seconds. Account for a bus accelerating out of the bay.
      const reach = arm === 3 && to === 0 ? 15 + bus.v * 6.8 : 13 + bus.v * 4.8;
      if (rel.u > -15 && rel.u < reach && Math.abs(rel.q) < 9) return wait();
    }
    for (const b of others) {
      if (a === b || distance(b, alferez) > 29) continue;
      if (distance(b, alferez) < 10) return wait();
      if (
        arm % 2 === 0 &&
        b.v > 1 &&
        alferezArm(this.net, b.edge) % 2 === 1 &&
        distance(b, alferez) < 12 + 3 * b.v
      )
        return wait();
      if (to >= 0) {
        const { u, q } = frame(b, roads[to]);
        if (u > 0 && u < 15 && q > 0.12 && q < 3.6) return wait();
      }
    }
    this.owner = { arrival: a, started: time, to };
    return Infinity;
  }
}
