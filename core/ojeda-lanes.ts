import type { Network, Pose } from "./network.ts";
import {
  ojeda as centre,
  ojedaPosition,
  ojedaPoint,
  ojedaWays,
  ojedaWalks,
} from "./ojeda.ts";
import survey from "./ojeda.json";
import { at } from "./light-frame.ts";
import { path, splitLane, type Lane } from "./ring-lanes.ts";

const rad = Math.PI / 180,
  radius = 31.86;
// Paired crossings on the avenue. Nardo and Julio Barry use both
// directions of a single edge. Hold the graph direction until the zebra.
const arms = [
  {
    in: [100016, 100017],
    before: 100015,
    out: [19385],
    after: 19386,
    merge: 84.52,
    leave: 157.07,
    entry: [4.49, 9.53],
    exit: [7.68, 4.64],
  },
  {
    in: [57017],
    before: 57016,
    out: [-57017],
    after: -57016,
    merge: 6.36,
    leave: 40.97,
    entry: [7.04, 10.38],
    exit: [11.91, 4.13],
  },
  {
    in: [19378, 19379],
    before: 19377,
    out: [69268, 69269],
    after: 69270,
    merge: -85.11,
    leave: -3.59,
    entry: [4.05, 9.75],
    exit: [3.8, 10.54],
  },
  {
    in: [159649, 159650],
    before: 159648,
    out: [-159650, -159649],
    after: -159648,
    merge: -154.42,
    leave: -115.63,
    entry: [4, 13.2],
    exit: [10.33, 4.99],
  },
];
export const ojedaEntries = arms.map((a) => a.in[0]);
export const ojedaExits = arms.map((a) => a.out[0]);
type Pair = [number, number];
const point = (p: Pose, d: number): Pair => [
  p.x - centre.x + d * Math.cos(p.yaw),
  p.z - centre.z + d * Math.sin(p.yaw),
];
const join = (p: Pose, q: Pose, h: number, k: number) => [
  point(p, 0),
  point(p, h),
  point(q, -k),
  point(q, 0),
];
const bearing = (p: Pose) => Math.atan2(p.z - centre.z, p.x - centre.x);
const range = (p: Pose) => Math.hypot(p.x - centre.x, p.z - centre.z);
type Guide = Lane & {
  ojeda: number;
  bar: number;
  merge: number;
  leave: number;
  end: number;
  starts: number[];
};
export function onOjeda(lane?: Lane): lane is Guide {
  return !!lane && "ojeda" in lane;
}
export const ojedaTravel = (lane: Guide, t: number) =>
  lane.starts[lane.index] + lane.edges[lane.index].length * t;
const cache = new WeakMap<Network, Map<number, Guide>>();

