import { width, type Network } from "./network.ts";

// Two carriageways that touch and run at different heights are held apart by
// a low wall. It belongs to the upper one.
export type Ledge = {
  // Metres along the edge, and its side: 1 to the right.
  from: number;
  to: number;
  side: number;
  // Free width between both carriageways, and height of the upper one over
  // the lower one, at both ends.
  gap: number;
  ends: [number, number];
  drop: [number, number];
};
export const ledgeStep = 0.3;
const piece = 1.5,
  reach = 1.4;

const plain = (net: Network, i: number) => {
  const r = net.way(i);
  return !r[8] && r[3] < 14 && r[3] !== 8 && !net.levels?.spans.has(i);
};
export function ledges(net: Network, i: number): Ledge[] {
  const l = net.len(i);
  if (l < piece || !plain(net, i)) return [];
  const { a, yaw } = net.segment(i),
    [cos, sin] = [Math.cos(yaw), Math.sin(yaw)],
    half = width(net.way(i)) / 2,
    around = [
      ...net.near(
        a.x + (cos * l) / 2,
        a.z + (sin * l) / 2,
        l / 2 + half + reach,
      ),
    ].filter((j) => j !== i && net.len(j) > 0.5 && plain(net, j)),
    parallel = (j: number) =>
      Math.abs(Math.cos(net.segment(j).yaw - yaw)) > 0.94,
    others = around.filter(parallel),
    // Streets that cross from one carriageway to the other.
    across = around.filter((j) => !parallel(j));
  if (!others.length) return [];
  // The lower carriageway beside a point of the edge.
  const beside = (d: number, side: number) => {
    let best: { gap: number; drop: number } | undefined;
    const x = a.x + cos * d,
      z = a.z + sin * d;
    for (const j of others) {
      const o = net.segment(j),
        n = net.len(j),
        [dx, dz] = [(o.b.x - o.a.x) / n, (o.b.z - o.a.z) / n],
        t = (x - o.a.x) * dx + (z - o.a.z) * dz;
      if (t < 0 || t > n) continue;
      const foot = { x: o.a.x + dx * t, z: o.a.z + dz * t },
        q = (foot.z - z) * cos - (foot.x - x) * sin,
        other = width(net.way(j)) / 2,
        gap = Math.abs(q) - half - other;
      if (Math.sign(q) !== side || gap > reach || gap < -0.5) continue;
      const at = (out: number, k: number) =>
        net.roadHeight({ x: x - sin * side * out, z: z + cos * side * out }, k);
      const drop = at(half - 0.3, i) - at(half + gap + 0.3, j);
      if (!best || gap < best.gap) best = { gap, drop };
    }
    if (!best) return undefined;
    const out = side * (half + best.gap / 2),
      p = { x: x - sin * out, z: z + cos * out };
    return across.some((j) => net.project(p, j).d < width(net.way(j)) / 2 + 0.4)
      ? undefined
      : best;
  };
  const res: Ledge[] = [],
    parts = Math.max(1, Math.round(l / piece)),
    size = l / parts;
  for (const side of [-1, 1]) {
    let last = beside(0.01, side);
    for (let k = 0; k < parts; k++) {
      const next = beside(k + 1 < parts ? (k + 1) * size : l - 0.01, side);
      if (
        last &&
        next &&
        Math.min(last.drop, next.drop) > 0 &&
        Math.max(last.drop, next.drop) > ledgeStep &&
        Math.max(last.drop, next.drop) < 4
      )
        res.push({
          from: k * size,
          to: (k + 1) * size,
          side,
          gap: (last.gap + next.gap) / 2,
          ends: [last.gap, next.gap],
          drop: [last.drop, next.drop],
        });
      last = next;
    }
  }
  return res;
}

// Height of the asphalt that fills the slit between carriageways. Beside a
// ledge it stays with the lower one, under the wall.
export function slitHeight(net: Network, x: number, z: number, h: number) {
  let low = h;
  for (const j of net.near(x, z, 1)) {
    if (
      !plain(net, j) ||
      net.project({ x, z }, j).d > width(net.way(j)) / 2 + 0.5
    )
      continue;
    low = Math.min(low, net.roadHeight({ x, z }, j));
  }
  return h - low > ledgeStep && h - low < 4 ? low : h;
}
