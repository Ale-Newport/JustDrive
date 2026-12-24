import type { Network } from "../../core/network.ts";
import { face, type Piece, type Portal } from "../../core/levels.ts";
import { lining, type Volume } from "../../core/tunnel.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

// Smooth sides for trenches and embankments. They follow the street, so
// the square grid of the terrain does not leave teeth on them.
export const slopeSink = 0.55;
const concrete = 0x99968c;
export function slopes(
  b: Batch,
  net: Network,
  x0: number,
  z0: number,
  size: number,
  height: (x: number, z: number) => number,
  color: number,
  cuts: Volume[],
) {
  const { levels } = net;
  if (!levels) return;
  // No earth on the road at the mouth of a tunnel.
  const mouths = levels.portals.filter(
      (p) => Math.hypot(p.x - x0 - size / 2, p.z - z0 - size / 2) < size,
    ),
    inFront = (x: number, z: number) =>
      mouths.some((p) => {
        const c = Math.cos(p.yaw),
          s = Math.sin(p.yaw),
          u = (x - p.x) * c + (z - p.z) * s;
        return (
          u > -2.5 &&
          u < 3 &&
          Math.abs((z - p.z) * c - (x - p.x) * s) < p.half - 0.1
        );
      });
  // Earth and walls beside the mouth stay out of the tunnel.
  b.cuts = cuts.length ? cuts : undefined;
  for (const p of levels.within(x0, z0, size)) {
    const top = Math.max(Math.abs(p.from), Math.abs(p.to));
    if (top < (p.walls ? 0.06 : 0.5)) continue;
    const l = Math.sqrt(p.l2);
    if (l < 0.3) continue;
    const ux = p.dx / l,
      uz = p.dz / l,
      reach = Math.min(7, Math.max(1.5, top * 1.1)),
      n = Math.max(1, Math.round(l / 3)),
      rows = 6;
    for (const side of [-1, 1]) {
      if (p.walls & (side > 0 ? 2 : 1)) {
        retaining(b, p, side, height);
        continue;
      }
      const at = (j: number, k: number) => {
        // A short overlap closes the joint at each bend.
        const s = -0.35 + ((l + 0.7) * j) / n,
          q = side * (p.half + 2.2 + ((reach + 0.7) * k) / rows);
        const x = p.x + s * ux - q * uz,
          z = p.z + s * uz + q * ux;
        const v: [number, number, number] = [x, height(x, z) - 0.42, z];
        return { v, on: levels.onSlope(x, z) };
      };
      for (let j = 0; j < n; j++)
        for (let k = 0; k < rows; k++) {
          const c = [at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1)];
          if (!c.some((o) => o.on)) continue;
          if (c.some((o) => inFront(o.v[0], o.v[2]))) continue;
          const [q, r, s, t] = c.map((o) => o.v);
          if (side > 0) b.quad(q, r, s, t, color);
          else b.quad(q, t, s, r, color);
        }
    }
  }
  b.cuts = undefined;
  for (const p of levels.portals)
    if (p.x >= x0 && p.x < x0 + size && p.z >= z0 && p.z < z0 + size)
      headwall(b, net, p, height);
  for (const p of levels.abutments)
    if (p.x >= x0 && p.x < x0 + size && p.z >= z0 && p.z < z0 + size)
      abutment(b, p, height);
}

// Concrete wall that holds the embankment at the end of a bridge.
function abutment(
  b: Batch,
  p: Portal,
  height: (x: number, z: number) => number,
) {
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw),
    side = p.half + 6.5,
    n = 8;
  const at = (u: number, q: number, up: number): V => {
    const x = p.x + u * c - q * s,
      z = p.z + u * s + q * c;
    return [x, height(x, z) + up, z];
  };
  for (let j = 0; j < n; j++) {
    const q = -side + (2 * side * j) / n,
      r = -side + (2 * side * (j + 1)) / n;
    const wall = (o: number) => {
      const foot = at(face + 0.12, o, -0.4),
        top = at(-0.05, o, -0.06);
      return [
        [foot[0], foot[1], foot[2]] as V,
        [foot[0], top[1], foot[2]] as V,
        top,
      ];
    };
    const [a, d] = [wall(q), wall(r)];
    b.quad(a[0], d[0], d[1], a[1], concrete);
    b.quad(a[1], d[1], d[2], a[2], 0xaaa79c);
  }
}

