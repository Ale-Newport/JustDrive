import { paint } from "../../core/surface.ts";
import plan from "../../core/parque.json";
import { clamp, type Network, type Pose } from "../../core/network.ts";
import { offset } from "../../core/parking.ts";
import type { Batch, V } from "./world.ts";

type Frame = (u: number, v: number, h?: number) => V;
const stone = 0xbeb099,
  ivory = 0xf5f2df,
  rail = 0x394845;

function patch(
  b: Batch,
  p: Frame,
  u: number,
  v: number,
  x: number,
  z: number,
  h: number,
  c: number,
) {
  b.quad(p(u, v, h), p(x, v, h), p(x, z, h), p(u, z, h), c);
}

// Seven complete stripes and part of the eighth. Continue the pitch in shade.
// Keep each patch on its original 3 m road panel across sector boundaries.
export function crossingPaint(b: Batch, p: Frame, d: number, end: number) {
  for (const [a, z, q, r] of paint) {
    const u = Math.max(d, a),
      v = Math.min(end, z);
    if (v > u) patch(b, p, u, q, v, r, 0.038, ivory);
  }
}

// Bilinear interpolation preserves all four surveyed corners. Heights come
// from the local terrain. The pitch is level with a rendered retaining edge.
function court(
  b: Batch,
  ground: Frame,
  points: number[][],
  grass: boolean,
  detail: boolean,
) {
  const [a, d, c, e] = points;
  const span = (p: number[], q: number[]) =>
    Math.hypot(p[0] - q[0], p[1] - q[1]);
  const w = (span(a, d) + span(e, c)) / 2,
    l = (span(a, e) + span(d, c)) / 2;
  const at = (u: number, v: number) => {
    const i = u / w + 0.5,
      j = v / l + 0.5;
    const axis = (k: number) =>
      (1 - j) * ((1 - i) * a[k] + i * d[k]) + j * ((1 - i) * e[k] + i * c[k]);
    return ground(axis(0), axis(1));
  };
  let y = -Infinity;
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 9; j++)
      y = Math.max(y, at(w * (i / 6 - 0.5), l * (j / 9 - 0.5))[1]);
  y -= 0.13;
  const pt: Frame = (u, v, h = 0) => {
    const p = at(u, v);
    p[1] = y + h;
    return p;
  };
  const W = w / 2,
    L = l / 2,
    X = W - 1.42,
    Z = L - 1.95;
  patch(b, pt, -W, -L, W, L, 0, grass ? 0x305747 : 0x743635);
  for (let i = 0; i < 10; i++)
    patch(
      b,
      pt,
      -W + 0.22,
      (-L + 0.22) * (1 - i / 5),
      W - 0.22,
      (-L + 0.22) * (1 - (i + 1) / 5),
      0.008,
      grass ? (i % 2 ? 0x467c59 : 0x417456) : i % 2 ? 0xac4940 : 0xa94740,
    );
  const beam = (
    u: number,
    v: number,
    h: number,
    x: number,
    z: number,
    H: number,
    r: number,
    color = rail,
  ) => b.beam(pt(u, v, h), pt(x, z, H), r, color);
  const line = (u: number, v: number, x: number, z: number) =>
    patch(b, pt, u - 0.045, v - 0.045, x + 0.045, z + 0.045, 0.02, ivory);
  line(-X, 0, X, 0);
  for (const s of [-1, 1]) {
    line(s * X, -Z, s * X, Z);
    line(-X, s * Z, X, s * Z);
    const depth = grass ? 5.4 : 3.85;
    line(-5.4, s * (Z - depth), 5.4, s * (Z - depth));
    for (const sign of [-1, 1]) {
      const x = sign * 5.4;
      line(
        x,
        Math.min(s * Z, s * (Z - depth)),
        x,
        Math.max(s * Z, s * (Z - depth)),
      );
      beam(sign * 1.5, s * Z, 0, sign * 1.5, s * Z, 2, 0.053, ivory);
      beam(
        sign * 1.5,
        s * (Z + 1.1),
        0,
        sign * 1.5,
        s * (Z + 0.78),
        2,
        0.037,
        ivory,
      );
      for (const h of [0.05, 2])
        beam(
          sign * 1.5,
          s * Z,
          h,
          sign * 1.5,
          s * (Z + (h === 2 ? 0.78 : 1.1)),
          h,
          0.036,
          ivory,
        );
    }
    beam(-1.5, s * Z, 2, 1.5, s * Z, 2, 0.058, ivory);
    beam(-1.5, s * (Z + 0.78), 2, 1.5, s * (Z + 0.78), 2, 0.038, ivory);
    if (detail) {
      for (let j = 0; j <= 16; j++) {
        const x = (3 * j) / 16 - 1.5;
        beam(x, s * (Z + 1.1), 0, x, s * (Z + 0.78), 2, 0.01, 0xd4d3bc);
        beam(x, s * Z, 2, x, s * (Z + 0.78), 2, 0.01, 0xd4d3bc);
      }
      for (let j = 0; j < 10; j++) {
        const z = s * (Z + 1.1 - 0.032 * j);
        beam(-1.5, z, 0.2 * j, 1.5, z, 0.2 * j, 0.01, 0xd4d3bc);
      }
    }
  }
  const radius = grass ? 3 : 2.5;
  for (let k = 0; k < 48; k++) {
    const dot = (j: number, r: number) =>
      pt(
        r * Math.cos((j * Math.PI) / 24),
        r * Math.sin((j * Math.PI) / 24),
        0.023,
      );
    b.quad(
      dot(k, radius),
      dot(k + 1, radius),
      dot(k + 1, radius + 0.094),
      dot(k, radius + 0.094),
      ivory,
    );
  }
  for (const s of [-1, 1])
    for (const side of [true, false]) {
      const len = side ? l : w;
      const edge = (t: number, h: number, inset = 0) =>
        side
          ? pt(s * (W - inset), len * (t - 0.5), h)
          : pt(len * (t - 0.5), s * (L - inset), h);
      const n = Math.ceil(len / 2.95),
        h = side ? 3.2 : 4.7;
      for (let i = 0; i < n; i++) {
        const u = i / n,
          v = (i + 1) / n;
        b.quad(
          edge(u, -2),
          edge(v, -2),
          edge(v, 0.19),
          edge(u, 0.19),
          0x897e6d,
        );
        b.quad(
          edge(u, 0.19),
          edge(v, 0.19),
          edge(v, 0.19, 0.15),
          edge(u, 0.19, 0.15),
          stone,
        );
        b.beam(edge(u, 0), edge(u, h), 0.045, rail);
        for (const a of [0.2, h / 2, h])
          b.beam(edge(u, a), edge(v, a), 0.026, rail);
        if (detail) {
          for (let j = 1; j < 11; j++)
            b.beam(
              edge(u + j / (11 * n), 0.2),
              edge(u + j / (11 * n), h),
              0.008,
              0x59726a,
            );
          for (let j = 1; j < 11; j++)
            b.beam(
              edge(u, 0.2 + (j * (h - 0.2)) / 11),
              edge(v, 0.2 + (j * (h - 0.2)) / 11),
              0.008,
              0x557268,
            );
        }
      }
      if (side)
        for (const t of [0.22, 0.78]) {
          b.beam(edge(t, 0), edge(t, 8.35), 0.078, rail);
          b.beam(edge(t - 0.021, 8.35), edge(t + 0.021, 8.35), 0.135, rail);
          b.beam(
            edge(t - 0.018, 8.32, 0.08),
            edge(t + 0.018, 8.32, 0.08),
            0.09,
            0xe6e1d6,
          );
        }
    }
}

