import { diazRing } from "./diaz.ts";
import type { Network, Pose } from "./network.ts";

type Merge = {
  way: number;
  remaining: number;
  hold: number;
  distances: Map<number, number>;
};
type Actor = Pose & { edge: number; t: number; v: number };
const setbacks = new Map([
  [158806399, 10.6],
  [820510172, 14.4],
  [1327272328, 11.3],
  [179223597, 11.7],
  [763979020, 16.3],
  [203236851, 15.9],
  [245973130, 33.8],
]);

// Some approaches end almost parallel to the circulating lane, many
// metres beyond the point where the swept front corner first overlaps.
// Look back through the upstream graph, including committed neighbours.
export class DiazMerges {
  private approaches = new Map<number, Merge>();
  constructor(private net: Network) {
    if (!net.diaz.size) return;
    const before = new Map<number, number[]>();
    for (const i of net.near(46405, 11667, 95)) {
      const node = net.to(i);
      before.set(node, [...(before.get(node) ?? []), i]);
    }
    for (const edge of net.diaz.keys()) {
      const way = net.way(edge)[0],
        hold = setbacks.get(way);
      if (!hold) continue;
      const next = net.choices(edge)[0];
      if (!next || net.way(next)[0] === way) continue;
      const distances = new Map<number, number>();
      const visit = (i: number, d: number) => {
        if (i === edge || !net.diaz.has(i) || d > 65 || distances.has(i))
          return;
        distances.set(i, d);
        for (const j of before.get(net.from(i)) ?? [])
          visit(j, d + this.length(i));
      };
      for (const i of before.get(net.to(edge)) ?? []) visit(i, 0);
      // Do not release the approaching driver until the tail has cleared.
      let k = next,
        tail = 0;
      while (k && tail < 9) {
        tail += this.length(k);
        distances.set(k, -tail);
        const options = net.choices(k);
        k = options.find((j) => diazRing.has(net.way(j)[0])) ?? options[0];
      }
      const ramp = (i: number, remaining: number) => {
        if (this.approaches.has(i)) return;
        this.approaches.set(i, { way, remaining, hold, distances });
        if (remaining + this.length(i) < hold + 20)
          for (const j of before.get(net.from(i)) ?? []) {
            if (net.way(j)[0] === way || net.choices(j).length === 1)
              ramp(j, remaining + this.length(i));
          }
      };
      ramp(edge, 0);
    }
  }
  private length(i: number) {
    return this.net.diaz.get(i)?.length ?? this.net.len(i);
  }
  approach(i: number) {
    return this.approaches.get(i);
  }
  gap(a: Actor, merge: Merge, b: Pose, edge: number) {
    const before =
      merge.remaining + (1 - a.t) * this.length(a.edge) - merge.hold;
    if (before < -0.65 || before > 35 || !edge) return Infinity;
    const d = merge.distances.get(edge);
    if (d === undefined) return Infinity;
    const t = "t" in b ? Number(b.t) : this.net.project(b, edge).t;
    const other = this.approaches.get(edge);
    if (
      other &&
      other.way !== merge.way &&
      other.remaining + (1 - t) * this.length(edge) > other.hold + 0.25
    )
      return Infinity;
    const ds = d + (1 - t) * this.length(edge);
    const speed = "v" in b ? Math.max(0, Number(b.v)) : 4;
    if (ds < -8.7 || ds > merge.hold + 8 + speed * 3.6) return Infinity;
    return before + 3.1;
  }
}
