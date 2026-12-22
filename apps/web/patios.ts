import * as T from "three";
import plan from "../../core/patios.json";
import { type Network, type Pose } from "../../core/network.ts";
import { offset } from "../../core/parking.ts";
import type { Batch, V } from "./world.ts";

type Frame = (along: number, right: number, h?: number) => V;

// Continuous, flush surface in the living street. The wheel path is
// deliberately distinct from the OSM centreline and stays off the tree pits.
export function sharedStreet(
  b: Batch,
  frame: Frame,
  d: number,
  end: number,
  cos: number,
  sin: number,
) {
  const { width, offset, trees } = plan.lugo;
  const left = offset - width / 2,
    right = offset + width / 2;
  const strip = (a: number, v: number, h: number, id: number) => {
    const start = b.xyz.length;
    b.quad(
      frame(d, a, h),
      frame(end, a, h),
      frame(end, v, h),
      frame(d, v, h),
      0xaba598,
    );
    b.pavement.add(start, b.xyz.length, id, cos, sin);
  };
  strip(left, right, 0.008, 1);
  for (const side of [-1, 1]) {
    const edge = side < 0 ? left : right;
    const outer = side < 0 ? -3.97 : 6.14;
    strip(edge, outer, 0.012, 2);
    strip(edge, edge + side * 0.096, 0.022, 1);
  }
  for (const [, u, q] of trees) {
    if (u < d || u >= end) continue;
    const slab = (a: number, z: number, r: number, h: number, c: number) => {
      const f = (t: number, s: number) => frame(u + t, q + s, h);
      b.quad(f(a, -r), f(z, -r), f(z, r), f(a, r), c);
    };
    slab(-0.66, 0.66, 0.435, 0.047, 0xc1b59d);
    slab(-0.6, 0.6, 0.4, 0.054, 0x443a31);
    for (let k = -6; k <= 6; k++)
      if (Math.abs(k) > 2)
        slab(k * 0.086, k * 0.086 + 0.035, 0.4, 0.061, 0x555654);
  }
}

