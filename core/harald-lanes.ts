import plan from "./harald.json";
import { harald, haraldWays } from "./harald.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { distance, type Network, type Pose } from "./network.ts";

export type Movement = keyof typeof plan.turns;
function arm(net: Network, i: number) {
  const way = net.way(i)[0];
  if (!haraldWays.includes(way) || distance(net.node(net.to(i)), harald) > 0.1)
    return;
  return way === haraldWays[1] ? "E" : i > 0 ? "N" : "S";
}

type Route = Lane & { movement: Movement; hold: number };
const cache = new Map<Movement, ReturnType<typeof arc>>();
function arc(code: Movement) {
  const curve = path(plan.turns[code] as [number, number][][], (x, z) => ({
    x: harald.x + x,
    z: harald.z + z,
  }));
  const total = curve.lengthMetres;
  // Estimate the tangent across several samples, shortening the chord
  // symmetrically at each end to match the graph's adjoining lanes.
  const sample = (s: number) => {
    const p = curve(s);
    const w = Math.min(0.44, s, total - s);
    if (w <= 0.001) return p;
    const a = curve(s - w),
      b = curve(s + w);
    return { ...p, yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  return { total, sample };
}
export function flickArc(movement: Movement) {
  if (!cache.has(movement)) cache.set(movement, arc(movement));
  return cache.get(movement)!;
}
export function haraldLane(
  net: Network,
  entry: number,
  exit: number,
): Route | undefined {
  const from = arm(net, entry);
  if (!from) return;
  const to = arm(net, -exit);
  if (!to || to === from) return;
  const movement = (from + to) as Movement;
  const { total, sample } = flickArc(movement);
  const hold =
    from === "N" ? 12.6 : from === "S" ? 10 : to === "N" ? 18.35 : 7.5;
  const split = Math.max(
    hold + 2.5,
    (total * net.len(entry)) / (net.len(entry) + net.len(exit)),
  );
  return {
    movement,
    hold,
    index: 0,
    edges: [
      {
        edge: entry,
        next: exit,
        length: split,
        position: (t) => sample(t * split),
      },
      {
        edge: exit,
        next: 0,
        length: total - split,
        position: (t) => sample(split + t * (total - split)),
      },
    ],
  };
}

type Car = Pose & { lane?: Lane; t: number; wait: number; v: number };
export function flickRoute(lane?: Lane): lane is Route {
  return !!lane && "movement" in lane;
}
// Opposite lanes and slip turns whose swept van bodies are separated
// along their entire paths can move together. All other pairs need a gap.
const compatible = new Set(["NS-SE", "NS-SN", "EN-NS", "ES-SE", "EN-SE"]);
export function canPass(a: Movement, b: Movement) {
  return compatible.has(a < b ? a + "-" + b : b + "-" + a);
}
type Arrival = Car & { lane: Route };
const onApproach = (a: Car): a is Arrival => flickRoute(a.lane);
const station = (a: Arrival) => a.t * a.lane.edges[0].length;
function yieldsToPlayer(a: Arrival, player: Pose) {
  if (distance(player, harald) > 43) return false;
  const speed = "v" in player ? Number(player.v) : 0;
  const arc = flickArc(a.lane.movement);
  // Protect a player already crossing or arriving within three seconds.
  // The usual following-distance solver still runs after the grant.
  for (let t = 0; t <= 3; t += 0.25) {
    const s = station(a) + t * Math.max(3.2, a.v);
    const p = arc.sample(Math.min(s + 3, arc.total));
    const x = player.x + Math.cos(player.yaw) * t * speed - p.x;
    const z = player.z + Math.sin(player.yaw) * t * speed - p.z;
    if (x * x + z * z < 2.8 ** 2) return true;
  }
  return false;
}
export class HaraldPriority {
  private owners = new Set<Car>();
  update(cars: Car[], dt: number, player: Pose) {
    for (const a of this.owners)
      if (!onApproach(a) || !cars.includes(a)) this.owners.delete(a);
    const pending: { car: Arrival; rank: number }[] = [];
    for (const a of cars) {
      if (!onApproach(a) || a.lane.index || this.owners.has(a)) continue;
      const l = a.lane,
        d = l.hold - station(a);
      if (d > 6) continue;
      // The right turn has a STOP further along the same approach. Never
      // reserve the left turn for its follower before that car has left.
      if (
        cars.some(
          (b) =>
            onApproach(b) &&
            b.lane.index === 0 &&
            b.lane.edges[0].edge === l.edges[0].edge &&
            station(b) > station(a),
        )
      )
        continue;
      if (l.movement === "EN") {
        if (d < 0.15 && a.v < 0.08) a.wait += dt;
        if (a.wait < 1.5) continue;
      }
      const priority =
        d < -0.5 ? -1 : l.movement[0] === "E" ? 2 : l.movement === "NE" ? 1 : 0;
      pending.push({ car: a, rank: priority * 10 + d });
    }
    if (!pending.length) return;
    pending.sort(
      (a, b) =>
        a.rank - b.rank || a.car.lane.edges[0].edge - b.car.lane.edges[0].edge,
    );
    for (const { car } of pending) {
      if (
        [...this.owners].some(
          (b) => onApproach(b) && !canPass(car.lane.movement, b.lane.movement),
        )
      )
        continue;
      if (!yieldsToPlayer(car, player)) this.owners.add(car);
    }
  }
  gap(a: Car) {
    if (!onApproach(a)) return;
    if (a.lane.index || this.owners.has(a)) return Infinity;
    return a.lane.hold - station(a) + 3.1;
  }
}
