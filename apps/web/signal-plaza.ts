import {
  at,
  plan,
  central,
  feloEast,
  feloWest,
  escaleritasEast,
  escaleritasWest,
  signalMarks,
  type Site,
} from "../../core/lights.ts";
import type { Network } from "../../core/network.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

export function signalPlaza(b: Batch, props: Batch, net: Network, s: Site) {
  const f = (u: number, q: number, h: number): V => {
    const { x, z } = at(u, q, s);
    return [x, net.height(x, z) + h, z];
  };
  function tile(
    a: number,
    bottom: number,
    q: number,
    r: number,
    h: number,
    color: number,
  ) {
    for (let u = a; u < bottom - 1e-5; u += 1.3) {
      const v = Math.min(bottom, u + 1.3);
      b.quad(f(u, q, h), f(u, r, h), f(v, r, h), f(v, q, h), color);
    }
  }
  for (const m of signalMarks(s))
    tile(m.lo, m.hi, m.left, m.right, 0.046, 0xf2f0de);
  if (s === feloWest) promenade(b, net);
  if (s !== central) return;
  // Follow the surveyed outside edge. Subdivide on the slope, including
  // the level break at the gate. The inner edge meets the city sidewalk.
  let [a, q] = plan.boundary[1];
  for (const [end, r] of [...plan.boundary.slice(2), plan.boundary[0]]) {
    for (let u = a; u < end - 0.001; u += 1.1) {
      const v = Math.min(end, u + 1.1);
      const side = (d: number) => q + ((r - q) * (d - a)) / (end - a);
      for (let j = 0; j < 6; j++) {
        const p = (d: number, k: number) =>
          f(d, 9.52 + ((side(d) - 9.52) * k) / 6, 0.155);
        b.quad(p(u, j), p(u, j + 1), p(v, j + 1), p(v, j), 0x889194);
      }
      member(
        props,
        f(u, side(u), 0.078),
        f(v, side(v), 0.078),
        0.19,
        0.175,
        0xbeb9ac,
      );
    }
    a = end;
    q = r;
  }
  const [entry, y] = plan.entry;
  // Join the path without blocking it with the generic perimeter fence.
  for (let v = 0; v < 11; v++) {
    const path = (t: number, d: number): V =>
      f(entry + t * 0.04 + d, y + t, 0.043 + 0.105 * Math.max(0, 1 - t * 0.26));
    b.quad(
      path(v, -2.36),
      path(v, 2.36),
      path(v + 1, 2.36),
      path(v + 1, -2.36),
      0xc2b39e,
    );
  }
  for (const sign of [-1, 1]) {
    const u = entry + 2.52 * sign;
    for (const h of [0.26, 1.88])
      member(props, f(u, y - 0.31, h), f(u, y + 0.31, h), 0.68, 0.22, 0xafa696);
    member(props, f(u, y, 0.28), f(u, y, 1.84), 0.55, 0.55, 0x79695b);
    // Tactile studs and ribbed guidance at the foot of the sloped walk.
    const k = sign * 5.77;
    tile(-0.58, 2.89, k - 0.277, k + 0.277, 0.046, 0xbd6e44);
    for (let i = 0; i < 24; i++)
      for (let j = -1; j < 2; j++) {
        const [x, h, z] = f(-0.5 + i * 0.143, k + j * 0.158, 0.052);
        props.circle(x, h, z, 0.032, 0xd78b56);
      }
    for (let i = -2; i <= 2; i++)
      member(
        props,
        f(1.16 + i * 0.147, sign * 6.11, 0.049),
        f(1.16 + i * 0.147, sign * 9.34, 0.116),
        0.059,
        0.024,
        0xc4835c,
      );
  }
  // Bench slats, armrests and narrow drainage joint.
  for (const u of [-58, -50, -33, -25]) {
    const q = u < -54 || u > -30 ? 14.1 : 16.5;
    for (const edge of [u - 0.77, u + 0.77]) {
      member(props, f(edge, q, 0.12), f(edge, q, 0.72), 0.065, 0.08, 0x39463d);
      member(
        props,
        f(edge, q - 0.41, 0.72),
        f(edge, q + 0.26, 0.72),
        0.064,
        0.052,
        0x39463d,
      );
    }
    for (let j = 0; j < 7; j++) {
      const v = j < 5 ? q - 0.36 + 0.11 * j : q + 0.16,
        h = j < 5 ? 0.572 : 0.788 + (j - 5) * 0.136;
      member(
        props,
        f(u - 0.95, v, h),
        f(u + 0.95, v, h),
        0.094,
        0.062,
        0xa27047,
      );
    }
  }
  // Recessed entrance along the east frontage.
  const [[a1, face], [a0]] = plan.portal;
  tile(a0, a1, face, -8.84, 0.151, 0x8d8982);
  member(
    props,
    f(a0, face + 0.21, 2.92),
    f(a1, face + 0.21, 2.92),
    1.85,
    0.165,
    0xe9e1d3,
  );
  for (const u of [a0 + 0.17, a1 - 0.17]) {
    member(
      props,
      f(u, face + 0.93, 0.132),
      f(u, face + 0.93, 2.92),
      0.15,
      0.16,
      0x555754,
    );
    member(
      props,
      f(u, face + 0.93, 0.44),
      f(u, face + 0.93, 0.56),
      0.23,
      0.225,
      0xbdb9ad,
    );
  }
  // Approximate blue bay symbols. Keep the end nearest the crossing empty.
  for (const u of [-15.19, -10.41, -5.7]) {
    tile(u - 2.27, u + 2.27, 3.34, 5.1, 0.029, 0x407da2);
    const mark = (x: number, y: number, X: number, Y: number) =>
      member(
        b,
        f(u + x, 4.23 + y, 0.054),
        f(u + X, 4.23 + Y, 0.054),
        0.078,
        0.009,
        0xf2ebdc,
      );
    for (let j = 0; j < 17; j++) {
      const a = 0.27 + j * 0.284,
        k = a + 0.284;
      mark(
        -0.17 + 0.357 * Math.cos(a),
        -0.13 + 0.357 * Math.sin(a),
        -0.17 + 0.357 * Math.cos(k),
        -0.13 + 0.357 * Math.sin(k),
      );
    }
    const [x, h, z] = f(u + 0.53, 4.09, 0.055);
    b.circle(x, h, z, 0.106, 0xf2ebdc);
    mark(0.36, -0.14, -0.09, -0.05);
    mark(-0.09, -0.05, -0.09, 0.32);
    mark(-0.09, 0.32, -0.41, 0.49);
    mark(0.12, -0.08, 0.12, 0.25);
  }
}

