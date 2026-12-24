import { clamp, width, type Network } from "./network.ts";

type Vertex = [number, number, number];
type Plane = (p: Vertex) => number;
export type Volume = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  planes: Plane[];
  // Ground that closes the mouth of an excavated tunnel. Nobody drives over
  // it, so it is not drawn from above either.
  blocks?: (poly: Vertex[]) => boolean;
};

// Height of the ceiling at both ends of a tunnel edge. It is lower where the
// street above leaves less room, so the lining never sticks out of the ground.
export const ceiling = 5;
const lowest = 3.6;
export function lining(net: Network, i: number): [number, number] {
  const { levels } = net;
  if (!levels?.tunnels.has(i)) return [ceiling, ceiling];
  const room = (j: number) => {
    const { a, yaw } = net.segment(j),
      [from, to] = net.decks.get(j)!,
      l = net.len(j),
      half = width(net.way(j)) / 2,
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      n = Math.max(1, Math.ceil(l / 2));
    let res = ceiling;
    for (let k = 0; k <= n; k++)
      for (const q of [-half, 0, half]) {
        const u = (k * l) / n,
          x = a.x + u * c - q * s,
          z = a.z + u * s + q * c;
        // The headwall covers the first metres.
        if (levels.portals.some((p) => Math.hypot(p.x - x, p.z - z) < 5))
          continue;
        const h = net.height(x, z) - from - ((to - from) * k) / n - 0.6;
        if (h >= lowest) res = Math.min(res, h);
      }
    return res;
  };
  const own = room(i);
  return [net.from(i), net.to(i)].map((v) =>
    levels
      .around(v)
      .map(Math.abs)
      .filter((j) => j !== i && levels.tunnels.has(j))
      .reduce((h, j) => Math.min(h, room(j)), own),
  ) as [number, number];
}

// A box in road coordinates following the deck grade. The lining is a
// rendering assumption, never used to certify a clearance.
export function bore(net: Network, i: number): Volume {
  const { a, b, yaw } = net.segment(i),
    l = net.len(i),
    half = width(net.way(i)) * 0.5 + 0.04;
  const [from, to] = net.decks.get(i)!,
    [low, high] = lining(net, i);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const u: Plane = (p) => (p[0] - a.x) * c + (p[2] - a.z) * s;
  const v: Plane = (p) => (p[2] - a.z) * c - (p[0] - a.x) * s;
  const height: Plane = (p) => p[1] - from - ((to - from) * u(p)) / l;
  const portals = net.levels?.tunnels.has(i)
    ? net.levels.portals.filter(
        (p) =>
          Math.min(
            Math.hypot(p.x - a.x, p.z - a.z),
            Math.hypot(p.x - b.x, p.z - b.z),
          ) < 6,
      )
    : [];
  return {
    blocks: portals.length
      ? (poly) =>
          poly.some((p) => height(p) < Math.min(low, high) - 1.2) &&
          poly.some((p) =>
            portals.some((q) => Math.hypot(q.x - p[0], q.z - p[2]) < 6),
          )
      : undefined,
    minX: Math.min(a.x, b.x) - half - 1,
    maxX: Math.max(a.x, b.x) + half + 1,
    minZ: Math.min(a.z, b.z) - half - 1,
    maxZ: Math.max(a.z, b.z) + half + 1,
    planes: [
      (p) => u(p) + 0.48,
      (p) => l + 0.48 - u(p),
      (p) => half - v(p),
      (p) => half + v(p),
      (p) => height(p) + 0.035,
      (p) => low + (high - low) * clamp(u(p) / l, 0, 1) + 0.02 - height(p),
    ],
  };
}

// Clip a convex polygon by the complement of a convex solid. Retain every
// exterior piece as soon as it leaves a half-space, so nothing is drawn twice.
export function outside(
  poly: Vertex[],
  cut: Volume,
  contained?: Vertex[][],
): Vertex[][] {
  if (cut.planes.some((distance) => poly.every((p) => distance(p) < 0)))
    return [poly];
  const result: Vertex[][] = [];
  let rest = poly;
  for (const distance of cut.planes) {
    const signed = rest.map(distance);
    if (signed.every((d) => d >= 0)) continue;
    if (signed.every((d) => d <= 0)) {
      result.push(rest);
      return result;
    }
    const inside: Vertex[] = [],
      out: Vertex[] = [];
    for (let i = 0; i < rest.length; i++) {
      const j = (i + 1) % rest.length;
      const a = rest[i],
        b = rest[j];
      if (signed[i] >= 0) inside.push(a);
      if (signed[i] <= 0) out.push(a);
      if (signed[i] * signed[j] < 0) {
        const t = signed[i] / (signed[i] - signed[j]);
        const point: Vertex = [
          a[0] + t * (b[0] - a[0]),
          a[1] + t * (b[1] - a[1]),
          a[2] + t * (b[2] - a[2]),
        ];
        inside.push(point);
        out.push(point);
      }
    }
    if (out.length >= 3) result.push(out);
    rest = inside;
    if (rest.length < 3) break;
  }
  if (rest.length >= 3) contained?.push(rest);
  return result;
}
