import { width, type Network } from "./network.ts";

type Vertex = [number, number, number];
type Plane = (p: Vertex) => number;
export type Volume = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  planes: Plane[];
};

// A box in road coordinates following the deck grade. The five metre lining
// is a rendering assumption, never used to certify a clearance.
export function bore(net: Network, i: number): Volume {
  const { a, b, yaw } = net.segment(i),
    l = net.len(i),
    half = width(net.way(i)) * 0.5 + 0.04;
  const [from, to] = net.decks.get(i)!;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const u: Plane = (p) => (p[0] - a.x) * c + (p[2] - a.z) * s;
  const v: Plane = (p) => (p[2] - a.z) * c - (p[0] - a.x) * s;
  const height: Plane = (p) => p[1] - from - ((to - from) * u(p)) / l;
  return {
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
      (p) => 5.02 - height(p),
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