export function ojedaRoute(net: Network, entry: number, exit: number) {
  const i = ojedaEntries.indexOf(entry),
    j = ojedaExits.indexOf(exit);
  if (i < 0 || j < 0)
    throw new RangeError("Acceso desconocido a Domingo Rodríguez Ojeda");
  const routes = cache.get(net) ?? new Map<number, Guide>(),
    key = i * 4 + j;
  const prior = routes.get(key);
  if (prior) return { ...prior };
  const a = arms[i],
    b = arms[j];
  const start = net.point(a.before, 1, true),
    finish = net.point(b.after, 0, true);
  const nardo = ojedaWalks[2].axis;
  const inlet =
    i === 0
      ? at(-0.52, 2.72, ojedaWalks[0].axis)
      : i === 3
        ? at(-1.75, 1.4, nardo)
        : start;
  const outlet =
    j === 3 ? { ...at(-1.65, -1.4, nardo), yaw: nardo.yaw + Math.PI } : finish;
  const parts: Pair[][] = [];
  if (inlet !== start) parts.push(join(start, inlet, 6.1, 6.2));
  const merge = a.merge * rad,
    leave = b.leave * rad;
  const enterR = i === 3 ? 31.31 : radius,
    exitR = j === 3 ? 31.32 : radius;
  parts.push(join(inlet, ojedaPosition(merge, enterR), a.entry[0], a.entry[1]));
  const arc = (merge - leave + 2 * Math.PI) % (2 * Math.PI);
  const steps = Math.ceil(arc / 0.48),
    delta = arc / steps,
    arm = (4 * radius * Math.tan(delta / 4)) / 3;
  const circle = (k: number) =>
    ojedaPosition(
      merge - k * delta,
      k === 0 ? enterR : k === steps ? exitR : radius,
    );
  for (let k = 0; k < steps; k++)
    parts.push(join(circle(k), circle(k + 1), arm, arm));
  const tail = parts.length;
  parts.push(join(ojedaPosition(leave, exitR), outlet, b.exit[0], b.exit[1]));
  if (outlet !== finish) parts.push(join(outlet, finish, 7, 7));
  const curve = path(parts, ojedaPoint);
  const ids = [...a.in];
  for (let k = 0; k < 25; k++) {
    const next = net
      .choices(ids.at(-1)!)
      .find((id) => ojedaWays.has(net.way(id)[0]));
    if (!next) throw new Error("Falta un tramo de la rotonda de Ojeda");
    ids.push(next);
    if (net.choices(next).includes(exit)) break;
  }
  if (!net.choices(ids.at(-1)!).includes(exit))
    throw new Error("Salida de Ojeda desconectada");
  ids.push(...b.out);
  const tailLength = path(parts.slice(tail), ojedaPoint).lengthMetres;
  const edges = splitLane(net, ids, curve, [
    net.len(entry),
    net.len(b.out.at(-1)!),
  ]).edges;
  let end = 0;
  const starts = edges.map((e) => {
    const s = end;
    end += e.length;
    return s;
  });
  function sample(s: number) {
    let k = 0;
    while (k + 1 < edges.length && starts[k + 1] < s) k++;
    return edges[k].position((s - starts[k]) / edges[k].length);
  }
  // Intersect the smoothed guide with the visible yield bar. On Julio
  // Barry a single rectangle survives the vehicle occlusion.
  const marks = survey.give[i];
  const [x, z] = marks[0],
    [, , u, v] = marks.at(-1)!;
  const side = (p: Pose) =>
    (p.x - centre.x - x) * (v - z) - (p.z - centre.z - z) * (u - x);
  const origin = side(start);
  let r = 0;
  while (r < end - tailLength && side(sample(r)) * origin > 0) r += 0.25;
  if (r >= end - tailLength)
    throw new Error("No se alcanza la cesión en Ojeda");
  let l = r - 0.25;
  for (let k = 0; k < 16; k++) {
    const m = (l + r) / 2;
    if (side(sample(m)) * origin > 0) l = m;
    else r = m;
  }
  const bar = (l + r) / 2;
  const plan = {
    edges,
    index: 0,
    ojeda: entry,
    bar,
    starts,
    end,
    leave: end - tailLength,
    merge: bearing(sample(bar + 5)),
  };
  routes.set(key, plan);
  cache.set(net, routes);
  return { ...plan };
}
export function chooseOjeda(net: Network, i: number, random: () => number) {
  if (ojedaEntries.includes(i))
    return ojedaRoute(net, i, ojedaExits[Math.floor(random() * 4)]);
}

type Other = Pose & { lane?: Lane; t?: number; v?: number };
function arcDistance(from: number, to: number) {
  const d = from - to;
  return radius * Math.atan2(Math.sin(d), Math.cos(d));
}
export function ojedaConflict(
  merge: number,
  b: Other,
  wet: boolean,
  bus = false,
) {
  const r = range(b);
  if (r < 22.03 || r > 35.9) return false;
  if (
    onOjeda(b.lane) &&
    b.t !== undefined &&
    ojedaTravel(b.lane, b.t) < b.lane.bar - 1.6
  )
    return false;
  const lead = arcDistance(bearing(b), merge);
  const reserve = (bus ? 6.7 : 4.7) + (wet ? 0.61 : 0);
  return (
    lead > (bus ? -10 : -8) &&
    lead <
      Math.max(bus ? 33 : 28, (bus ? 19 : 16) + reserve * Math.max(0, b.v ?? 0))
  );
}
export function ojedaGap(
  lane: Guide,
  a: Pose & { t: number },
  b: Other,
  length: number,
  wet: boolean,
) {
  const station = ojedaTravel(lane, a.t),
    stop = lane.bar - station;
  if (stop > 1.3) {
    if (ojedaConflict(lane.merge, b, wet))
      return stop - length * 0.5 - 0.85 + 3.1;
  } else if (
    station < lane.leave + 4 &&
    range(a) < 35.2 &&
    Math.abs(range(a) - range(b)) < 2.8 &&
    Math.cos(a.yaw - b.yaw) > 0.2
  ) {
    const lead = arcDistance(bearing(a), bearing(b));
    if (lead > 0 && lead < 36) return lead - 3.68;
  }
  return Infinity;
}