export function eastPatios(
  b: Batch,
  net: Network,
  origin: Pose,
  detail: boolean,
) {
  const { boundary, courts } = plan.east;
  const p: Frame = (d, q, h = 0) => {
    const { x, z } = offset(origin, d, -q);
    return [x, net.height(x, z) + h, z];
  };
  const tile = (
    a: number,
    u: number,
    v: number,
    w: number,
    h: number,
    c: number,
  ) => b.quad(p(a, u, h), p(v, u, h), p(v, w, h), p(a, w, h), c);
  // The passages between the three buildings line up with the two
  // existing OSM fences. Tile them in small panels to follow the MDT.
  for (const [a, end] of [
    [47.22, 60.26],
    [94.79, 107.68],
  ]) {
    const count = Math.ceil((end - a) / 1.62);
    for (let i = 0; i < count; i++)
      for (let j = 0; j < 16; j++) {
        const start = a + (i * (end - a)) / count,
          edge = start + (end - a) / count;
        const side = 10.12 + j * 1.57;
        tile(start, side, edge, side + 1.57, 0.097, 0xb98d72);
        tile(start, side, edge, side + 0.044, 0.103, 0xdbae91);
        tile(start, side, start + 0.042, side + 1.57, 0.104, 0xdbae91);
      }
    for (const t of [a + 0.55, end - 0.55]) {
      b.beam(p(t, 10.48, 0.06), p(t, 10.48, 1.98), 0.115, 0xcdab87);
      b.beam(p(t, 10.48, 1.92), p(t, 10.48, 2.08), 0.15, 0xe3d1ba);
    }
  }
  // The central terrace, the path and the two diamond-shaped ends follow
  // the negative space in the eastern garden boundary.
  const apron = (indices: number[], h: number, color: number) => {
    const v = indices.map((k) => new T.Vector2(...boundary[k]));
    for (const tri of T.ShapeUtils.triangulateShape(v, [])) {
      const [a, d, c] = tri.map((i) => v[i]);
      const split = (a: T.Vector2, d: T.Vector2, c: T.Vector2) => {
        const ad = a.distanceToSquared(d),
          dc = d.distanceToSquared(c),
          ca = c.distanceToSquared(a);
        if (Math.max(ad, dc, ca) < 6) {
          b.tri(p(a.x, a.y, h), p(d.x, d.y, h), p(c.x, c.y, h), color);
          return;
        }
        if (dc > ad && dc >= ca) return split(d, c, a);
        if (ca > ad) return split(c, a, d);
        const mid = a.clone().lerp(d, 0.5);
        split(a, mid, c);
        split(mid, d, c);
      };
      split(a, d, c);
    }
  };
  apron([23, 24, 25, 26, 27], 0.086, 0x9ca48c);
  apron([46, 47, 48, 49, 50], 0.086, 0x9ca48c);
  apron(
    [
      12, 13, 14, 15, 16, 17, 18, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 55,
      56,
    ],
    0.09,
    0x95ab94,
  );
  for (const [a, end] of [
    [22.2, 34.4],
    [58.5, 72.5],
    [82.4, 96.65],
    [120.4, 132.7],
  ]) {
    for (let u = a; u < end; u += 1.38) {
      const v = Math.min(end, u + 1.38);
      tile(u, 48.26, v, 50.69, 0.086, 0x98a789);
      tile(u, 48.26, v, 48.36, 0.091, 0xd2c7af);
      tile(u, 50.59, v, 50.69, 0.091, 0xd2c7af);
    }
  }
  apron(
    boundary.map((_, j) => j),
    0.013,
    0x69763e,
  );
  const garden = boundary.map((pt) => new T.Vector2(...pt));
  // Short segments keep the border attached to the ground.
  garden.forEach((v, j) => {
    const end = garden[(j + 1) % garden.length];
    const n = Math.ceil(v.distanceTo(end) / 1.3);
    for (let k = 0; k < n; k++) {
      const a = v.clone().lerp(end, k / n),
        z = v.clone().lerp(end, (k + 1) / n);
      b.beam(p(a.x, a.y, 0.092), p(z.x, z.y, 0.092), 0.053, 0xbeb39a);
    }
  });
  for (const indices of courts) {
    const [a, d, c, e] = indices.map((j) => boundary[j]);
    const f = (u: number, v: number, h = 0.106) => {
      const xy = (j: number) =>
        (1 - v) * (a[j] + u * (d[j] - a[j])) + v * (e[j] + u * (c[j] - e[j]));
      return p(xy(0), xy(1), h);
    };
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 8; j++) {
        const u = i / 16,
          v = j / 8;
        b.quad(
          f(u, v),
          f(u + 1 / 16, v),
          f(u + 1 / 16, v + 1 / 8),
          f(u, v + 1 / 8),
          [0x869b83, 0x869882, 0x8c9d88][(i * 5 + j * 11 + i * j) % 3],
        );
      }
    if (!detail) continue;
    const line = (u: number, v: number, x: number, z: number) => {
      const n = Math.ceil(Math.hypot((u - x) * 24, (v - z) * 12));
      for (let k = 0; k < n; k++) {
        const pt = (j: number) =>
          f(u + ((x - u) * j) / n, v + ((z - v) * j) / n, 0.125);
        b.beam(pt(k), pt(k + 1), 0.027, 0xd0c8b3);
      }
    };
    for (const v of [0.097, 0.903]) {
      line(0.063, v, 0.937, v);
      line(0.063, v, 0.063, 1 - v);
    }
    line(0.937, 0.097, 0.937, 0.903);
    line(0.5, 0.097, 0.5, 0.903);
    for (let j = 0; j < 32; j++) {
      const u = (Math.PI * j) / 16,
        v = (Math.PI * (j + 1)) / 16;
      line(
        0.5 + Math.cos(u) * 0.06,
        0.5 + Math.sin(u) * 0.12,
        0.5 + Math.cos(v) * 0.06,
        0.5 + Math.sin(v) * 0.12,
      );
    }
  }
}