// Concrete front around the mouth of a tunnel.
function headwall(
  b: Batch,
  net: Network,
  p: Portal,
  height: (x: number, z: number) => number,
) {
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw),
    floor = height(p.x, p.z),
    [low, high] = lining(net, p.edge),
    lintel = floor + (p.end ? high : low) - 0.01;
  const at = (u: number, q: number) => {
    const x = p.x + u * c - q * s,
      z = p.z + u * s + q * c;
    return { x, z, y: height(x, z) };
  };
  const v = (o: { x: number; z: number }, y: number): V => [o.x, y, o.z];
  // The front ends where the mouth of the other carriageway begins.
  const wing = (sign: number) => {
    let res = p.half + 3.7;
    for (const o of net.levels!.portals) {
      const u = (o.x - p.x) * c + (o.z - p.z) * s,
        q = sign * ((o.z - p.z) * c - (o.x - p.x) * s);
      if (
        o !== p &&
        Math.abs(u) < 8 &&
        q > p.half &&
        Math.cos(o.yaw - p.yaw) > 0.7
      )
        res = Math.min(res, Math.max(p.half + 0.05, q - o.half));
    }
    return sign * res;
  };
  const stops = [wing(-1), -p.half, -p.half / 3, p.half / 3, p.half, wing(1)];
  for (let j = 1; j < stops.length; j++) {
    const row = [stops[j - 1], stops[j]].map((q) => ({
      front: at(-0.06, q),
      top: Math.max(at(1.1, q).y, lintel + 0.26) + 0.22,
      rear: at(3.4, q),
    }));
    const [a, d] = row,
      open = j > 1 && j < stops.length - 1;
    b.quad(
      v(a.front, open ? lintel : floor - 0.6),
      v(d.front, open ? lintel : floor - 0.6),
      v(d.front, d.top),
      v(a.front, a.top),
      concrete,
    );
    b.quad(
      v(a.front, a.top),
      v(d.front, d.top),
      v(d.rear, d.rear.y - 0.07),
      v(a.rear, a.rear.y - 0.07),
      0xaaa79c,
    );
    const rail = (o: (typeof row)[0], h: number): V => [
      o.front.x + 0.2 * c,
      o.top + h,
      o.front.z + 0.2 * s,
    ];
    for (const h of [0.5, 0.95])
      member(b, rail(a, h), rail(d, h), 0.05, 0.05, 0x5f6d70);
    member(b, rail(a, -0.02), rail(a, 0.97), 0.06, 0.06, 0x5f6d70);
  }
}

// Concrete wall of an underpass, with its coping and a railing.
function retaining(
  b: Batch,
  p: Piece,
  side: number,
  height: (x: number, z: number) => number,
) {
  const l = Math.sqrt(p.l2),
    ux = p.dx / l,
    uz = p.dz / l,
    foot = p.half + p.ledge,
    n = Math.max(1, Math.round(l / 2.5));
  const at = (s: number, q: number) => {
    const x = p.x + s * ux - side * q * uz,
      z = p.z + s * uz + side * q * ux;
    return { x, z, y: height(x, z) };
  };
  const rows = Array.from({ length: n + 1 }, (_, j) => {
    // Neighbouring pieces overlap a little at each bend.
    const s = -0.12 + ((l + 0.24) * j) / n;
    return {
      edge: at(s, p.half - 0.05),
      low: at(s, foot - 0.05),
      high: at(s, foot + face + 0.1),
      back: at(s, foot + face + 2.9),
    };
  });
  for (let j = 0; j < n; j++) {
    const a = rows[j],
      c = rows[j + 1],
      drop = Math.min(a.high.y - a.low.y, c.high.y - c.low.y);
    // Another street at the same height joins here.
    if (drop < 0.12) continue;
    const v = (o: { x: number; z: number }, y: number): V => [o.x, y, o.z];
    const cope = drop > 0.7 ? 0.16 : -0.05;
    b.quad(
      v(a.low, a.low.y - 0.5),
      v(c.low, c.low.y - 0.5),
      v(c.low, c.high.y + cope),
      v(a.low, a.high.y + cope),
      concrete,
    );
    if (p.ledge < 1)
      b.quad(
        v(a.edge, a.edge.y - 0.02),
        v(c.edge, c.edge.y - 0.02),
        v(c.low, c.low.y + 0.04),
        v(a.low, a.low.y + 0.04),
        0x8b8980,
      );
    // Horizontal joint of the formwork.
    if (drop > 2.4)
      for (let h = 1.6; h < drop - 0.4; h += 1.6)
        member(
          b,
          v(a.low, a.low.y + h),
          v(c.low, c.low.y + h),
          0.03,
          0.05,
          0x77756d,
        );
    b.quad(
      v(a.low, a.high.y + cope),
      v(c.low, c.high.y + cope),
      v(c.high, c.high.y + cope),
      v(a.high, a.high.y + cope),
      0xaaa79c,
    );
    b.quad(
      v(a.high, a.high.y + cope),
      v(c.high, c.high.y + cope),
      v(c.high, c.high.y - 0.08),
      v(a.high, a.high.y - 0.08),
      concrete,
    );
    b.quad(
      v(a.high, a.high.y - 0.07),
      v(c.high, c.high.y - 0.07),
      v(c.back, c.back.y - 0.07),
      v(a.back, a.back.y - 0.07),
      0x9a968b,
    );
    if (drop < 0.9) continue;
    const mid = (o: (typeof rows)[0], h: number): V => [
      (o.low.x + o.high.x) / 2,
      o.high.y + cope + h,
      (o.low.z + o.high.z) / 2,
    ];
    for (const h of [0.5, 0.95])
      member(b, mid(a, h), mid(c, h), 0.05, 0.05, 0x5f6d70);
    member(b, mid(a, -0.02), mid(a, 0.97), 0.06, 0.06, 0x5f6d70);
  }
}
