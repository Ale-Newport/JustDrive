import survey from "../../core/park-plaza.json";
import { homeSite } from "../../core/home.ts";
import { frame } from "../../core/light-frame.ts";
import plan from "../../core/parque.json";
import { member } from "./matias.ts";
import { clamp, rng, type Network, type Pose } from "../../core/network.ts";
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
  for (let i = 0; i < 10; i++) {
    const u = -W + 0.22,
      l = (-L + 0.22) * (1 - i / 5),
      r = (-L + 0.22) * (1 - (i + 1) / 5);
    patch(
      b,
      pt,
      u,
      l,
      -u,
      r,
      0.008,
      grass ? (i % 2 ? 0x467c59 : 0x417456) : i % 2 ? 0xac4940 : 0xa94740,
    );
    b.pavement.panel(b.xyz.length, -6, u, -u, l, l, r, r);
  }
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

const [bottom, top] = survey.levels;
const [eastRail, westRail] = survey.edges;
const [eastSide, westSide] = survey.stations;
// Midpoints between light bands delimit the two outer flights. Give all
// three flights the same sill and landing to prevent cracks across joins.
const low = (eastSide[0] + westSide[0]) / 2 - 0.415;
const high = (eastSide.at(-1)! + westSide.at(-1)!) / 2 + 0.405;
export const parkBands = survey.stations.map((row) => [
  low,
  ...row.slice(1).map((u, i) => (row[i] + u) / 2),
  high,
]);
function smooth(t: number) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

// Cut only the display mesh. Allow for interpolation between the 5 m
// ground vertices. Never lower the road, the path at the fence or the MDT.
export function parkTerrain(x: number, z: number, y: number) {
  if (x < 45733 || x > 45808 || z < 11418 || z > 11494) return y;
  const { u, q } = frame({ x, z }, homeSite);
  const weight = smooth(
    Math.min((u - 131) / 17, (185 - u) / 7, (q - 10) / 5, (59 - q) / 5),
  );
  const cap =
    bottom - 0.3 + (top - bottom) * clamp((u - low - 4) / (high - low), 0, 1);
  return y + Math.min(0, cap - y) * weight;
}