function plaza(b: Batch, g: Frame, detail: boolean) {
  const [nw, , ne, , , sw] = plan.palms.points,
    [, south, , , east] = plan.square.points;
  const left = ne[1],
    right = nw[1],
    center = (left + right) / 2;
  const low = plan.bands[0] - 0.43,
    high = plan.bands.at(-1)! + 0.4;
  const edge = (u: number, west: boolean) => {
    const i = clamp((u - ne[0]) / (low - ne[0]), 0, 1);
    return west ? right + (south[1] - right) * i : left + (east[1] - left) * i;
  };
  const top = g(175, 35)[1] + 0.045,
    bottom = top - 2.85;
  // Ease the plaza into the first tread above the sloping terrain.
  const p: Frame = (u, v, h = 0) => {
    const a = g(u, v, h + 0.04);
    a[1] += clamp((u - 147) / (low - 147), 0, 1) * (bottom + h - a[1]);
    return a;
  };
  const tiles = [ne[0], sw[0], low];
  for (let i = 0; i < 2; i++) {
    const n = Math.ceil((tiles[i + 1] - tiles[i]) / 2.5);
    for (let j = 0; j < n; j++) {
      const a = tiles[i] + (j * (tiles[i + 1] - tiles[i])) / n,
        c = tiles[i] + ((j + 1) * (tiles[i + 1] - tiles[i])) / n;
      const lines = [0, 0.036, 0.34, 0.39, 0.61, 0.66, 0.964, 1];
      const q = (u: number, k: number, h = 0) =>
        p(u, edge(u, false) + (edge(u, true) - edge(u, false)) * lines[k], h);
      for (let k = 0; k < 7; k++)
        b.quad(
          q(a, k),
          q(a, k + 1),
          q(c, k + 1),
          q(c, k),
          k % 2 ? 0xd4b68f : 0x8c827a,
        );
      if (j % 4 === 0) {
        const w = i === 0 ? 0.37 : 0.55;
        b.quad(
          q(a, 0, 0.02),
          q(a, 7, 0.02),
          q(a + w, 7, 0.02),
          q(a + w, 0, 0.02),
          0x877b72,
        );
      }
      for (const k of [0, 7])
        b.quad(q(a, k), q(c, k), q(c, k, -1.7), q(a, k, -1.7), 0x8f8475);
    }
  }
  const flat: Frame = (u, v, h = 0) => {
    const pt = g(u, v);
    pt[1] = top + h;
    return pt;
  };
  const [a, c, d, , e] = plan.landing.points;
  patch(b, flat, high, d[1], a[0], e[1], 0, 0x857a74);
  for (let j = 0; j < 4; j++) {
    const u = (high + c[0]) / 2,
      v = d[1] + ((j + 0.5) * (e[1] - d[1])) / 4;
    for (const w of [3.7, 3.23, 1.14]) {
      const h = 0.025 - 0.005 * w;
      b.quad(
        flat(u - w, v, h),
        flat(u, v - w * 1.18, h),
        flat(u + w, v, h),
        flat(u, v + w * 1.18, h),
        w === 3.23 ? 0xc3785b : 0xd9a981,
      );
    }
  }
  for (const q of [d[1], e[1]])
    b.quad(
      flat(high, q),
      flat(a[0], q),
      flat(a[0], q, -2),
      flat(high, q, -2),
      stone,
    );
  b.quad(
    flat(a[0], d[1]),
    flat(a[0], e[1]),
    flat(a[0], e[1], -2),
    flat(a[0], d[1], -2),
    stone,
  );
  const stairs: Frame = (u, v, h = 0) =>
    flat(u, v, h + (bottom - top) * (1 - (u - low) / (high - low)));
  patch(b, stairs, low, center - 1.4, high, center + 1.4, 0.01, 0xada491);
  // Nine bright bands in each profile. Split each rise into two treads.
  const n = plan.bands.length * 2;
  for (const s of [-1, 1]) {
    const q = center + s * 1.4;
    const outer = (u: number) =>
      s < 0
        ? edge(low, false) +
          ((d[1] - edge(low, false)) * (u - low)) / (high - low)
        : edge(low, true) +
          ((plan.landing.points[3][1] - edge(low, true)) * (u - low)) /
            (high - low);
    for (let i = 0; i < n; i++) {
      const u = low + ((high - low) * i) / n,
        v = low + ((high - low) * (i + 1)) / n,
        y = (bottom - top) * (1 - (i + 1) / n);
      b.quad(
        flat(u, q, y),
        flat(v, q, y),
        flat(v, outer(v), y),
        flat(u, outer(u), y),
        i % 2 ? stone : 0xc9bdac,
      );
      b.quad(
        flat(u, q, y),
        flat(u, outer(u), y),
        flat(u, outer(u), y - (top - bottom) / n),
        flat(u, q, y - (top - bottom) / n),
        0x69625b,
      );
      for (const [x, z] of [
        [q, q],
        [outer(u), outer(v)],
      ])
        b.quad(
          flat(u, x, y),
          flat(v, z, y),
          flat(v, z, y - 1.8),
          flat(u, x, y - 1.8),
          stone,
        );
    }
    b.beam(stairs(low, q, 1), stairs(high, q, 1), 0.033, rail);
    for (let i = 0; i <= 6; i++) {
      const u = low + ((high - low) * i) / 6;
      b.beam(stairs(u, q), stairs(u, q, 1), 0.03, rail);
    }
    if (detail)
      for (let i = 0; i < 5; i++) {
        const u = 76 + i * 14,
          v = center + 9.3 * s;
        for (const d of [-0.8, 0.8])
          b.beam(p(u + d, v, -0.15), p(u + d, v, 0.44), 0.073, rail);
        for (let k = 0; k < 6; k++) {
          const z = v + s * (k < 4 ? k * 0.12 : 0.44);
          const h = k < 4 ? 0.45 : 0.61 + (k - 4) * 0.14;
          b.beam(p(u - 0.98, z, h), p(u + 0.98, z, h), 0.058, 0x946043);
        }
      }
  }
}

