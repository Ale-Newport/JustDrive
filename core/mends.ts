import links from "./links.json";
import mends from "./mends.json";
import type { Network, Way } from "./network.ts";

// Places that the map draws badly, put right while it loads. The files of
// public/world stay as they were published.
//
// links.json, by geo/links.py: driveways, tracks and private roads that the
// importer leaves out although a street has no other way in or out, and the
// one-way pieces that contradict that way out.
// mends.json, by tools/mends.mjs: junctions missing where two streets cross
// and hairpins that the map draws as a single corner.
export type Mends = {
  // Place of each new node, in decimetres.
  nodes: number[];
  // Edge and new node that divides it. The far end comes first.
  cuts: number[];
  // One-way pieces where the photographs show a single lane, not two.
  single?: number[];
};
const roads = links.roads as unknown as Way[];

// Before anything else: pieces of a one-way street that take both directions,
// or that have fewer lanes. The copy of their row is filled in by `finish`,
// with its final width.
export function begin(net: Pick<Network, "data">, e: Uint32Array) {
  net.data = { ...net.data, roads: net.data.roads.slice() };
  const split = (list: number[]) => {
    const copies = new Map<number, number>();
    for (const i of list) {
      const at = 3 * i - 1,
        row = e[at];
      let copy = copies.get(row);
      if (copy === undefined)
        copies.set(row, (copy = net.data.roads.push(net.data.roads[row]) - 1));
      e[at] = copy;
    }
    return copies;
  };
  return { both: split(links.both), single: split(mends.single) };
}

export function finish(
  net: Pick<Network, "data">,
  p: Int32Array,
  e: Uint32Array,
  copies: ReturnType<typeof begin>,
  list: Mends = mends,
): [Int32Array, Uint32Array] {
  const all = net.data.roads;
  for (const [row, copy] of copies.single) {
    const w = [...all[row]] as Way;
    w[5] = 1;
    w[6] = 40;
    all[copy] = w;
  }
  for (const [row, copy] of copies.both) {
    const w = [...all[row]] as Way;
    w[4] = 0;
    // A single lane in each direction, if both fit.
    w[5] = w[6] >= 48 ? 2 : 1;
    all[copy] = w;
  }
  const nodes = p.length / 2,
    // The nodes of the survey have taken the first numbers after the map.
    shift = nodes - links.first,
    base = all.length;
  for (const row of roads) all.push([...row] as Way);
  for (const w of all) {
    // A track is beaten earth one car wide, unless the map says otherwise.
    if (w[3] === 15) {
      if (!w[12].surface) w[12] = { ...w[12], surface: "compacted" };
      if (!w[5] && !w[6]) [w[5], w[6]] = [1, 30];
    }
    // One or two metres, says the map of three lanes where cars do pass.
    if (w[6] && w[6] < 26) w[6] = 30;
  }
  const pos = new Int32Array(p.length + links.nodes.length + list.nodes.length),
    edges = new Uint32Array(
      e.length + links.edges.length + (3 * list.cuts.length) / 2,
    );
  pos.set(p);
  pos.set(links.nodes, p.length);
  pos.set(list.nodes, p.length + links.nodes.length);
  edges.set(e);
  const node = (v: number) => (v < links.first ? v : v + shift);
  for (let k = 0; k < links.edges.length; k += 3) {
    const [a, b, row] = links.edges.slice(k, k + 3);
    edges.set([node(a), node(b), base + row], e.length + k);
  }
  const first = nodes + links.nodes.length / 2;
  let to = e.length + links.edges.length;
  for (let k = 0; k < list.cuts.length; k += 2, to += 3) {
    const at = 3 * (list.cuts[k] - 1),
      n = first + list.cuts[k + 1];
    edges.set([n, edges[at + 1], edges[at + 2]], to);
    edges[at + 1] = n;
  }
  return [pos, edges];
}

// Edge that keeps the far end of each divided one, by the number of edges
// there were before.
export function tails(count: number, list: Mends = mends) {
  const res = new Map<number, number>(),
    first = count + links.edges.length / 3 + 1;
  for (let k = 0; k < list.cuts.length; k += 2)
    if (!res.has(list.cuts[k])) res.set(list.cuts[k], first + k / 2);
  return res;
}
