import { gunzipSync } from "fflate";
import { exits } from "./exits.ts";
import {
  angle,
  clamp,
  distance,
  fetchWorld,
  lanes,
  restricted,
  rng,
  width,
  type Network,
} from "./network.ts";

// Every simulated car owns one closed circuit on the island. The circuits
// are planned once with `node --import tsx tools/loops.mjs` and stored as
// the branch taken at each junction.
const header = 18;
const grid = 4;
const version = 1;
// Demand per kilometre by class of road, relative to a tertiary road. These
// shares are assumptions. There are no traffic counts behind them.
const demand = [2.2, 2, 1.6, 1.3, 1, 0.35, 0.6, 0.3, 0, 0, 0, 0, 0, 0, 0, 0];
export const carsPerKilometre = 4;
// Metres to travel away from the start before planning the way back.
const reach = [9000, 6000, 3600, 3000, 2200, 1800, 1100, 700];

export const driverPace = (net: Network, i: number) => {
  const r = net.way(i);
  return Math.min(23, (r[7] || (r[3] <= 2 ? 70 : 30)) / 3.6);
};
const turn = (net: Network, i: number, j: number) =>
  Math.abs(angle(net.segment(j).yaw - net.segment(i).yaw));

// Two cars cannot pass each other here, and the traffic does not reverse to
// a wider place. The widths are the free road between kerbs or parked cars.
export const passable = 4.8;
const narrow = (net: Network, i: number) => {
  const r = net.way(i);
  return !r[4] && (lanes(r) < 2 || width(r) < passable);
};

export class Planner {
  private cost: Float64Array;
  private prior: Int32Array;
  private seen: Int32Array;
  private stamp = 0;
  private net: Network;
  constructor(net: Network) {
    this.net = net;
    const n = (net.edges.length / 3) * 2 + 2;
    this.cost = new Float64Array(n);
    this.prior = new Int32Array(n);
    this.seen = new Int32Array(n);
  }
  // Branches without a near reversal, if there is any other way on.
  branches(i: number) {
    return exits(this.net, i).filter(
      (j) => turn(this.net, i, j) < 2.45 && !narrow(this.net, j),
    );
  }
  wants(i: number) {
    const { net } = this;
    if (!net.way(i)) return 0;
    const rate = demand[net.way(i)[3]] ?? 0;
    return net.way(i)[9] ||
      net.len(i) < 14 ||
      narrow(net, i) ||
      restricted(net.way(i))
      ? 0
      : (rate * carsPerKilometre * net.len(i)) / 1000;
  }
  loop(start: number, random: () => number) {
    const { net } = this;
    const away = reach[net.way(start)[3]] ?? 1500;
    const path = [start],
      used = new Set(path);
    let metres = 0;
    const goal = away * (0.55 + 0.9 * random());
    while (metres < goal) {
      const i = path.at(-1)!;
      let best = Infinity,
        next = 0;
      for (const j of this.branches(i)) {
        const r = net.way(j);
        if (used.has(j) || used.has(-j)) continue;
        const score =
          random() +
          turn(net, i, j) * 0.3 +
          (r[3] === 8 || r[3] === 15 ? 2.4 : 0) +
          (restricted(r) ? 8 : 0) +
          0.16 * clamp(r[3] - net.way(start)[3], 0, 6);
        if (score < best) {
          best = score;
          next = j;
        }
      }
      if (!next) break;
      path.push(next);
      used.add(next);
      metres += net.len(next);
    }
    if (path.length < 2) return;
    const back = this.back(path.at(-1)!, start, used, metres);
    if (!back) return;
    const all = [...path, ...back];
    return new Set(all).size === all.length ? all : undefined;
  }
  private back(from: number, goal: number, used: Set<number>, metres: number) {
    const { net, cost, prior, seen } = this;
    const id = (i: number) => Math.abs(i) * 2 + Number(i < 0);
    const stamp = ++this.stamp,
      target = net.node(net.from(goal)),
      queue = new Queue();
    seen[id(from)] = stamp;
    cost[id(from)] = 0;
    prior[id(from)] = 0;
    queue.push(from, 0);
    for (let n = 0; queue.size && n < 60000; n++) {
      const i = queue.pop();
      const c = cost[id(i)];
      for (const j of this.branches(i)) {
        if (j === goal) {
          const path = [];
          for (let k = i; k !== from; k = prior[id(k)]) path.push(k);
          return path.reverse();
        }
        if (used.has(j)) continue;
        const r = net.way(j);
        const step =
          c +
          (net.len(j) / driverPace(net, j)) *
            (used.has(-j) ? 4 : 1) *
            (restricted(r) ? 12 : r[3] === 8 || r[3] === 15 ? 4 : 1) +
          turn(net, i, j) * 2;
        const k = id(j);
        if (seen[k] === stamp && cost[k] <= step) continue;
        seen[k] = stamp;
        cost[k] = step;
        prior[k] = i;
        const left = distance(net.node(net.to(j)), target);
        if (left > 2.5 * metres + 2500) continue;
        queue.push(j, step + left / 23);
      }
    }
  }
}
class Queue {
  private ids: number[] = [];
  private keys: number[] = [];
  get size() {
    return this.ids.length;
  }
  push(i: number, f: number) {
    const { ids, keys } = this;
    let k = ids.length;
    while (k && keys[(k - 1) >> 1] > f) {
      ids[k] = ids[(k - 1) >> 1];
      keys[k] = keys[(k - 1) >> 1];
      k = (k - 1) >> 1;
    }
    ids[k] = i;
    keys[k] = f;
  }
  pop() {
    const { ids, keys } = this;
    const top = ids[0],
      i = ids.pop()!,
      f = keys.pop()!,
      n = ids.length;
    if (n) {
      let k = 0;
      for (let j = 1; j < n; j = 2 * k + 1) {
        if (j + 1 < n && keys[j + 1] < keys[j]) j++;
        if (keys[j] >= f) break;
        ids[k] = ids[j];
        keys[k] = keys[j];
        k = j;
      }
      ids[k] = i;
      keys[k] = f;
    }
    return top;
  }
}