function recreation(b: Batch, g: Frame) {
  const [a, , c] = plan.fitness.points;
  for (let u = a[0]; u < c[0]; u += 2.4)
    for (let v = c[1]; v < a[1]; v += 2.4)
      patch(
        b,
        g,
        u,
        v,
        Math.min(c[0], u + 2.4),
        Math.min(a[1], v + 2.4),
        -0.04,
        v > 36 ? 0x76824d : 0x426550,
      );
  for (let i = 0; i < 6; i++) {
    const u = 185 + 5.4 * (i % 3),
      v = 39 + 7 * Math.floor(i / 3),
      h = 1.53 + 0.26 * (i % 3);
    for (const s of [-1, 1]) {
      b.beam(g(u, v + s, -0.15), g(u, v + s, h), 0.065, 0x394043);
      b.beam(g(u, v + s, h - 0.16), g(u, v + s, h + 0.05), 0.079, 0xcf9234);
    }
    b.beam(g(u, v - 1, h), g(u, v + 1, h), 0.041, rail);
    if (i % 2)
      for (let j = 1; j < 6; j++)
        b.beam(
          g(u, v - 1, h - 0.24 * j),
          g(u, v + 1, h - 0.24 * j),
          0.032,
          0x8d948c,
        );
  }
  for (let i = 0; i < 4; i++) {
    const u = 195 + (i % 2) * 2.8,
      v = 22 + Math.floor(i / 2) * 3;
    b.beam(g(u, v, -0.1), g(u, v, 2.38), 0.068, rail);
  }
  patch(b, g, 194.65, 21.65, 198.15, 25.35, 2.38, 0x345d7e);
  trackLoop(b, g, plan.track.points);
}

export function trackLoop(b: Batch, g: Frame, track: number[][]) {
  for (let i = 1; i < track.length; i++) {
    const [u, q] = track[i - 1],
      [x, z] = track[i],
      l = Math.hypot(x - u, z - q),
      n = Math.ceil(l / 2.6);
    const frame: Frame = (t, v, h = 0) =>
      g(
        u + (x - u) * t - ((z - q) * v) / l,
        q + (z - q) * t + ((x - u) * v) / l,
        h,
      );
    for (let j = 0; j < n; j++) {
      patch(b, frame, j / n, -1.53, (j + 1) / n, 1.53, -0.043, 0x856152);
      for (const r of [-1.4, 1.4])
        patch(b, frame, j / n, r, (j + 1) / n, r + 0.068, -0.024, stone);
    }
  }
}

export function buildPark(
  b: Batch,
  net: Network,
  origin: Pose,
  detail: boolean,
) {
  const ground: Frame = (u, v, h = 0) => {
    const { x, z } = offset(origin, u, v);
    return [x, net.height(x, z) + h, z];
  };
  plaza(b, ground, detail);
  court(b, ground, plan.red.points, false, detail);
  court(b, ground, plan.turf.points, true, detail);
  recreation(b, ground);
}
