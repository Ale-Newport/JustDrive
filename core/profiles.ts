import { headroom, type Levels } from "./levels.ts";
import { width, type Network } from "./network.ts";
import { measured } from "./pavements.ts";

// Longitudinal profile of bridges and tunnels. Only the ends that touch the
// ground take its height. A junction on a viaduct or inside a tunnel hangs
// between them, however deep the valley or high the hill at that point.
type Chain = { ids: number[]; from: number; to: number; length: number };

// A street that joins half way along a bridge brings it down to the ground
// only when they are this close. Otherwise the street climbs to the bridge.
const reach = 1.6;
// Steepest extra slope of a tunnel that dips under a street.
const dip = 0.07;

export function profiles(net: Network) {
  const incidence = new Map<number, number[]>();
  for (let i = 1; i < net.edges.length / 3; i++) {
    if (!net.way(i)[8]) continue;
    for (const j of [i, -i]) {
      const v = net.from(j),
        list = incidence.get(v);
      if (list) list.push(j);
      else incidence.set(v, [j]);
    }
  }
  const { levels } = net;
  // Structures that go on after a node where a street on the ground joins.
  const joined = (v: number) =>
    incidence.get(v)!.length === 2 && (levels?.around(v).length ?? 2) > 2;
  const hangs = (v: number) => {
    const list = incidence.get(v)!;
    return (
      list.length > 2 &&
      levels?.around(v).length === list.length &&
      list.every((j) => net.way(j)[8] === net.way(list[0])[8])
    );
  };
  const chains = walk(net, incidence, joined),
    heights = new Map<number, number>(),
    loose = new Map<number, Chain[]>();
  for (const c of chains)
    for (const v of [c.from, c.to])
      if (hangs(v) || (joined(v) && through(net, incidence.get(v)!))) {
        const list = loose.get(v);
        if (list) list.push(c);
        else loose.set(v, [c]);
      } else if (!heights.has(v)) heights.set(v, touch(net, v));
  settle(loose, heights);
  const climbs: number[] = [];
  let snapped = false;
  for (const v of loose.keys()) {
    if (!joined(v) || !heights.has(v)) continue;
    const p = net.node(v),
      ground = net.height(p.x, p.z);
    if (Math.abs(ground - heights.get(v)!) < reach) {
      heights.set(v, ground);
      loose.delete(v);
      snapped = true;
    } else climbs.push(v);
  }
  if (snapped) settle(loose, heights);
  // A group without any end on the ground keeps the height of the terrain.
  for (const v of loose.keys())
    if (!heights.has(v)) {
      const p = net.node(v);
      heights.set(v, net.height(p.x, p.z));
    }
  for (const c of chains) {
    const from = heights.get(c.from)!,
      to = heights.get(c.to)!;
    let offset = 0;
    for (const i of c.ids) {
      const y = from + ((to - from) * offset) / c.length;
      offset += net.len(i);
      const end = from + ((to - from) * offset) / c.length;
      net.decks.set(Math.abs(i), i > 0 ? [y, end] : [end, y]);
    }
  }
  if (!levels) return;
  sink(net, levels);
  for (const v of climbs)
    for (const j of levels.around(v)) {
      if (net.way(j)[8]) continue;
      const p = net.node(net.to(j)),
        near = heights.get(v)!,
        far = net.height(p.x, p.z);
      net.decks.set(Math.abs(j), j > 0 ? [near, far] : [far, near]);
    }
  join(net, incidence);
}
// The mouth of a tunnel lies as deep as its own approach. Another street above
// it, a metre away, would pull it up.
function touch(net: Network, v: number) {
  const { x, z } = net.node(v),
    ground = net.height(x, z),
    portal = net.levels?.portals.find(
      (p) => Math.hypot(p.x - x, p.z - z) < 0.1,
    );
  if (!portal) return ground;
  const own = ground - net.levels!.at(x, z) - portal.depth;
  if (Math.abs(own - ground) <= 0.3) return ground;
  for (const j of net.levels!.around(v))
    if (!net.way(j)[8]) net.sills.set(Math.abs(j), { x, z, height: own });
  return own;
}
// What the streets on the ground find beyond their end.
function join(net: Network, incidence: Map<number, number[]>) {
  for (const [v, list] of incidence)
    for (const k of net.levels!.around(v)) {
      const i = Math.abs(k);
      if (net.way(i)[8] || net.decks.has(i)) continue;
      const joints = net.joints.get(i) ?? [];
      net.joints.set(i, joints);
      for (const j of list) {
        const e = Math.abs(j),
          deck = net.decks.get(e);
        if (!deck) continue;
        const { a, yaw } = net.segment(j),
          [near, far] = j > 0 ? deck : [deck[1], deck[0]];
        joints.push({
          x: a.x,
          z: a.z,
          end: k > 0 ? 0 : 1,
          c: Math.cos(yaw),
          s: Math.sin(yaw),
          half: width(net.way(e)) / 2 + 0.6,
          height: near,
          grade: (far - near) / Math.max(1, net.len(e)),
        });
      }
    }
}
// Both structures at the node are bridges, or both are tunnels.
const through = (net: Network, [a, b]: number[]) =>
  net.way(a)[8] === net.way(b)[8];

