import { aulagaNode, aulagaWay, throughQ } from "./aulaga.ts";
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
type Turn = Lane & { site: Pose; pirezTurn: string; hold: number };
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
type Cubic = [Pair, Pair, Pair, Pair];
const straight = (u: number, s: number): Pair => [u, throughQ(u, s)];
// Hermite endpoints on the surveyed through lanes become cubic handles.
// Subdivide at the knots, then measure distance along the entire movement.
function axis(a: number, b: number): Cubic[] {
  const s = Math.sign(b - a);
  const knots = [168, 173, 186.8, 194.5, 206, 219, 240, 248, 258];
  const us = [
    a,
    ...knots
      .filter((u) => s * (u - a) > 0 && s * (b - u) > 0)
      .sort((a, b) => s * (a - b)),
    b,
  ];
  const handle = (u: number, d: number): Pair => [
    u + d,
    throughQ(u, s) +
      (d * (throughQ(u + 0.04, s) - throughQ(u - 0.04, s))) / 0.08,
  ];
  return us.slice(1).map((u, i) => {
    const v = us[i],
      d = (u - v) / 3;
    return [straight(v, s), handle(v, d), handle(u, -d), straight(u, s)];
  });
}
function turn(
  key: string,
  site: Pose,
  i: number,
  next: number,
  parts: Cubic[],
  hold: number,
  splitAt: number,
): Turn {
  const curve = path(parts, (u, q) => at(u, q, albahaca));
  const total = curve.lengthMetres;
  const split = Math.min(total - 0.7, Math.max(hold + 2.35, total * splitAt));
  const sample = (s: number) => {
    const p = curve(s);
    const a = curve(s - 0.26),
      b = curve(s + 0.26);
    return { ...p, yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  return {
    site,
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
const projected = (p: Pose): Pair => {
  const { u, q } = frame(p, albahaca);
  return [u, q];
};
function westArm(net: Network, i: number) {
  if (!i) return;
  const way = net.way(i)[0];
  if (
    (way !== 44886592 && way !== aulagaWay) ||
    distance(net.node(net.to(i)), aulagaNode) > 0.25
  )
    return;
  return way === aulagaWay ? "W" : i > 0 ? "S" : "N";
}
export function aulagaLane(
  net: Network,
  i: number,
  next: number,
): Turn | undefined {
  const from = westArm(net, i);
  if (!from) return;
  const to = westArm(net, -next);
  if (!to || to === from) return;
  const key = from + to;
  const first = projected(net.point(i, 0, true)),
    last = projected(net.point(next, 1, true));
  let parts: Cubic[];
  if (key === "NS" || key === "SN") parts = axis(first[0], last[0]);
  else if (key === "SW") {
    parts = [
      ...axis(first[0], 173),
      [straight(173, 1), [177.6, 3.35], [180.2, 0.88], [184.2, 0.72]],
      [
        [184.2, 0.72],
        [188.44, 0.55],
        [193.7, -2.62],
        [195.58, -6.79],
      ],
      [[195.58, -6.79], [196.96, -9.85], [197.5, -12.94], last],
    ];
  } else if (key === "NW") {
    parts = [
      ...axis(first[0], 208),
      [straight(208, -1), [202.03, -2.73], [198.86, -4.38], [198.24, -9.7]],
      [[198.24, -9.7], [198.05, -11.4], [197.95, -13.56], last],
    ];
  } else if (key === "WN") {
    parts = [
      [first, [194.5, -12.4], [192.23, -10.93], [192.31, -7.12]],
      [[192.31, -7.12], [192.43, -0.68], [198.2, 4.27], straight(207, 1)],
      ...axis(207, last[0]),
    ];
  } else {
    parts = [
      [first, [194.5, -12.4], [193.5, -10.4], [191.49, -7.72]],
      [[191.49, -7.72], [189.31, -4.81], [186.8, -3.69], straight(181, -1)],
      ...axis(181, last[0]),
    ];
  }
  const hold =
    from === "W"
      ? 7.58
      : from === "S"
        ? key === "SW"
          ? 26.7
          : 23.1
        : first[0] - 203.8;
  return turn(
    key,
    aulagaNode,
    i,
    next,
    parts,
    hold,
    net.len(i) / (net.len(i) + net.len(next)),
  );
}
// The two T junctions share one graph edge. Transfer the car at a common
// station rather than keeping its previous movement to the next node.
type Moving = Pose & { edge: number; lane?: Lane; t: number; next: number };
export function changeJunction(net: Network, c: Moving) {
  const lane = c.lane;
  if (!isPirez(lane) || lane.index !== 1) return;
  const north = lane.site === pirez;
  if (lane.pirezTurn[1] !== (north ? "N" : "S")) return;
  const target = lane.edges[1].position(c.t);
  const u = frame(target, albahaca).u;
  if (north ? u < 173 : u > 173) return;
  // The map chord is oblique to Albahaca. Projecting the displaced lane
  // onto that chord would also shift the car longitudinally at each change.
  const { a, b } = net.segment(c.edge);
  const start = frame(a, albahaca).u;
  c.t = Math.max(0, Math.min(1, (u - start) / (frame(b, albahaca).u - start)));
  c.lane = undefined;
  c.next = 0;
}
export function laneProgress(c: Moving, lane: Turn, net: Network) {
  const first = lane.edges[0];
  if (net.way(c.edge)[0] !== 44886592)
    return Math.min(0.99, (c.t * net.len(c.edge)) / first.length);
  const s = Math.sign(c.edge),
    u = frame(net.point(c.edge, c.t), albahaca).u;
  let lo = 0,
    hi = 1;
  for (let j = 0; j < 16; j++) {
    const k = (lo + hi) / 2;
    if (s * (frame(first.position(k), albahaca).u - u) < 0) lo = k;
    else hi = k;
  }
  return (lo + hi) / 2;
}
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
  const bridge = (a: Pair, b: Pair, east: boolean): Cubic => {
    const k = east ? 1 : 0,
      c: Pair = [...a],
      d: Pair = [...b];
    c[k] += (b[k] - a[k]) / 3;
    d[k] -= (b[k] - a[k]) / 3;
    return [a, c, d, b];
  };
  const parts: Cubic[] = bend
    ? [
        bridge(first, bend[0], from === "E"),
        bend,
        bridge(bend[3], last, to === "E"),
      ]
    : [bridge(first, last, false)];
  if (from === "N") {
    const reach = straight(173, -1);
    const end = bend ? bend[0] : last;
    parts.splice(0, 1, ...axis(first[0], 173), [
      reach,
      [170, reach[1] + 0.26],
      [end[0] + (173 - end[0]) / 3, end[1]],
      end,
    ]);
  }
  if (to === "N") {
    const reach = straight(173, 1);
    const start = bend ? bend[3] : first;
    parts.splice(
      parts.length - 1,
      1,
      [
        start,
        [start[0] + (173 - start[0]) / 3, start[1]],
        [170, reach[1] - 0.35],
        reach,
      ],
      ...axis(173, last[0]),
    );
  }
  const hold =
    from === "E"
      ? first[1] - 9.95
      : from === "S"
        ? 148.9 - first[0]
        : first[0] - 166.9;
  return turn(
    key,
    pirez,
    i,
    next,
    parts,
    hold,
    net.len(i) / (net.len(i) + net.len(next)),
  );
}

type Car = Pose & { lane?: Lane; t: number; v: number };
type Arrival = Car & { lane: Turn };
export function isPirez(lane?: Lane): lane is Turn {
  return !!lane && "pirezTurn" in lane;
}
const onRoad = (a: Car): a is Arrival => isPirez(a.lane);
const station = (a: Arrival) => a.lane.edges[0].length * a.t;
const separate = new Set(["NS-SN", "NS-SE", "EN-SE", "NW-SN"]);
export function pirezSeparate(a: string, b: string) {
  return separate.has(a < b ? a + "-" + b : b + "-" + a);
}
type Body = Pose & { v?: number };
function conflict(a: Arrival, b: Body, bus: boolean) {
  if (distance(b, a.lane.site) > 75) return false;
  const k = a.lane.pirezTurn;
  if (bus && (k === "NS" || k === "SN" || k === "SE" || k === "NW"))
    return false;
  const local = frame(b, albahaca);
  const d =
    (a.lane.site === pirez ? branchAxis : frame(aulagaNode, albahaca).u) -
    local.u;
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
  return key[0] === "E" || key[0] === "W"
    ? 2
    : key === "NE" || key === "SW"
      ? 1
      : 0;
}
export class PirezPriority {
  private granted = new Set<Arrival>();
  constructor(private site: Pose = pirez) {}
  update(cars: Car[], player: Pose, buses: Body[]) {
    const here = (a: Car): a is Arrival =>
      onRoad(a) && a.lane.site === this.site;
    for (const a of this.granted)
      if (
        !here(a) ||
        !cars.includes(a) ||
        (a.lane.index && distance(a, this.site) > 12.5)
      )
        this.granted.delete(a);
    if (!cars.some(here)) return;
    const exitFull = fillsExit(player) || cars.some(fillsExit);
    const candidates: { car: Arrival; rank: number }[] = [];
    for (const a of cars) {
      if (!here(a) || a.lane.index || this.granted.has(a)) continue;
      const d = a.lane.hold - station(a);
      if (d > 5.5) continue;
      const key = a.lane.pirezTurn;
      if (
        cars.some(
          (b) =>
            here(b) &&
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
            here(b) &&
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
    if (!onRoad(a) || a.lane.site !== this.site) return;
    return a.lane.index || this.granted.has(a)
      ? Infinity
      : a.lane.hold - station(a) + 3.1;
  }
}
