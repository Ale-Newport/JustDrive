import type { Portal } from "./levels.ts";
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

// Height of the roadway, some metres along an edge and to its right.
export function floor(net: Network, i: number, s: number, q = 0) {
  const { a, yaw } = net.segment(i),
    c = Math.cos(yaw),
    d = Math.sin(yaw);
  return net.roadHeight({ x: a.x + s * c - q * d, z: a.z + s * d + q * c }, i);
}
// Height of the ceiling at both ends of a tunnel edge. It is lower where the
// street above leaves less room, so the lining never sticks out of the ground.
export const ceiling = 5;
const lowest = 3.6;
export function lining(net: Network, i: number): [number, number] {
  const { levels } = net;
  if (!levels?.tunnels.has(i)) return [ceiling, ceiling];
  const room = (j: number) => {
    const { a, yaw } = net.segment(j),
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
        const h = net.height(x, z) - floor(net, j, u, q) - 0.6;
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

// Metres of ground over the roadway on both sides and in the middle.
export function earth(net: Network, i: number, s: number) {
  const { a, yaw } = net.segment(i),
    side = width(net.way(i)) / 2 + 0.4,
    c = Math.cos(yaw),
    d = Math.sin(yaw);
  return [-side, 0, side].map(
    (q) =>
      net.height(a.x + s * c - q * d, a.z + s * d + q * c) -
      floor(net, i, s, q),
  );
}
// The terrain is drawn half a metre below its own height near the roads. The
// ceiling must stay under it.
export function covered(
  net: Network,
  i: number,
  s: number,
  [low, high] = lining(net, i),
) {
  const t = clamp(s / Math.max(0.1, net.len(i)), 0, 1);
  return Math.min(...earth(net, i, s)) > low + (high - low) * t + 0.5;
}
// Mouth with ground over the first metres of the tunnel. The others are only
// the end of a cutting.
export function closed(net: Network, p: Portal) {
  const l = net.len(p.edge),
    s = Math.min(9, 0.9 * l);
  return covered(net, p.edge, p.end ? l - s : s);
}

// Boxes in road coordinates that follow the roadway, one for each piece of a
// curve. The lining is a rendering assumption, never used to certify a
// clearance.
export function bore(net: Network, i: number): Volume[] {
  const { a, b, yaw } = net.segment(i),
    l = net.len(i),
    half = width(net.way(i)) * 0.5 + 0.04,
    [low, high] = lining(net, i);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const u: Plane = (p) => (p[0] - a.x) * c + (p[2] - a.z) * s;
  const v: Plane = (p) => (p[2] - a.z) * c - (p[0] - a.x) * s;
  const portals = net.levels?.tunnels.has(i)
    ? net.levels.portals.filter(
        (p) =>
          Math.min(
            Math.hypot(p.x - a.x, p.z - a.z),
            Math.hypot(p.x - b.x, p.z - b.z),
          ) < 6,
      )
    : [];
  // As few as keep each one within 3 cm of the roadway.
  const at = (d: number) => floor(net, i, d);
  let n = 1;
  for (const most = Math.max(1, Math.ceil(l / 4)); n < most; n++) {
    let off = 0;
    for (let k = 0; k < n; k++)
      for (const t of [0.25, 0.5, 0.75]) {
        const [f, g] = [at((k * l) / n), at(((k + 1) * l) / n)];
        off = Math.max(off, Math.abs(at(((k + t) * l) / n) - f - (g - f) * t));
      }
    if (off < 0.03) break;
  }
  return Array.from({ length: n }, (_, k) => {
    const start = (k * l) / n,
      end = ((k + 1) * l) / n,
      mid = (start + end) / 2,
      from = at(start),
      grade = (at(end) - from) / Math.max(0.01, end - start),
      lean = (floor(net, i, mid, half) - floor(net, i, mid, -half)) / 2 / half,
      height: Plane = (p) => p[1] - from - grade * (u(p) - start) - lean * v(p),
      // Metres that the box goes on beyond the ends of the edge.
      before = k ? 0 : 0.48,
      after = k < n - 1 ? 0 : 0.48,
      xs = [start - before, end + after].map((d) => a.x + d * c),
      zs = [start - before, end + after].map((d) => a.z + d * s);
    return {
      blocks: portals.length
        ? (poly) =>
            poly.some((p) => height(p) < Math.min(low, high) - 1.2) &&
            poly.some((p) =>
              portals.some((q) => Math.hypot(q.x - p[0], q.z - p[2]) < 6),
            )
        : undefined,
      minX: Math.min(...xs) - half - 1,
      maxX: Math.max(...xs) + half + 1,
      minZ: Math.min(...zs) - half - 1,
      maxZ: Math.max(...zs) + half + 1,
      planes: [
        (p) => u(p) - start + before,
        (p) => end + after - u(p),
        (p) => half - v(p),
        (p) => half + v(p),
        (p) => height(p) + 0.035,
        (p) => low + (high - low) * clamp(u(p) / l, 0, 1) + 0.02 - height(p),
      ],
    };
  });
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