function plaza(b: Batch, g: Frame, detail: boolean) {
  const [nw, , ne, , , sw] = plan.palms.points,
    [, south, , , east] = plan.square.points;
  const center = (eastRail + westRail) / 2;
  const edge = (u: number, west: boolean) => {
    const a = west ? nw : ne,
      v = west ? south : east;
    const i = clamp((u - a[0]) / (v[0] - a[0]), 0, 1);
    return a[1] + (v[1] - a[1]) * i;
  };
  const p: Frame = (u, q, h = 0) => {
    const a = g(u, q, h + 0.04);
    a[1] += smooth((u - sw[0]) / (155 - sw[0])) * (bottom + h - a[1]);
    return a;
  };
  const flat: Frame = (u, q, h = 0) => {
    const a = g(u, q);
    a[1] = top + h;
    return a;
  };
  const tile = (
    pt: Frame,
    u: number,
    v: number,
    l: number,
    L: number,
    r: number,
    R: number,
    h: number,
    color: number,
  ) => {
    const start = b.xyz.length;
    if (l === r || L === R) {
      const x = l === r ? v : u,
        q = l === r ? R : r;
      b.tri(pt(u, l, h), pt(v, L, h), pt(x, q, h), color);
      b.pavement.add(start, start + 3, -2, u + 200, l);
      b.pavement.add(start + 3, start + 6, -2, v + 200, L);
      b.pavement.add(start + 6, start + 9, -2, x + 200, q);
    } else {
      b.quad(pt(u, l, h), pt(v, L, h), pt(v, R, h), pt(u, r, h), color);
      b.pavement.panel(b.xyz.length, -2, u + 200, v + 200, l, L, r, R);
    }
  };
  // Split the mesh at the survey strips so the inlays stay flush on a slope.
  const bands = [...survey.inlays];
  for (let u = ne[0] + 0.19; u < sw[0]; u += 9.9) bands.push([u, 0.37]);
  const [, , , , , , gateSouth, gateNorth] = plan.square.points;
  const cuts = [ne[0], sw[0], gateNorth[0], gateSouth[0], low];
  for (const [u, w] of bands) cuts.push(u - w / 2, u + w / 2);
  cuts.sort((a, b) => a - b);
  const lines = (u: number) => {
    const l = edge(u, false),
      r = edge(u, true);
    return [l, l + 0.73, ...survey.ribbons, r - 0.73, r];
  };
  const retaining = (a: V, c: V, depth: number) => {
    b.quad(
      a,
      c,
      [c[0], c[1] - depth, c[2]],
      [a[0], a[1] - depth, a[2]],
      0x918472,
    );
  };
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      z = cuts[i],
      n = Math.ceil((z - a) / 2.35);
    const inlay = bands.some(([x, w]) => Math.abs((a + z) / 2 - x) < w / 2);
    for (let j = 0; j < n; j++) {
      const u = a + ((z - a) * j) / n,
        v = a + ((z - a) * (j + 1)) / n;
      const Q = lines(u),
        R = lines(v);
      for (let k = 0; k < 7; k++) {
        tile(
          p,
          u,
          v,
          Q[k],
          R[k],
          Q[k + 1],
          R[k + 1],
          0,
          inlay || k % 2 === 0 ? 0x8e8073 : 0xc9ad89,
        );
      }
      for (const k of [0, 7]) {
        retaining(p(u, Q[k]), p(v, R[k]), 2.4);
        const west = k === 7;
        const outside = west ? 53.8 : 15.9;
        // The eastern notch is a continuation of the square in the OSM
        // polygon. Its slope and the side planting are interpolated.
        const gate = !west && u >= gateNorth[0] && v <= gateSouth[0];
        const from = p(u, Q[k]),
          to = p(v, R[k]);
        const end = g(v, outside, 0.055),
          start = g(u, outside, 0.055);
        b.quad(from, to, end, start, gate ? 0xb7aa93 : 0x658447);
        if (gate)
          b.pavement.panel(
            b.xyz.length,
            -2,
            u + 200,
            v + 200,
            Q[k],
            R[k],
            outside,
            outside,
          );
        else {
          const lip = (x: number, q: number) => p(x, q, 0.085);
          b.quad(from, to, lip(v, R[k]), lip(u, Q[k]), 0x837969);
          const delta = west ? 0.16 : -0.16;
          tile(p, u, v, Q[k], R[k], Q[k] + delta, R[k] + delta, 0.085, stone);
        }
        retaining(start, end, 4.1);
      }
    }
  }
  const [a, c, d, corner, e] = plan.landing.points;
  const far = (a[0] + c[0]) / 2;
  tile(flat, high, far, d[1], c[1], e[1], a[1], 0, 0x897d73);
  // Four inlaid lozenges, the westernmost identified only in the older image.
  const centres = [...survey.lozenges, survey.shaded];
  for (const [j, v] of centres.entries()) {
    const u = (high + far) / 2;
    const span = Math.min(
      3.93,
      (v - (centres[j - 1] ?? d[1] - 4)) * 0.5,
      ((centres[j + 1] ?? a[1] + 4) - v) * 0.5,
    );
    for (const scale of [1, 0.87, 0.3]) {
      const h = 0.025 - 0.018 * scale,
        w = 3.64 * scale,
        r = span * scale;
      const color = scale === 0.87 ? 0xb75e44 : 0xd9a981;
      tile(flat, u - w, u, v, v - r, v, v + r, h, color);
      tile(flat, u, u + w, v - r, v, v + r, v, h, color);
    }
  }
  retaining(flat(high, d[1]), flat(far, c[1]), 4.8);
  retaining(flat(high, e[1]), flat(far, a[1]), 4.8);
  retaining(flat(high, corner[1]), flat(high, e[1]), 4.8);
  retaining(flat(far, c[1]), flat(far, a[1]), 4.8);

  // The garden is visible between parallel bright edges in two flights.
  // Grade a bed between the flat landing and the sloped exercise surface.
  const [near, back] = survey.garden;
  const [startExercise] = plan.fitness.points;
  const garden: Frame = (u, q, h = 0) => {
    const start = flat(u, q, 0.16 + h);
    const t = clamp((u - near) / (back - near), 0, 1);
    start[1] += t * (g(back, q, 0.09 + h)[1] - start[1]);
    return start;
  };
  const pathEnd = startExercise[0];
  const rand = rng(plan.landing.id);
  for (let i = 0; i < 18; i++) {
    const q = 18.6 + i * 1.88,
      r = q + 1.88;
    tile(flat, far, near, q, q, r, r, 0, stone);
    retaining(garden(near, q), garden(near, r), 0.2);
    patch(b, garden, near, q, back, r, 0, 0x658447);
    b.quad(
      garden(back, q),
      g(pathEnd, q),
      g(pathEnd, r),
      garden(back, r),
      stone,
    );
    if (i === 0 || i === 17) {
      const x = i === 0 ? q : r;
      retaining(garden(near, x), garden(back, x), 2.3);
    }
    // Clumps of strap-shaped leaves. Keep the bed density reproducible.
    if (detail)
      for (let j = 0; j < 5; j++) {
        const u = near + 0.41 + rand() * (back - near - 0.82),
          v = q + (r - q) * rand();
        const h = 0.29 + rand() * 0.45;
        for (let k = 0; k < 8; k++) {
          const yaw = ((k + rand() * 0.55) * Math.PI) / 4;
          const dx = Math.cos(yaw),
            dz = Math.sin(yaw);
          const dist = h * (0.41 + rand() * 0.53);
          const point = (d: number, offset: number, y: number) => {
            const a = garden(u, v, y);
            a[0] += dx * d - dz * offset;
            a[2] += dz * d + dx * offset;
            return a;
          };
          const l = point(dist * 0.46, -0.064, h * 0.75),
            r = point(dist * 0.46, 0.064, h * 0.75);
          b.tri(point(0, 0, -0.074), l, r, 0x375633);
          b.tri(
            l,
            r,
            point(dist, 0, h * (0.42 + 0.63 * rand())),
            k % 2 ? 0x78914b : 0x526d3e,
          );
        }
      }
  }

  const along = (u: number) => (u - low) / (high - low);
  const stairs: Frame = (u, v, h = 0) =>
    flat(u, v, h + (bottom - top) * (1 - along(u)));
  const flight = (
    stations: number[],
    left: (u: number) => number,
    right: (u: number) => number,
    outer: number,
  ) => {
    const n = stations.length - 1,
      rise = (top - bottom) / n;
    for (let j = 0; j < n; j++) {
      const u = stations[j],
        v = stations[j + 1],
        y = (j + 1 - n) * rise;
      const nose = u + (outer ? 0.073 : 0.04);
      tile(
        flat,
        u,
        nose,
        left(u),
        left(nose),
        right(u),
        right(nose),
        y,
        0xd3c5aa,
      );
      tile(
        flat,
        nose,
        v,
        left(nose),
        left(v),
        right(nose),
        right(v),
        y,
        outer ? 0xbaad98 : 0xc0ad8e,
      );
      // Recessed riser with an exposed stone nosing and a darker foot.
      const heights = [y - rise, y - rise + 0.047, y - 0.034, y];
      for (let k = 1; k < heights.length; k++) {
        const a = heights[k - 1],
          z = heights[k];
        const from = u + (k === 2 ? 0.014 : 0),
          to = u + (k === 1 ? 0.014 : 0);
        b.quad(
          flat(from, left(from), a),
          flat(from, right(from), a),
          flat(to, right(to), z),
          flat(to, left(to), z),
          [0, 0x776853, 0x9f907c, 0xc0af96][k],
        );
      }
      if (outer) {
        const edge = outer < 0 ? left : right;
        retaining(flat(u, edge(u), y), flat(v, edge(v), y), 5);
        const q = outer < 0 ? eastRail : westRail;
        retaining(flat(u, q, y), flat(v, q, y), rise);
      }
    }
  };
  const n = 2 * eastSide.length;
  flight(
    Array.from({ length: n + 1 }, (_, i) => low + ((high - low) * i) / n),
    () => eastRail,
    () => westRail,
    0,
  );
  for (const s of [-1, 1]) {
    const q = s < 0 ? eastRail : westRail;
    const outer = (u: number) => {
      const start = edge(low, s > 0);
      return start + ((s < 0 ? d : corner)[1] - start) * along(u);
    };
    flight(
      parkBands[s < 0 ? 0 : 1],
      s < 0 ? outer : () => q,
      s < 0 ? () => q : outer,
      s,
    );
    const path = s < 0 ? 15.9 : 53.8;
    for (let i = 0; i < 12; i++) {
      const u = low + ((high - low) * i) / 12,
        v = low + ((high - low) * (i + 1)) / 12;
      const n = stairs(u, outer(u)),
        f = stairs(v, outer(v));
      const l = g(u, path, 0.055),
        r = g(v, path, 0.055);
      b.quad(n, f, r, l, 0x658447);
      retaining(l, r, 4.8);
      if (i === 11) retaining(f, r, 4.8);
    }
    for (const height of [0.62, 1.08]) {
      member(
        b,
        stairs(low, q, height),
        stairs(high, q, height),
        0.048,
        0.048,
        rail,
      );
      member(
        b,
        p(low - 0.38, q, height),
        stairs(low, q, height),
        0.048,
        0.048,
        rail,
      );
      member(
        b,
        stairs(high, q, height),
        flat(high + 0.38, q, height),
        0.048,
        0.048,
        rail,
      );
    }
    for (let i = 0; i <= 6; i++) {
      const u = low + ((high - low) * i) / 6;
      member(b, stairs(u, q, -0.18), stairs(u, q, 1.08), 0.045, 0.045, rail);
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
