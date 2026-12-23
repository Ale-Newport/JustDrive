import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import type { Network } from "../../core/network.ts";
import {
  paseoAxis,
  paseoPoint,
  paseoHalf,
  paseoBands,
  paseoCuts,
  paseoBenches,
} from "../../core/paseo.ts";
import { at } from "../../core/light-frame.ts";

type Inside = (x: number, z: number) => boolean;
type Block = (data: number[]) => void;

// Both sides use one set of joints all the way through the middle.
// The outer surface extends 2 cm under the edge panels to close the seam.
export function promenade(
  b: Batch,
  props: Batch,
  net: Network,
  inside: Inside,
  block: Block,
) {
  const point = (u: number, q: number, h = 0.145): V => {
    const p = paseoPoint(u, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const [lo, hi] = paseoBands;
  const edges = [
    -paseoHalf - 0.02,
    lo - 0.11,
    lo + 0.11,
    -0.28,
    hi - 0.11,
    hi + 0.11,
    paseoHalf + 0.02,
  ];
  const colours = [0xafa99d, 0x787777, 0xbab9b2, 0xbab9b2, 0x787777, 0xaea99d];
  const cut = (u: number, v: number, band: boolean) => {
    const c = paseoPoint(0.5 * (u + v), 0);
    if (!inside(c.x, c.z)) return;
    for (let i = 0; i < edges.length - 1; i++) {
      const a = edges[i],
        d = edges[i + 1];
      const patch = (u: number, q: number) =>
        point(u, q, Math.abs(q) > paseoHalf ? 0.14 : 0.145);
      b.quad(
        patch(u, a),
        patch(v, a),
        patch(v, d),
        patch(u, d),
        band ? 0x77797a : colours[i],
      );
      b.pavement.panel(b.xyz.length, -2, u, v, a + 16, a + 16, d + 16, d + 16);
    }
  };
  for (let i = 1; i < paseoCuts.length; i++) {
    const a = paseoCuts[i - 1],
      d = paseoCuts[i];
    const n = Math.ceil((d - a) / 1.4);
    for (let j = 0; j < n; j++)
      cut(
        a + 0.111 + ((d - a - 0.222) * j) / n,
        a + 0.111 + ((d - a - 0.222) * (j + 1)) / n,
        false,
      );
    cut(d - 0.111, d + 0.111, true);
  }
  for (const bench of paseoBenches) {
    if (!inside(bench.x, bench.z)) continue;
    const { u, q, bin } = bench;
    const sign = Math.sign(q);
    const local = (along: number, side: number) =>
      paseoPoint(u + along, q + side * sign);
    const p = (along: number, side: number, h: number): V => {
      const s = local(along, side);
      return [s.x, net.height(s.x, s.z) + h + 0.145, s.z];
    };
    const rect = (a: number, c: number, d: number, e: number) => {
      const pair = (x: number, z: number) => {
        const pos = local(x, z);
        return [pos.x * 10, pos.z * 10];
      };
      block([0, ...pair(a, c), ...pair(a, e), ...pair(d, e), ...pair(d, c)]);
    };
    const leg = 0x465052,
      oak = [0x996742, 0xad7751, 0x9d6c49, 0x8c5a3d];
    rect(-1.04, -0.238, 1.04, 0.321);
    for (const a of [-0.78, 0.78]) {
      member(
        props,
        p(a, -0.187, 0.036),
        p(a, 0.188, 0.036),
        0.14,
        0.078,
        0x394244,
      );
      member(props, p(a, 0.13, 0.06), p(a, -0.137, 0.408), 0.093, 0.079, leg);
      member(props, p(a, 0.109, 0.063), p(a, 0.32, 0.906), 0.078, 0.056, leg);
      member(props, p(a, -0.219, 0.412), p(a, 0.211, 0.412), 0.075, 0.064, leg);
      member(props, p(a, -0.158, 0.4), p(a, -0.171, 0.644), 0.04, 0.045, leg);
      member(props, p(a, -0.167, 0.642), p(a, 0.235, 0.642), 0.042, 0.044, leg);
    }
    for (let j = 0; j < 5; j++) {
      const d = -0.193 + j * 0.094;
      member(
        props,
        p(-1.05, d, 0.456 - d * 0.05),
        p(1.05, d, 0.456 - d * 0.05),
        0.085,
        0.038,
        oak[j % 4],
      );
    }
    for (let j = 0; j < 4; j++) {
      const d = 0.206 + j * 0.024,
        h = 0.577 + j * 0.094;
      member(
        props,
        p(-1.05, d, h),
        p(1.05, d, h),
        0.043,
        0.084,
        oak[(j + 1) % 4],
      );
    }
    if (!bin) continue;
    rect(1.59, -0.23, 2.1, 0.23);
    for (const [a, d, width, col] of [
      [0.013, 0.11, 0.44, leg],
      [0.11, 0.714, 0.396, 0x37534b],
      [0.7, 0.76, 0.435, 0x222c2d],
      [0.91, 0.956, 0.487, leg],
    ]) {
      member(props, p(1.845, 0, a), p(1.845, 0, d), width, width, col);
    }
    for (const d of [-0.185, 0.185])
      member(props, p(1.845, d, 0.72), p(1.845, d, 0.93), 0.061, 0.043, leg);
    for (let j = 0; j < 6; j++) {
      const a = 1.69 + j * 0.063;
      member(
        props,
        p(a, -0.207, 0.156),
        p(a, -0.207, 0.694),
        0.045,
        0.019,
        0x4c6758,
      );
    }
  }
}

// Sparse plant blades, mulch and low edging at the bases of actual tree
// locations. Keep the two crossing corridors clear of this extra geometry.
export function avenueBed(b: Batch, net: Network, x: number, z: number) {
  const site = { x, z, yaw: paseoAxis.yaw };
  const v = (u: number, q: number, h: number): V => {
    const p = at(u, q, site);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  for (const sign of [-1, 1]) {
    const q = 0.57 * sign;
    b.quad(
      v(-0.88, 0, 0.151),
      v(0.88, 0, 0.151),
      v(0.88, q, 0.15),
      v(-0.88, q, 0.15),
      0x554435,
    );
    member(b, v(-0.915, q, 0.17), v(0.915, q, 0.17), 0.074, 0.042, 0x99978c);
    member(
      b,
      v(0.88 * sign, -0.56, 0.17),
      v(0.88 * sign, 0.56, 0.17),
      0.078,
      0.048,
      0x99978c,
    );
  }
  const shade = [0x85934b, 0x465839, 0x607238, 0x9e9c56, 0x7d8437];
  for (let k = 0; k < 6; k++) {
    const u = (0.51 + 0.16 * (k % 2)) * (k < 3 ? -1 : 1),
      q = ((k % 3) - 1) * 0.34;
    const root = v(u, q, 0.15);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.39 + k * 1.35,
        r = 0.102 + (0.109 * (j % 3)) / 2;
      const c = Math.cos(a),
        s = Math.sin(a);
      const tip = v(u + r * c, q + r * s, 0.22 + (0.18 * ((j + k) % 7)) / 6);
      const mid = v(
        u + 0.37 * r * c,
        q + 0.37 * r * s,
        0.206 + 0.68 * (tip[1] - root[1]),
      );
      const side: V = [mid[0] - 0.048 * s, mid[1] - 0.036, mid[2] + 0.048 * c];
      b.tri(root, side, mid, shade[(k + j) % 5]);
      b.tri(side, tip, mid, shade[(k + j + 2) % 5]);
    }
  }
}