// Lower both sides of the dual carriageway, including the island.
// Offsets are measured in the local approach frame, not tile coordinates.
export function rampWalk(
  b: Batch,
  s: Site,
  f: (d: number, q: number, h: number) => V,
  from: number,
  to: number,
  base: number,
  side: number,
) {
  const edge = 3.12,
    depth =
      side < 0 && (s === escaleritasWest || s === escaleritasEast) ? 1.21 : 2.1;
  const lo = s.rows[0] - 0.21,
    hi = s.rows[1] + 0.21;
  const cuts = [
    from,
    ...[lo - 1, lo, hi, hi + 1]
      .map((x) => x - base)
      .filter((x) => x > from && x < to),
    to,
  ];
  const v = (u: number, d: number, h: number) => {
    const lift = Math.min(1, Math.max(0, lo - (base + u), base + u - hi));
    return f(u, (edge + d) * side, 0.02 + lift * (h - 0.02));
  };
  for (let j = 1; j < cuts.length; j++) {
    const u = cuts[j - 1],
      z = cuts[j];
    const tile = (a: number, c: number, h: number, color: number) =>
      b.quad(v(u, a, h), v(u, c, h), v(z, c, h), v(z, a, h), color);
    tile(0, 0.21, 0.144, 0xccc6ba);
    tile(0.21, depth, 0.123, 0xb5ab9e);
    b.quad(
      f(u, edge * side, -0.04),
      v(u, 0, 0.144),
      v(z, 0, 0.144),
      f(z, edge * side, -0.04),
      0xc7c5be,
    );
    if (base + u > lo - 0.001 && base + z < hi + 0.001) {
      b.quad(
        f(u, 3.39 * side, 0.026),
        f(u, 3.86 * side, 0.026),
        f(z, 3.86 * side, 0.026),
        f(z, 3.39 * side, 0.026),
        0xb9764e,
      );
    }
  }
}
function promenade(b: Batch, net: Network) {
  const A = at(0, -5.18, feloWest),
    B = at(0, -5.18, feloEast);
  const p = (u: number, k: number, h: number): V => {
    const x = A.x + (B.x - A.x) * k + u * Math.cos(A.yaw),
      z = A.z + (B.z - A.z) * k + u * Math.sin(A.yaw);
    return [x, net.height(x, z) + h, z];
  };
  for (let j = 0; j < 14; j++) {
    const a = j / 14,
      c = (j + 1) / 14;
    for (const [left, right, h, col] of [
      [-1.6, 1.56, 0.022, 0xd4cab4],
      [-1.78, -1.6, 0.035, 0x806c57],
      [1.56, 1.74, 0.035, 0x806c57],
    ]) {
      b.quad(p(left, a, h), p(left, c, h), p(right, c, h), p(right, a, h), col);
    }
  }
}