function walk(
  net: Network,
  incidence: Map<number, number[]>,
  joined: (v: number) => boolean,
) {
  const chains: Chain[] = [],
    visited = new Set<number>();
  for (const list of incidence.values())
    for (const first of list) {
      if (visited.has(Math.abs(first))) continue;
      const follow = (start: number) => {
        const ids: number[] = [];
        let current = start;
        while (true) {
          const out = incidence.get(net.to(current)) ?? [];
          if (out.length !== 2 || joined(net.to(current))) break;
          const next = out.find((i) => i !== -current)!;
          if (
            !next ||
            visited.has(Math.abs(next)) ||
            net.way(next)[8] !== net.way(start)[8]
          )
            break;
          ids.push(next);
          visited.add(Math.abs(next));
          current = next;
        }
        return ids;
      };
      visited.add(Math.abs(first));
      const ids = [
        ...follow(-first)
          .reverse()
          .map((i) => -i),
        first,
        ...follow(first),
      ];
      chains.push({
        ids,
        from: net.from(ids[0]),
        to: net.to(ids.at(-1)!),
        length: ids.reduce((v, i) => v + net.len(i), 0),
      });
    }
  return chains;
}

// Height of the junctions in the air: the mean of their neighbours, each one
// weighted by how near it is.
function settle(loose: Map<number, Chain[]>, heights: Map<number, number>) {
  for (let round = 0, moved = 1; round < 400 && moved > 1e-4; round++) {
    moved = 0;
    for (const [v, list] of loose) {
      let sum = 0,
        weight = 0;
      for (const c of list) {
        const h = heights.get(c.from === v ? c.to : c.from);
        if (h === undefined || c.from === c.to) continue;
        const w = 1 / Math.max(1, c.length);
        sum += h * w;
        weight += w;
      }
      if (!weight) continue;
      const h = sum / weight;
      moved = Math.max(moved, Math.abs(h - (heights.get(v) ?? Infinity)));
      heights.set(v, h);
    }
  }
}

// A tunnel goes down between its mouths where a street above needs it.
function sink(net: Network, levels: Levels) {
  const limits = new Map<number, number>(),
    ground = new Set<number>();
  for (const [upper, lower] of levels.rows) {
    if (net.way(lower)[8] >= 0) continue;
    const c = levels.crossing(upper, lower),
      most = net.roadHeight(c, upper) - headroom;
    for (const v of [net.from(lower), net.to(lower)])
      limits.set(v, Math.min(limits.get(v) ?? Infinity, most));
  }
  // It also goes down until the ground covers its ceiling.
  for (const i of net.decks.keys()) {
    if (net.way(i)[8] >= 0 || net.gc23.byEdge.has(i)) continue;
    for (const v of [net.from(i), net.to(i)]) {
      const p = net.node(v);
      if (measured(p) || levels.around(v).some((j) => net.way(j)[8] >= 0))
        continue;
      limits.set(
        v,
        Math.min(limits.get(v) ?? Infinity, net.height(p.x, p.z) - headroom),
      );
    }
  }
  if (!limits.size) return;
  // Spread each limit along the tunnel, but never below what its mouths allow.
  const inside = (v: number) =>
    levels.around(v).filter((j) => net.way(j)[8] < 0);
  const spread = (start: Map<number, number>) => {
    const done = new Map<number, number>(),
      open = new Map(start);
    while (open.size) {
      let v = 0,
        h = Infinity;
      for (const [n, k] of open)
        if (k < h) {
          v = n;
          h = k;
        }
      open.delete(v);
      done.set(v, h);
      for (const j of inside(v)) {
        const w = net.to(j),
          k = h + dip * net.len(j);
        if (!done.has(w) && k < (open.get(w) ?? Infinity)) open.set(w, k);
      }
    }
    return done;
  };
  const most = spread(limits),
    mouths = new Map<number, number>();
  for (const v of most.keys()) {
    if (levels.around(v).every((j) => net.way(j)[8] < 0)) continue;
    ground.add(v);
    const j = inside(v)[0],
      deck = net.decks.get(Math.abs(j))!;
    // Heights are mirrored to reuse the same search from the mouths.
    mouths.set(v, -deck[j > 0 ? 0 : 1]);
  }
  const least = spread(mouths);
  for (const v of most.keys())
    for (const j of inside(v)) {
      const deck = net.decks.get(Math.abs(j));
      if (!deck || ground.has(v)) continue;
      const k = j > 0 ? 0 : 1,
        low = -(least.get(v) ?? Infinity);
      deck[k] = Math.min(deck[k], Math.max(most.get(v)!, low));
    }
}
