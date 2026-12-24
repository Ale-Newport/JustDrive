import type { Network, Pose } from "./network.ts";
import { path, splitLane, type Lane } from "./ring-lanes.ts";
import { profesorRing as centre } from "./profesor-ring.ts";
import {
  profesorGive,
  profesorLaneRadius,
  profesorPosition,
  profesorWays,
  ringBearing,
  profesorRadius,
} from "./profesor-road.ts";

// The two bidirectional streets each have only one graph node on the
// ring. Select a connected route, then join and leave on different
// tangents. Use the crossing nodes to tie into the neighbouring guides.
const deg = Math.PI / 180;
type Pair = [number, number];
const bend = (x: number, z: number, yaw: number) => ({
  x: centre.x + x,
  z: centre.z + z,
  yaw: yaw * deg,
});
const local = (p: Pose, d: number): Pair => [
  p.x - centre.x + d * Math.cos(p.yaw),
  p.z - centre.z + d * Math.sin(p.yaw),
];
const join = (p: Pose, q: Pose, h: number, k: number) => [
  local(p, 0),
  local(p, h),
  local(q, -k),
  local(q, 0),
];

const arms = [
  {
    entry: -25530,
    before: -25531,
    exit: 25530,
    after: 25531,
    merge: -78,
    leave: -34,
    inlet: bend(12.32, -25.51, 138),
    outlet: bend(19.03, -23.3, -57),
  },
  {
    entry: 20885,
    before: 20884,
    exit: 20887,
    after: 20889,
    merge: 166,
    leave: -86,
    inlet: bend(-28.13, -6.32, 54),
    outlet: bend(-11.56, -29.47, -144),
  },
  {
    entry: 30841,
    before: 30840,
    exit: -30841,
    after: -30840,
    merge: 47,
    leave: 99,
    inlet: bend(12.56, 27.56, -95),
    outlet: bend(6.23, 31.43, 63),
  },
];
export const profesorEntries = arms.map((a) => a.entry);
export const profesorExits = arms.map((a) => a.exit);
const cache = new WeakMap<Network, Map<number, ProfesorLane>>();
type ProfesorLane = Lane & {
  profesor: number;
  bar: number;
  merge: number;
  starts: number[];
  end: number;
};
export function onProfesor(lane?: Lane): lane is ProfesorLane {
  return !!lane && "profesor" in lane;
}
export function profesorRoute(net: Network, entry: number, exit: number) {
  const from = profesorEntries.indexOf(entry),
    to = profesorExits.indexOf(exit);
  if (from < 0 || to < 0)
    throw new RangeError("Acceso desconocido a la glorieta de Profesor Reina");
  const k = profesorExits.length * from + to;
  const cacheForNet = cache.get(net) ?? new Map<number, ProfesorLane>();
  const known = cacheForNet.get(k);
  if (known) return { ...known };
  const approach = arms[from],
    departure = arms[to];
  const start = net.point(approach.before, 1, true),
    finish = net.point(departure.after, 0, true);
  const merge = approach.merge * deg,
    leave = departure.leave * deg;
  const theta = (merge - leave + 2 * Math.PI) % (2 * Math.PI);
  const parts = [
    join(start, approach.inlet, 5, 4.5),
    join(approach.inlet, profesorPosition(merge), 3.7, 4.7),
  ];
  const n = Math.ceil(theta / 0.7),
    step = theta / n,
    d = (4 * profesorLaneRadius * Math.tan(step / 4)) / 3;
  for (let j = 0; j < n; j++)
    parts.push(
      join(
        profesorPosition(merge - j * step),
        profesorPosition(merge - (j + 1) * step),
        d,
        d,
      ),
    );
  parts.push(
    join(profesorPosition(leave), departure.outlet, 5.2, 4.5),
    join(departure.outlet, finish, 4.1, 4.55),
  );
  const curve = path(parts, (x, z) => ({ x: centre.x + x, z: centre.z + z }));
  const first = entry === 20885 ? 20886 : entry,
    route = [first];
  for (let i = 0; i < 20; i++) {
    const choices = net.choices(route.at(-1)!);
    const j = choices.find((e) => profesorWays.has(net.way(e)[0]));
    if (!j) throw new Error("Falta un tramo de la glorieta de Profesor Reina");
    route.push(j);
    if (net.choices(j).includes(exit)) break;
  }
  if (!net.choices(route.at(-1)!).includes(exit))
    throw new Error("Salida desconectada");
  route.push(exit);
  // Find the bar on the entry itself. Vehicles on the second Archivero
  // segment must be able to reserve it before arriving at that edge.
  const marks = profesorGive[from];
  const [x, z] = marks[0].a,
    [u, v] = marks.at(-1)!.b;
  function side(pos: Pose) {
    return (pos.x - centre.x - x) * (v - z) - (pos.z - centre.z - z) * (u - x);
  }
  function crossing(point: (s: number) => Pose, length: number) {
    const origin = side(point(0));
    let left = 0,
      right = 0;
    while (right < length && side(point(right)) * origin > 0)
      right = Math.min(length, right + 0.25);
    if (side(point(right)) * origin > 0)
      throw new Error("Falta la línea de ceda el paso");
    for (let i = 0; i < 16; i++) {
      const mid = (left + right) * 0.5;
      if (side(point(mid)) * origin > 0) left = mid;
      else right = mid;
    }
    return (left + right) / 2;
  }
  const station = crossing(curve, curve.lengthMetres);
  const last = path(parts.slice(-2), (x, z) => ({ x, z })).lengthMetres;
  const edges = splitLane(net, route, curve, [station + 3.4, last - 5]).edges;
  // Use the final, smoothed lane for the stopping station.
  const approachEdge = edges[0];
  const bar = crossing(
    (s) => approachEdge.position(s / approachEdge.length),
    approachEdge.length,
  );
  function split(i: number, before: number, after: number, s: number) {
    const { position, length, next } = edges[i];
    edges.splice(
      i,
      1,
      {
        edge: before,
        length: s,
        next: after,
        position: (t) => position((t * s) / length),
      },
      {
        edge: after,
        length: length - s,
        next,
        position: (t) => position((s + (length - s) * t) / length),
      },
    );
  }
  if (entry === 20885) split(0, entry, 20886, net.len(entry));
  if (exit === 20887)
    split(edges.length - 1, exit, 20888, edges.at(-1)!.length - net.len(20888));
  let end = 0;
  const starts = edges.map((e) => {
    const s = end;
    end += e.length;
    return s;
  });
  const plan = { edges, index: 0, profesor: entry, merge, bar, starts, end };
  cacheForNet.set(k, plan);
  cache.set(net, cacheForNet);
  return { ...plan };
}
export function chooseProfesor(net: Network, i: number, random: () => number) {
  if (!profesorEntries.includes(i)) return;
  return profesorRoute(net, i, profesorExits[Math.floor(3 * random())]);
}
export function profesorTravel(lane: ProfesorLane, t: number) {
  return lane.starts[lane.index] + lane.edges[lane.index].length * t;
}
export function profesorConflict(
  merge: number,
  p: Pose & { v?: number },
  wet: boolean,
  bus = false,
) {
  const r = profesorRadius(p);
  if (r < 17.3 || r > (bus ? 29.2 : 27.5)) return false;
  const delta = ringBearing(p) - merge;
  const lead =
    profesorLaneRadius * Math.atan2(Math.sin(delta), Math.cos(delta));
  const horizon = Math.max(28, 15 + (wet ? 5.4 : 4.7) * Math.max(0, p.v ?? 0));
  return lead > (bus ? -13 : -8) && lead < horizon + (bus ? 18 : 0);
}
// Reserve the whole region shared with a car on the outside lane.
// A driver still behind a different entry line cannot block the ring.
export function profesorGap(
  lane: ProfesorLane,
  a: Pose & { t: number },
  b: Pose & { lane?: Lane; t?: number; v?: number },
  length: number,
  wet: boolean,
) {
  const s = profesorTravel(lane, a.t),
    stop = lane.bar - s;
  if (
    onProfesor(b.lane) &&
    b.t !== undefined &&
    profesorTravel(b.lane, b.t) < b.lane.bar - 1.6
  )
    return Infinity;
  const r = profesorRadius(b);
  if (r < 17.3 || r > 27.5) return Infinity;
  if (stop > 1.3 && profesorConflict(lane.merge, b, wet))
    return stop - length * 0.5 - 0.85 + 3.1;
  if (stop < 1.3 && profesorRadius(a) < 26.1 && r < 25.65) {
    const angle = ringBearing(a) - ringBearing(b);
    const ahead =
      profesorLaneRadius * Math.atan2(Math.sin(angle), Math.cos(angle));
    if (
      ahead > 0 &&
      ahead < 29 &&
      Math.cos(a.yaw - b.yaw) > 0.2 &&
      Math.abs(profesorRadius(a) - r) < 2.7
    )
      return ahead - 3.68;
  }
  return Infinity;
}
