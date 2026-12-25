import { distance, width, type Network, type Point } from "./network.ts";
import { bayWidth, type StreetField } from "./pavements.ts";

// Lamps of the streets where the map has none. They follow the whole street
// at an even distance, however it is cut into edges. An estimate.
export const lampSpacing = 30;
export type StreetLamp = {
  x: number;
  z: number;
  // Metres along the edge, side of it and metres from its axis.
  d: number;
  side: 1 | -1;
  q: number;
};

// Metres of the same street before an edge, and in total.
const runs = new WeakMap<Network, Map<number, [number, number]>>();
export function run(net: Network, i: number): [number, number] {
  let known = runs.get(net);
  if (!known) runs.set(net, (known = new Map()));
  const res = known.get(i);
  if (res) return res;
  const way = net.way(i)[0],
    follows = (j: number) =>
      j > 1 && net.way(j - 1)[0] === way && net.to(j - 1) === net.from(j);
  let first = i;
  while (follows(first)) first--;
  const list = [first],
    count = net.edges.length / 3 - 1;
  while (list.at(-1)! < count && follows(list.at(-1)! + 1))
    list.push(list.at(-1)! + 1);
  const total = list.reduce((s, j) => s + net.len(j), 0);
  let before = 0;
  for (const j of list) {
    known.set(j, [before, total]);
    before += net.len(j);
  }
  return known.get(i)!;
}

export function lampStations(net: Network, i: number) {
  const [before, total] = run(net, i),
    l = net.len(i);
  if (total < 14) return [];
  const step = total / Math.max(1, Math.round(total / lampSpacing)),
    res: number[] = [];
  for (
    let s = (Math.ceil(before / step - 0.5) + 0.5) * step;
    s < before + l;
    s += step
  )
    res.push(s - before);
  return res;
}

export function streetLamps(
  net: Network,
  field: StreetField,
  i: number,
  // Lamps that the map does have.
  mapped: readonly Point[] = [],
) {
  const { a, yaw } = net.segment(i),
    l = net.len(i),
    half = width(net.way(i)) / 2,
    cos = Math.cos(yaw),
    sin = Math.sin(yaw),
    res: StreetLamp[] = [];
  for (const s of lampStations(net, i)) {
    const find = () => {
      // Next to the kerb, or to that of the parked cars. Clear of crossings
      // and corners, and on the other side if there is no pavement here.
      for (const side of [1, -1] as const)
        for (const shift of [0, 4, -4, 8, -8]) {
          const d = s + shift;
          if (d < 0 || d > l) continue;
          for (const out of [0.6, 0.6 + bayWidth]) {
            const q = side * (half + out),
              x = a.x + d * cos - q * sin,
              z = a.z + d * sin + q * cos;
            if (field.onPavement(x, z, 0.4) && field.sample(x, z).u > 3)
              return { x, z, d, side, q };
          }
        }
    };
    const lamp = find();
    if (lamp && mapped.every((m) => distance(m, lamp) > 0.7 * lampSpacing))
      res.push(lamp);
  }
  return res;
}
