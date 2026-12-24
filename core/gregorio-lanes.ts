import type { Network, Pose } from "./network.ts";
import {
  gregorio as centre,
  gregorioPoint,
  gregorioPosition,
  gregorioWays,
} from "./gregorio.ts";
import survey from "./gregorio.json";
import { path, splitLane, type Lane } from "./ring-lanes.ts";

const rad = Math.PI / 180;
// Counterclockwise from Juan Carlos I. Manzanilla is a single two-way
// edge, including the straight section leading up to its painted crossing.
const arms = [
  {
    in: [19391, 19392],
    before: 19390,
    out: [100010, 100011],
    after: 100012,
    merge: -91,
    leave: -17,
    give: 0,
  },
  {
    in: [56873, 56874],
    before: 56872,
    out: [20030, 20031],
    after: 20032,
    merge: -190,
    leave: -108,
    give: 1,
  },
  {
    in: [-228273],
    before: 0,
    out: [228273],
    after: 0,
    merge: 95,
    leave: 160,
    give: 2,
  },
  {
    in: [56576, 56577, 56578],
    before: 56575,
    out: [19393, 19394, 19395],
    after: 19396,
    merge: 58,
    leave: 132,
    give: -1,
  },
  {
    in: [20890],
    before: 20889,
    out: [20882],
    after: 20883,
    merge: 1,
    leave: 70,
    give: 3,
  },
];
export const gregorioEntries = arms.map((a) => a.in[0]);
export const gregorioExits = arms.map((a) => a.out[0]);
type Pair = [number, number];
const bend = (u: number, v: number, angle: number) => ({
  ...gregorioPoint(u, v),
  yaw: angle * rad,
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
const radius = (p: Pose) => Math.hypot(p.x - centre.x, p.z - centre.z);
const bearing = (p: Pose) => Math.atan2(p.z - centre.z, p.x - centre.x);
type Guide = Lane & {
  gregorio: number;
  merge: number;
  bar: number;
  starts: number[];
  leave: number;
  end: number;
};
export function onGregorio(lane?: Lane): lane is Guide {
  return !!lane && "gregorio" in lane;
}
export const gregorioTravel = (lane: Guide, t: number) =>
  lane.starts[lane.index] + lane.edges[lane.index].length * t;
const cache = new WeakMap<Network, Map<number, Guide>>();

export function gregorioRoute(net: Network, entry: number, exit: number) {
  const i = gregorioEntries.indexOf(entry),
    j = gregorioExits.indexOf(exit);
  if (i < 0 || j < 0)
    throw new RangeError("Acceso desconocido a Gregorio Toledo");
  const key = i * arms.length + j;
  const routes = cache.get(net) ?? new Map<number, Guide>();
  const prior = routes.get(key);
  if (prior) return { ...prior };
  const a = arms[i],
    b = arms[j];
  const start = net.point(a.before || entry, a.before ? 1 : 0, true);
  const finish = net.point(b.after || exit, b.after ? 0 : 1, true);
  const inlet = i === 2 ? net.point(entry, 0.82, true) : start;
  const outlet = j === 2 ? net.point(exit, 0.18, true) : finish;
  const merge = a.merge * rad,
    leave = b.leave * rad;
  const parts: Pair[][] = [];
  if (i === 2) parts.push(join(start, inlet, 32, 32));
  // The two southern first exits turn before the alignment reaches
  // the full circle. Joining the usual tangents would add a false lap.
  const direct = (i === 2 && j === 3) || (i === 3 && j === 4);
  if (i === 2 && j === 3) {
    const neck = bend(-21.05, 34.2, 92),
      apex = bend(-27.68, 25.23, 1);
    parts.push(
      join(inlet, apex, 6.6, 4.45),
      join(apex, neck, 4.45, 5.6),
      join(neck, outlet, 4, 4),
    );
  } else if (direct) {
    const neck = bend(13.35, 33.02, -10);
    parts.push(join(inlet, neck, 11, 8), join(neck, outlet, 4.6, 4.8));
  } else {
    const theta = (merge - leave + 2 * Math.PI) % (2 * Math.PI);
    const n = Math.ceil(theta / 0.62),
      step = theta / n;
    const d = (4 * 35.55 * Math.tan(step / 4)) / 3;
    const incoming = i === 0 ? [7.1, 7.8] : [6.3, 7.9];
    const outgoing = [
      [8, 7.8],
      [8.6, 8.2],
      [11, 8.9],
      [8.9, 10],
      [5.6, 5.1],
    ][j];
    const knot =
      i === 1
        ? bend(-37.96, -10.46, 43)
        : i === 2
          ? bend(-27.68, 25.23, 1)
          : i === 3
            ? bend(5.61, 38.45, -61)
            : null;
    if (i === 2 && knot)
      parts.push(
        join(inlet, knot, 6.6, 4.45),
        join(knot, gregorioPosition(merge), 11, 10),
      );
    else if (knot)
      parts.push(
        join(inlet, knot, 4.8, 4.5),
        join(knot, gregorioPosition(merge), 6, 7),
      );
    else
      parts.push(
        join(inlet, gregorioPosition(merge), incoming[0], incoming[1]),
      );
    for (let k = 0; k < n; k++)
      parts.push(
        join(
          gregorioPosition(merge - k * step),
          gregorioPosition(merge - (k + 1) * step),
          d,
          d,
        ),
      );
    parts.push(join(gregorioPosition(leave), outlet, outgoing[0], outgoing[1]));
  }
  if (j === 2) parts.push(join(outlet, finish, 32, 32));
  const curve = path(parts, gregorioPoint);
  const ids = [...a.in];
  for (let k = 0; k < 32; k++) {
    const next = net
      .choices(ids.at(-1)!)
      .find((e) => gregorioWays.has(net.way(e)[0]));
    if (!next) throw new Error("Falta un tramo de Gregorio Toledo");
    ids.push(next);
    if (net.choices(next).includes(exit)) break;
  }
  if (!net.choices(ids.at(-1)!).includes(exit))
    throw new Error("Salida desconectada");
  ids.push(...b.out);
  // Find the crossing of the entry curve with the surveyed line. South
  // is in deep shadow, so use the estimated mouth at radius 39 m there.
  const marks = survey.give[a.give];
  const side = (p: Pose) => {
    if (!marks) return radius(p) - 39;
    const [x, z] = marks[0],
      [, , u, v] = marks.at(-1)!;
    return (p.x - centre.x - x) * (v - z) - (p.z - centre.z - z) * (u - x);
  };
  function crossing(sample: (s: number) => Pose) {
    const origin = side(sample(0));
    let l = 0,
      r = 0;
    while (r < curve.lengthMetres && side(sample(r)) * origin > 0) r += 0.25;
    if (r >= curve.lengthMetres)
      throw new Error("Falta la línea de entrada en " + entry);
    l = r - 0.25;
    for (let k = 0; k < 17; k++) {
      const m = (l + r) / 2;
      if (side(sample(m)) * origin > 0) l = m;
      else r = m;
    }
    return (l + r) / 2;
  }
  const barStation = crossing(curve);
  const tail = path(parts.slice(j === 2 ? -2 : -1), gregorioPoint).lengthMetres;
  // Keep the entire length of the two-way road on its signed edge.
  const edges = splitLane(net, ids, curve, [
    i === 2 ? barStation + 1.6 : net.len(entry),
    j === 2 ? tail - 5 : net.len(b.out.at(-1)!),
  ]).edges;
  let end = 0;
  const starts = edges.map((e) => {
    const s = end;
    end += e.length;
    return s;
  });
  const bar = crossing((s) => {
    let k = 0;
    while (k + 1 < edges.length && starts[k + 1] < s) k++;
    return edges[k].position((s - starts[k]) / edges[k].length);
  });
  const plan = {
    edges,
    index: 0,
    gregorio: entry,
    merge: bearing(curve(bar + 5)),
    bar,
    starts,
    end,
    leave: end - tail,
  };
  routes.set(key, plan);
  cache.set(net, routes);
  return { ...plan };
}
export function chooseGregorio(net: Network, i: number, random: () => number) {
  if (gregorioEntries.includes(i))
    return gregorioRoute(
      net,
      i,
      gregorioExits[Math.floor(random() * arms.length)],
    );
}
// A 10.4 m bus waiting at either yield line would cover the preceding
// zebra. Reserve a longer arc before the front passes the pedestrian bar.
export function gregorioConflict(
  merge: number,
  b: Pose & { t?: number; lane?: Lane; v?: number },
  wet: boolean,
) {
  const r = radius(b);
  if (r < 24.15 || r > 40.6) return false;
  if (
    onGregorio(b.lane) &&
    b.t !== undefined &&
    gregorioTravel(b.lane, b.t) < b.lane.bar - 1.6
  )
    return false;
  const delta = bearing(b) - merge;
  const lead = 35.55 * Math.atan2(Math.sin(delta), Math.cos(delta));
  return (
    lead > -10 &&
    lead < Math.max(33, 19 + (wet ? 7.4 : 6.7) * Math.max(0, b.v ?? 0))
  );
}
export function gregorioGap(
  lane: Guide,
  a: Pose & { t: number },
  b: Pose & { t?: number; lane?: Lane; v?: number },
  length: number,
  wet: boolean,
) {
  const s = gregorioTravel(lane, a.t),
    stop = lane.bar - s;
  if (
    onGregorio(b.lane) &&
    b.t !== undefined &&
    gregorioTravel(b.lane, b.t) < b.lane.bar - 1.6
  )
    return Infinity;
  const r = radius(b);
  if (r < 24.15 || r > 39.4) return Infinity;
  if (stop > 1.3) {
    const delta = bearing(b) - lane.merge;
    const lead = 35.55 * Math.atan2(Math.sin(delta), Math.cos(delta));
    if (
      lead > -8 &&
      lead < Math.max(28, 16 + (wet ? 5.3 : 4.7) * Math.max(0, b.v ?? 0))
    )
      return stop - length * 0.5 - 0.85 + 3.1;
  } else if (
    radius(a) < 38.6 &&
    Math.abs(radius(a) - r) < 2.7 &&
    Math.cos(a.yaw - b.yaw) > 0.2
  ) {
    const delta = bearing(a) - bearing(b);
    const lead = 35.55 * Math.atan2(Math.sin(delta), Math.cos(delta));
    if (lead > 0 && lead < 36) return lead - 3.68;
  }
  return Infinity;
}