const bits = (n: number) => (n < 2 ? 0 : 32 - Math.clz32(n - 1));
// Loops are stored in a shuffled order. A lower density takes a prefix.
export function encode(net: Network, loops: number[][]) {
  const table = new DataView(new ArrayBuffer(12 + loops.length * header)),
    data: number[] = [];
  table.setUint32(0, version);
  table.setUint32(4, loops.length);
  table.setUint32(8, net.edges.length);
  let cursor = 0;
  const write = (value: number, size: number) => {
    for (let k = 0; k < size; k++, cursor++)
      data[cursor >> 3] =
        (data[cursor >> 3] ?? 0) | (((value >> k) & 1) << (cursor & 7));
  };
  loops.forEach((loop, n) => {
    const box = [Infinity, Infinity, -Infinity, -Infinity],
      at = 12 + n * header;
    table.setInt32(at, loop[0]);
    table.setUint16(at + 4, loop.length);
    table.setUint32(at + 14, cursor);
    loop.forEach((i, k) => {
      const p = net.node(net.to(i));
      box[0] = Math.min(box[0], p.x);
      box[1] = Math.min(box[1], p.z);
      box[2] = Math.max(box[2], p.x);
      box[3] = Math.max(box[3], p.z);
      if (k + 1 === loop.length) return;
      const list = exits(net, i);
      write(list.indexOf(loop[k + 1]), bits(list.length));
    });
    box.forEach((v, k) =>
      table.setUint16(
        at + 6 + 2 * k,
        clamp(k < 2 ? Math.floor(v / grid) : Math.ceil(v / grid), 0, 65535),
      ),
    );
  });
  const out = new Uint8Array(table.byteLength + data.length);
  out.set(new Uint8Array(table.buffer));
  out.set(data, table.byteLength);
  return out;
}
export class Loops {
  readonly count: number;
  private table: DataView;
  private data: Uint8Array;
  private net: Network;
  constructor(net: Network, file: Uint8Array) {
    this.net = net;
    this.table = new DataView(file.buffer, file.byteOffset, file.byteLength);
    this.count = this.table.getUint32(4);
    if (
      this.table.getUint32(0) !== version ||
      this.table.getUint32(8) !== net.edges.length
    )
      throw Error("Recorridos de otra edición del mapa");
    this.data = file.subarray(12 + this.count * header);
  }
  // Distance from a point to the box around the whole circuit.
  away(n: number, x: number, z: number) {
    const at = 12 + n * header + 6,
      v = (k: number) => this.table.getUint16(at + 2 * k) * grid;
    return Math.hypot(
      Math.max(0, v(0) - x, x - v(2)),
      Math.max(0, v(1) - z, z - v(3)),
    );
  }
  // Cheap rejection for the entire island. Only evaluate the circular
  // boundary in a corner of the box, with the original strict comparison.
  within(n: number, x: number, z: number, radius: number) {
    const at = 12 + n * header + 6,
      t = this.table;
    const dx = Math.max(
      0,
      t.getUint16(at) * grid - x,
      x - t.getUint16(at + 4) * grid,
    );
    if (dx >= radius) return false;
    const dz = Math.max(
      0,
      t.getUint16(at + 2) * grid - z,
      z - t.getUint16(at + 6) * grid,
    );
    return dz < radius && (!dx || !dz || Math.hypot(dx, dz) < radius);
  }
  edges(n: number) {
    const at = 12 + n * header,
      res = [this.table.getInt32(at)],
      length = this.table.getUint16(at + 4);
    let cursor = this.table.getUint32(at + 14);
    while (res.length < length) {
      const list = exits(this.net, res.at(-1)!);
      let value = 0;
      for (let k = 0; k < bits(list.length); k++, cursor++)
        value |= ((this.data[cursor >> 3] >> (cursor & 7)) & 1) << k;
      const next = list[value];
      if (!next) throw Error("Recorrido " + n + " interrumpido");
      res.push(next);
    }
    return res;
  }
}
let stored: { net: Network; loops?: Loops } | undefined;
// Read the circuits once. The map can be driven without them.
export async function loadLoops(net: Network) {
  if (stored?.net !== net) {
    stored = { net };
    try {
      const data = await fetchWorld("fleet/loops.bin");
      stored.loops = new Loops(net, gunzipSync(new Uint8Array(data)));
    } catch (error) {
      console.warn("Tráfico sin recorridos guardados", error);
    }
  }
  return stored.loops;
}
export const loopSeed = (i: number) => rng(Math.imul(i, 7919) + 104729);
