import { path, type Lane } from "./ring-lanes.ts";
import { type Network, type Pose, distance } from "./network.ts";
import {
  branchAxis,
  pirez,
  pirezWay,
  pirezRow,
  mouth,
  branchHalf,
} from "./pirez.ts";
import { albahaca } from "./saramago.ts";
import { at, frame } from "./light-frame.ts";
type Pair = [number, number];
type Approach = "S" | "N" | "E";
type Turn = Lane & { pirezTurn: string; hold: number };
function arm(net: Network, edge: number): Approach | undefined {
  const way = net.way(edge)[0];
  if (
    (way !== 44886592 && way !== pirezWay) ||
    distance(net.node(net.to(edge)), pirez) > 0.45
  )
    return;
  return way === pirezWay ? "E" : edge > 0 ? "S" : "N";
}

const bends: Record<string, [Pair, Pair, Pair, Pair]> = {
  SE: [
    [149.35, 1.96],
    [152.9, 1.96],
    [155.63, 4.92],
    [155.63, 8.52],
  ],
  EN: [
    [159.03, 10.05],
    [159.03, 5.45],
    [162.67, 1.82],
    [167.27, 1.82],
  ],
  ES: [
    [159.03, 8.38],
    [159.03, 2.88],
    [154.48, -1.62],
    [148.94, -1.62],
  ],
  NE: [
    [165.67, -1.62],
    [160.15, -1.62],
    [155.63, 2.91],
    [155.63, 8.49],
  ],
};
export function pirezLane(
  net: Network,
  i: number,
  next: number,
): Turn | undefined {
  const from = arm(net, i);
  if (!from) return;
  const to = arm(net, -next);
  if (!to || from === to) return;
  const key = from + to;
  function lane(edge: number, t: number): Pair {
    const { u, q } = frame(net.point(edge, t, true), albahaca);
    return [u, q];
  }
  const first = lane(i, 0),
    last = lane(next, 1);
  const bend = bends[key];
  // Preserve the graph lane at each end. Join the four turns with tangent
  // cubic arcs, so front and rear overhangs clear the corner together.
  const bridge = (a: Pair, b: Pair, east: boolean): Pair[] => {
    const k = east ? 1 : 0,
      c: Pair = [...a],
      d: Pair = [...b];
    c[k] += (b[k] - a[k]) / 3;
    d[k] -= (b[k] - a[k]) / 3;
    return [a, c, d, b];
  };
  const parts = bend
    ? [
        bridge(first, bend[0], from === "E"),
        bend,
        bridge(bend[3], last, to === "E"),
      ]
    : [bridge(first, last, false)];
  const curve = path(parts, (u, q) => at(u, q, albahaca));
  const total = curve.lengthMetres;
  const hold =
    from === "E"
      ? first[1] - 9.95
      : from === "S"
        ? 148.9 - first[0]
        : first[0] - 166.9;
  const split = Math.max(
    hold + 2.35,
    (total * net.len(i)) / (net.len(i) + net.len(next)),
  );
  const sample = (s: number) => {
    const p = curve(s);
    const a = curve(s - 0.26),
      b = curve(s + 0.26);
    return { ...p, yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  return {
    pirezTurn: key,
    hold,
    index: 0,
    edges: [
      { edge: i, next, length: split, position: (t) => sample(t * split) },
      {
        edge: next,
        next: 0,
        length: total - split,
        position: (t) => sample(split + t * (total - split)),
      },
    ],
  };
}

type Car = Pose & { lane?: Lane; t: number; v: number };
type Arrival = Car & { lane: Turn };
export function isPirez(lane?: Lane): lane is Turn {
  return !!lane && "pirezTurn" in lane;
}
const onRoad = (a: Car): a is Arrival => isPirez(a.lane);
const station = (a: Arrival) => a.lane.edges[0].length * a.t;
const separate = new Set(["NS-SN", "NS-SE", "EN-SE"]);
export function pirezSeparate(a: string, b: string) {
  return separate.has(a < b ? a + "-" + b : b + "-" + a);
}
type Body = Pose & { v?: number };
function conflict(a: Arrival, b: Body, bus: boolean) {
  if (distance(b, pirez) > 75) return false;
  const k = a.lane.pirezTurn;
  if (bus && (k === "NS" || k === "SN" || k === "SE")) return false;
  const local = frame(b, albahaca);
  const d = branchAxis - local.u;
  const speed = b.v ?? 0;
  if (
    bus &&
    Math.abs(local.q) < 5 &&
    Math.abs(d) < 12 + 5 * Math.abs(speed) &&
    (Math.abs(d) < 12 || d * Math.cos(b.yaw - albahaca.yaw) > 0)
  )
    return true;
  const [first, last] = a.lane.edges;
  for (let t = 0; t <= 5; t += 0.25) {
    const s = station(a) + t * Math.max(3.2, a.v) + 1.2;
    const p =
      s <= first.length
        ? first.position(s / first.length)
        : last.position((s - first.length) / last.length);
    const x = b.x + Math.cos(b.yaw) * t * speed - p.x,
      z = b.z + Math.sin(b.yaw) * t * speed - p.z;
    if (x * x + z * z < (bus ? 7 : 3.05) ** 2) return true;
  }
  return false;
}
// There is only room for one waiting car between the turn and the
// zebra. A second one would obstruct the transverse flow while the
// pedestrian is waiting for the queue on the opposite lane to clear.
function fillsExit(b: Body) {
  const { u, q } = frame(b, pirez);
  return (
    u > mouth &&
    u < pirezRow.lo &&
    q > 0 &&
    q < branchHalf &&
    Math.cos(b.yaw - pirez.yaw) > 0.66
  );
}
function priority(key: string) {
  return key[0] === "E" ? 2 : key === "NE" ? 1 : 0;
}
export class PirezPriority {
  private granted = new Set<Arrival>();
  update(cars: Car[], player: Pose, buses: Body[]) {
    for (const a of this.granted)
      if (
        !onRoad(a) ||
        !cars.includes(a) ||
        (a.lane.index && distance(a, pirez) > 12.5)
      )
        this.granted.delete(a);
    if (!cars.some(onRoad)) return;
    const exitFull = fillsExit(player) || cars.some(fillsExit);
    const candidates: { car: Arrival; rank: number }[] = [];
    for (const a of cars) {
      if (!onRoad(a) || a.lane.index || this.granted.has(a)) continue;
      const d = a.lane.hold - station(a);
      if (d > 5.5) continue;
      const key = a.lane.pirezTurn;
      if (
        cars.some(
          (b) =>
            onRoad(b) &&
            !b.lane.index &&
            b.lane.pirezTurn[0] === key[0] &&
            station(b) > station(a),
        )
      )
        continue;
      if (key[1] === "E" && exitFull) continue;
      // Look upstream of the reservation line, so a minor approach cannot
      // win the junction by arriving one tick before a through car.
      if (
        priority(key) > 0 &&
        cars.some(
          (b) =>
            onRoad(b) &&
            !b.lane.index &&
            priority(b.lane.pirezTurn) < priority(key) &&
            !pirezSeparate(key, b.lane.pirezTurn) &&
            b.v > 0.6 &&
            b.lane.hold - station(b) < 3.6 * b.v &&
            (b.lane.pirezTurn[1] !== "E" || !exitFull),
        )
      )
        continue;
      candidates.push({ car: a, rank: priority(key) * 10 + d });
    }
    candidates.sort(
      (a, b) =>
        a.rank - b.rank || a.car.lane.edges[0].edge - b.car.lane.edges[0].edge,
    );
    for (const { car } of candidates) {
      if (
        [...this.granted].some(
          (a) => !pirezSeparate(car.lane.pirezTurn, a.lane.pirezTurn),
        )
      )
        continue;
      if (
        conflict(car, player, false) ||
        buses.some((b) => conflict(car, b, true))
      )
        continue;
      this.granted.add(car);
    }
  }
  gap(a: Car) {
    if (!onRoad(a)) return;
    return a.lane.index || this.granted.has(a)
      ? Infinity
      : a.lane.hold - station(a) + 3.1;
  }
}
