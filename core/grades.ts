import data from "./grades.json";
import joins from "./joints.json";
import type { Network } from "./network.ts";

// The terrain model knows nothing about the works of a road. Where the road
// would climb more than its class allows, tools/grades.mjs moves it the least
// possible, in a cutting or on an embankment. Where that takes many metres of
// fill there is a bridge missing on the map.
export type Grades = ReadonlyMap<number, Float32Array>;

const bytes = (s: string) =>
  Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
// Metres between the stations where the height of a street is corrected.
export const station = 6;
export const stations = (length: number) =>
  Math.max(1, Math.ceil(length / station));

// Metres to add at the stations of each edge in one of the lists.
function unpack(
  net: Network,
  list: { total: number; steps: string; cm: string },
) {
  const res = new Map<number, Float32Array>();
  if (net.edges.length / 3 !== list.total) return res;
  const steps = new Uint16Array(bytes(list.steps)),
    cm = new Int16Array(bytes(list.cm));
  let i = 0,
    k = 0;
  for (const step of steps) {
    i += step;
    // A step longer than 16 bits takes several entries.
    if (step === 65535) continue;
    const n = stations(net.len(i)) + 1;
    res.set(
      i,
      Float32Array.from(cm.subarray(k, k + n), (v) => v / 100),
    );
    k += n;
  }
  return res;
}
const cache = new WeakMap<Network, Grades>();
export function grades(net: Network): Grades {
  let res = cache.get(net);
  if (!res) cache.set(net, (res = unpack(net, data)));
  return res;
}
// Where a street joins a more important one it takes the height of that road,
// with the ramps of the bridges already in place. From tools/joints.mjs.
export const joints = (net: Network): Grades => unpack(net, joins);

// Streets that lie on uneven ground without any correction. They keep a smooth
// profile of their own instead of every step of the terrain model.
const firm = new WeakMap<Network, ReadonlySet<number>>();
export function held(net: Network) {
  let res = firm.get(net);
  if (!res) {
    let i = 0;
    const list = new Set<number>();
    if (net.edges.length / 3 === data.total)
      for (const step of new Uint16Array(bytes(data.firm))) {
        i += step;
        if (step !== 65535) list.add(i);
      }
    firm.set(net, (res = list));
  }
  return res;
}

// Give the missing bridges a copy of their road that says so. The tunnels
// without any ground above them become ordinary streets the same way, and
// those that the map begins under the road above become a little longer.
export function bridge(
  net: Network,
  list: readonly number[] = data.viaducts,
  open: readonly number[] = data.open,
  roofs: readonly number[] = data.roofs,
) {
  // The stored lists belong to one version of the network.
  if (list === data.viaducts && net.edges.length / 3 !== data.total) return;
  const { roads } = net.data;
  const change = (edges: readonly number[], structure: number) => {
    const copies = new Map<number, number>();
    for (const i of edges) {
      const k = (i - 1) * 3 + 2,
        way = net.edges[k];
      if (roads[way][8] === structure) continue;
      let copy = copies.get(way);
      if (copy === undefined) {
        const row = [...roads[way]] as (typeof roads)[number];
        row[8] = structure;
        copies.set(way, (copy = roads.push(row) - 1));
      }
      net.edges[k] = copy;
    }
  };
  change(list, 1);
  change(open, 0);
  change(roofs, -1);
}
