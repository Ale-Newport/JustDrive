import {
  at,
  plan,
  central,
  escaleritasEast,
  feloEast,
  feloWest,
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
  if (s === feloWest || s === feloEast) return; // Baked into the avenue pavement.
  if (s !== central) {
    for (const m of signalMarks(s))
      tile(m.lo, m.hi, m.left, m.right, 0.046, 0xf2f0de);
    return;
  }
  // Follow the surveyed outside edge. Subdivide on the slope, including
  // the level break at the gate. The inner edge meets the city sidewalk.
  let [a, q] = plan.boundary[1];
  for (const [end, r] of [...plan.boundary.slice(2), plan.boundary[0]]) {
    for (let u = a; u < end - 0.001; u += 1.1) {
      const v = Math.min(end, u + 1.1);
      const side = (d: number) => q + ((r - q) * (d - a)) / (end - a);
      for (let j = 0; j < 6; j++) {
        const across = (d: number, k: number) =>
          9.52 + ((side(d) - 9.52) * k) / 6;
        const p = (d: number, k: number) => f(d, across(d, k), 0.155);
        const start = b.xyz.length;
        b.quad(p(u, j), p(v, j), p(v, j + 1), p(u, j + 1), 0x889194);
        if (b.xyz.length === start + 18)
          b.pavement.panel(
            b.xyz.length,
            -7,
            u,
            v,
            across(u, j),
            across(v, j),
            across(u, j + 1),
            across(v, j + 1),
          );
      }
      if (Math.abs((u + v) / 2 - plan.entry[0]) > 2.36)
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
  const path = (t: number, d: number, lift = 0): V =>
    f(
      entry + t * 0.04 + d,
      y + t,
      lift + 0.043 + 0.112 * Math.max(0, 1 - t * 0.26),
    );
  for (let v = 0; v < 11; v++) {
    const start = b.xyz.length;
    b.quad(
      path(v, -2.36),
      path(v, 2.36),
      path(v + 1, 2.36),
      path(v + 1, -2.36),
      0xc2b39e,
    );
    if (b.xyz.length === start + 18)
      b.pavement.panel(b.xyz.length, -6, -2.36, 2.36, v, v, v + 1, v + 1);
    for (const dir of [-1, 1]) {
      member(
        props,
        path(v, dir * 2.38),
        path(v + 1, dir * 2.38),
        0.145,
        0.112,
        0xad9d87,
      );
    }
  }
  // An original, open two-leaf gate. Keep the centre of the OSM path clear.
  for (const sign of [-1, 1]) {
    const u = entry + 2.52 * sign;
    const block = (
      h: number,
      width: number,
      depth: number,
      thick: number,
      c: number,
    ) =>
      member(
        props,
        f(u, y - depth * 0.5, h),
        f(u, y + depth * 0.5, h),
        width,
        thick,
        c,
      );
    block(0.243, 0.72, 0.69, 0.19, 0x857867);
    block(0.37, 0.648, 0.62, 0.067, 0xc0ad95);
    block(1.102, 0.544, 0.53, 1.4, 0x645e52);
    for (let i = 0; i < 8; i++) {
      const tone = [0xa9957c, 0x928372, 0x9d8b73, 0x968675][
        (i + (sign > 0 ? 2 : 0)) % 4
      ];
      block(0.486 + i * 0.175, 0.57, 0.56, 0.165, tone);
    }
    block(1.825, 0.61, 0.62, 0.066, 0x635846);
    block(1.902, 0.713, 0.71, 0.097, 0xcabb9d);
    block(1.972, 0.584, 0.592, 0.048, 0xe2d6c1);
    const iron = 0x30483e;
    const leaf = (t: number, h: number) =>
      path(0.33 + t, sign * (2.27 + 0.143 * t), h);
    for (const h of [0.23, 0.49, 1.41, 1.58]) {
      member(props, leaf(0, h), leaf(2.26, h), 0.075, 0.068, iron);
    }
    for (let k = 0; k <= 16; k++) {
      const w = k === 0 || k === 16 ? 0.066 : 0.029;
      member(props, leaf(0.141 * k, 0.195), leaf(0.141 * k, 1.65), w, w, iron);
    }
    for (const h of [0.39, 1.41]) {
      member(
        props,
        f(u, y + 0.245, h + 0.12),
        leaf(0, h),
        0.087,
        0.064,
        0x1c2a22,
      );
      member(
        props,
        leaf(0, h - 0.09),
        leaf(0, h + 0.09),
        0.097,
        0.097,
        0x5d6352,
      );
    }
    member(props, leaf(0.04, 0.51), leaf(2.22, 1.4), 0.042, 0.037, iron);
    member(props, leaf(2.26, 0.79), leaf(2.26, 1.09), 0.115, 0.13, 0x242f2b);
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
