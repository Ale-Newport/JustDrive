import plan from "../../core/lazaro.json";
import { clamp, rng, type Network } from "../../core/network.ts";
import { divider, island, uv, verge, markings } from "../../core/lazaro.ts";

import type { Batch, V } from "./world.ts";

type Pair = [number, number];
type Sample = { u: number; v: number; d: number };

export function buildJunction(
  b: Batch,
  net: Network,
  wet: boolean,
  detail: boolean,
) {
  const paint = 0xe8e5d8,
    asphalt = wet ? 0x343b40 : 0x47494c;
  const point = (u: number, v: number, h = 0.018): V => {
    const p = uv(u, v);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const sample = (u: number, v: number): Sample => ({ u, v, d: verge(u, v) });
  const level = ({ u, v }: Sample) => {
    const north = Math.abs(v) > Math.abs(u);
    const station = north
      ? Math.abs(v) - 33.65
      : Math.abs(u) - (u > 0 ? 27.5 : 30.4);
    return 0.039 + 0.122 * clamp(Math.abs(station) - 1.9, 0, 1);
  };
  // March each triangle at the kerb line. The carriageway and pavement
  // share identical edge points, including the ramps for the zebra crossings.
  function tile(tri: Sample[]) {
    const face = (nodes: Sample[], walk: boolean) => {
      const vertices = nodes.map((p) =>
        point(p.u, p.v, walk ? level(p) : 0.018),
      );
      for (let i = 2; i < nodes.length; i++)
        b.tri(
          vertices[0],
          vertices[i - 1],
          vertices[i],
          walk ? 0xaaa79f : asphalt,
        );
    };
    const road: Sample[] = [],
      foot: Sample[] = [],
      edge: Sample[] = [];
    for (let i = 0; i < 3; i++) {
      const a = tri[i],
        z = tri[(i + 1) % 3];
      (a.d < 0 ? road : foot).push(a);
      if (a.d < 0 === z.d < 0) continue;
      const t = a.d / (a.d - z.d);
      const p = { u: a.u + (z.u - a.u) * t, v: a.v + (z.v - a.v) * t, d: 0 };
      edge.push(p);
      road.push(p);
      foot.push(p);
    }
    if (road.length) face(road, false);
    if (foot.length) face(foot, true);
    if (edge.length === 2) {
      const f = (p: Sample, t: number, h: number) => {
        const nx = verge(p.u + 0.1, p.v) - verge(p.u - 0.1, p.v);
        const nz = verge(p.u, p.v + 0.1) - verge(p.u, p.v - 0.1);
        const scale = t / Math.max(0.001, Math.hypot(nx, nz));
        return point(p.u + nx * scale, p.v + nz * scale, h);
      };
      const [a, z] = edge;
      const strip = (
        lo: number,
        hi: number,
        low: number,
        high: number,
        col: number,
        raised = false,
      ) => {
        const y = raised ? level(a) : 0,
          w = raised ? level(z) : 0;
        b.quad(
          f(a, lo, y + low),
          f(z, lo, w + low),
          f(z, hi, w + high),
          f(a, hi, y + high),
          col,
        );
      };
      b.quad(
        f(a, 0, 0),
        f(z, 0, 0),
        f(z, 0, level(z) + 0.012),
        f(a, 0, level(a) + 0.012),
        0x726e69,
      );
      strip(0, 0.21, 0.012, 0.014, 0xd2cfc3, true);
      strip(-0.18, 0, 0.033, 0.034, 0x676760);
      strip(-0.37, -0.25, 0.046, 0.046, 0xdad7ca);
    }
  }
  const stride = detail ? 0.75 : 1;
  for (let u = -42; u < 42; u += stride)
    for (let v = -42; v < 42; v += stride) {
      if (verge(u + stride / 2, v + stride / 2) > 2.7) continue;
      const a = sample(u, v),
        c = sample(u + stride, v),
        d = sample(u + stride, v + stride),
        e = sample(u, v + stride);
      tile([a, c, d]);
      tile([a, d, e]);
    }
  const line = (
    [x, z]: Pair,
    [X, Z]: Pair,
    w: number,
    color = paint,
    h = 0.055,
  ) => {
    const l = Math.hypot(X - x, Z - z),
      n = Math.ceil(l / 0.75);
    const p = (j: number, k: number) =>
      point(
        x + ((X - x) * j) / n - ((Z - z) * k * w) / (2 * l),
        z + ((Z - z) * j) / n + ((X - x) * k * w) / (2 * l),
        h,
      );
    for (let i = 0; i < n; i++)
      b.quad(p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1), color);
  };
  const arc = (r: number, a: number, h: number) =>
    point(r * Math.sin(a), -r * Math.cos(a), h);
  const random = rng(1191300860);
  for (let i = 0; i < 120; i++) {
    const a = (i * Math.PI) / 60,
      z = ((i + 1) * Math.PI) / 60;
    const ring = (r: number, h: number, R: number, H: number, c: number) =>
      b.quad(arc(r, a, h), arc(r, z, h), arc(R, z, H), arc(R, a, H), c);
    ring(island, 0.008, island, 0.144, 0x81766b);
    ring(island, 0.144, island - 0.22, 0.157, i % 3 ? 0xd4cdc1 : 0xbfb8ab);
    ring(island + 0.06, 0.045, island + 0.19, 0.045, paint);
    ring(island - 0.22, 0.157, island - 0.25, 0.104, 0x594f42);
    if (i % 15 < 5) ring(divider, 0.05, divider + 0.14, 0.05, paint);
    for (let j = 0; j < 5; j++) {
      const radius = (k: number) => (k * (island - 0.24)) / 5;
      const y = (k: number) => 0.115 + 0.17 * (1 - k / 5);
      ring(
        radius(j),
        y(j),
        radius(j + 1),
        y(j + 1),
        [0x886e52, 0x755941, 0x795b43, 0x775944][Math.floor(random() * 4)],
      );
    }
  }
  if (detail)
    for (let i = 0; i < 550; i++) {
      const r = (island - 0.5) * Math.sqrt(random()),
        a = 2 * Math.PI * random();
      const u = r * Math.sin(a),
        v = r * Math.cos(a);
      const radius = 0.035 + random() ** 3 * 0.17,
        h = 0.29 - 0.031 * r;
      const dark = random() < 0.65,
        top = point(u, v, h + radius * (0.37 + random()));
      for (let j = 0; j < 5; j++) {
        const side = (k: number) =>
          point(
            u + Math.cos(k * 1.257 + a) * radius,
            v + Math.sin(k * 1.257 + a) * radius,
            h - 0.008,
          );
        b.tri(side(j), side(j + 1), top, dark ? 0x574339 : 0x997d60);
      }
    }
  for (const { a, b: end, width } of markings) line(a, end, width);
}

// Secondary detail read from the same orthophoto. These parking rows only
// populate the scenery. No changes to access rights or available roads.
const rows = [
  { u: -14.8, start: 28, count: 8 },
  { u: 29, start: -65, count: 8 },
  { u: 45, start: -65, count: 8 },
  { u: 61, start: -62, count: 7 },
  { u: -27, start: -69, count: 8 },
];
const pitch = 2.7;
export function lotOccupancy(net: Network) {
  const seed = rng(159312032),
    models = [5, 4, 8, 1, 7, 9, 10, 2];
  return rows.flatMap(({ u, start, count }) => {
    const spots = [];
    for (let i = 0; i < count; i++) {
      const p = uv(u, start + pitch * i);
      const index = models[Math.floor(seed() * models.length)],
        sign = seed() > 0.4 ? 1 : -1;
      if (seed() > 0.56 || net.nearest(p, 8).d < 5) continue;
      spots.push({ ...p, index, yaw: p.yaw + (sign * Math.PI) / 2 });
    }
    return spots;
  });
}

export function surroundings(b: Batch, net: Network, detail: boolean) {
  const at = (u: number, v: number, h = 0): V => {
    const { x, z } = uv(u, v);
    return [x, net.height(x, z) + h, z];
  };
  for (const { u, start, count } of rows) {
    for (let i = 0; i < count; i++) {
      const v = start + pitch * (i - 0.5),
        h = 0.017;
      b.quad(
        at(u - 2.7, v),
        at(u + 2.7, v),
        at(u + 2.7, v + pitch),
        at(u - 2.7, v + pitch),
        0x6a6b69,
      );
      b.quad(
        at(u - 2.61, v, h),
        at(u + 2.61, v, h),
        at(u + 2.61, v + 0.07, h),
        at(u - 2.61, v + 0.07, h),
        0xd3cfc3,
      );
    }
  }
  // The fitted arcs are separated by a straight apron. Only the horizontal
  // outlines can be recovered. The stage and tier heights are illustrative.
  const { front, rear, inner } = plan.plaza;
  const level = at(rear.u, rear.v)[1] + 0.9;
  const stone = 0xd4b992,
    cap = 0xe6d4af,
    shadow = 0x9b7c58;
  const compass = Math.atan2(front.v - rear.v, front.u - rear.u);
  const steps = detail ? 64 : 32;
  const edge = (bank: typeof front, r: number, a: number, h: number): V => {
    const p = at(bank.u + r * Math.cos(a), bank.v + r * Math.sin(a));
    p[1] = Math.max(p[1] - 0.12, level) + h;
    return p;
  };
  for (const bank of [front, rear]) {
    for (let j = 0; j < steps; j++) {
      const a = compass + Math.PI * (j / steps + (bank === front ? -0.5 : 0.5)),
        z = a + Math.PI / steps;
      const ring = (r: number, h: number, R: number, H: number, c: number) =>
        b.quad(
          edge(bank, r, a, h),
          edge(bank, r, z, h),
          edge(bank, R, z, H),
          edge(bank, R, a, H),
          c,
        );
      b.tri(
        edge(bank, 0, 0, 0),
        edge(bank, bank.r, a, 0),
        edge(bank, bank.r, z, 0),
        stone,
      );
      ring(bank.r, 0, bank.r + 3.7, 0, 0x948679);
      ring(bank.r + 3.7, 0, bank.r + 3.7, -3.3, shadow);
      if (bank === rear) {
        ring(0, 0.5, inner.r, 0.5, cap);
        ring(inner.r, 0.5, inner.r, 1.43, shadow);
        ring(inner.r, 1.43, inner.r + 0.42, 1.43, cap);
        ring(inner.r + 0.42, 1.43, inner.r + 0.42, 0, stone);
        ring(rear.r - 0.38, 0, rear.r - 0.38, 1.1, shadow);
        ring(rear.r - 0.38, 1.1, rear.r, 1.1, cap);
        ring(rear.r, 1.1, rear.r, 0, shadow);
      } else {
        for (let tier = 0; tier < 5; tier++) {
          const r = bank.r - 4 + tier * 0.8,
            h = tier * 0.245,
            H = h + 0.245;
          ring(r, h, r, H, shadow);
          ring(r, H, r + 0.8, H, tier % 2 ? stone : cap);
        }
        ring(bank.r, 1.225, bank.r, 0, shadow);
      }
    }
  }
  for (const s of [-1, 1]) {
    const a = compass + (s * Math.PI) / 2;
    const f = (t: number, u: number, h = 0) =>
      edge(
        {
          u: rear.u + (front.u - rear.u) * t,
          v: rear.v + (front.v - rear.v) * t,
          r: 0,
        },
        u,
        a,
        h,
      );
    for (let j = 0; j < 6; j++) {
      const lo = j / 6,
        hi = (j + 1) / 6;
      b.quad(f(lo, 0), f(hi, 0), f(hi, 14.8), f(lo, 14.8), stone);
      b.quad(f(lo, 14.8), f(hi, 14.8), f(hi, 18.5), f(lo, 18.5), 0x948679);
      b.quad(
        f(lo, 18.5),
        f(hi, 18.5),
        f(hi, 18.5, -3.3),
        f(lo, 18.5, -3.3),
        shadow,
      );
    }
    b.quad(f(0, 0, 0.5), f(0, inner.r, 0.5), f(0, inner.r), f(0, 0), shadow);
    for (let tier = 0; tier < 5; tier++) {
      const r = 10.8 + tier * 0.8,
        h = 0.245 * (tier + 1);
      b.quad(f(1, r, h), f(1, r + 0.8, h), f(1, r + 0.8), f(1, r), shadow);
    }
  }
  // Continue the park-side pavement up to the next bend. The transverse
  // strip joins the generic kerb even at the service-road junction.
  for (let i = 41; i < 91; i++) {
    const atEdge = (v: number, u: number, h: number) =>
      at(u + 0.475 - 0.003 * v, v, h);
    const strip = (a: number, h: number, z: number, H: number, color: number) =>
      b.quad(
        atEdge(i, a, h),
        atEdge(i + 1, a, h),
        atEdge(i + 1, z, H),
        atEdge(i, z, H),
        color,
      );
    strip(3.12, -0.55, 3.12, 0.156, 0x938776);
    strip(3.12, 0.156, 3.35, 0.156, 0xd4cfc5);
    strip(3.35, 0.144, 8.85, 0.144, 0xaaa79f);
    strip(8.85, 0.144, 8.85, -0.75, 0x897d6d);
  }
  // Low railings with masonry plinths behind the pavement.
  const rail = (a: Pair, z: Pair, count: number) => {
    for (let i = 0; i < count; i++) {
      const p = (j: number, h: number) =>
        at(
          a[0] + ((z[0] - a[0]) * j) / count,
          a[1] + ((z[1] - a[1]) * j) / count,
          h,
        );
      b.quad(
        p(i, -0.63),
        p(i, 0.46),
        p(i + 1, 0.46),
        p(i + 1, -0.63),
        0xa5977b,
      );
      b.beam(p(i, 0.49), p(i + 1, 0.49), 0.091, 0xd3c3a9);
      for (const y of [0.66, 1.36])
        b.beam(p(i, y), p(i + 1, y), 0.027, 0x354742);
      for (let j = 0; j < (detail ? 12 : 4); j++) {
        const k = i + j / (detail ? 12 : 4);
        b.beam(p(k, 0.47), p(k, 1.37), j ? 0.015 : 0.048, 0x394741);
      }
    }
  };
  rail([10, -28], [12.25, -69], 18);
  rail([10.3, 25], [8.65, 46], 9);
  rail([8.65, 46], [9.1, 82], 16);
  // Tapered lighting masts form a pair along the median of Lomo San Lázaro.
  for (const [u, v] of [
    [22, -1.7],
    [-23, 2.77],
  ]) {
    const metal = 0x677076;
    for (let j = 0; j < 8; j++) {
      const r = (i: number, h: number, w: number) =>
        at(
          u + w * Math.cos((i * Math.PI) / 4),
          v + w * Math.sin((i * Math.PI) / 4),
          h,
        );
      b.quad(
        r(j, 0, 0.129),
        r(j + 1, 0, 0.129),
        r(j + 1, 8, 0.067),
        r(j, 8, 0.067),
        metal,
      );
    }
    for (const sign of [-1, 1]) {
      const p = at(u, v, 8);
      const pt = (d: number, h: number): V => {
        const [x, , z] = at(u, v + sign * d);
        return [x, p[1] + h, z];
      };
      b.beam(p, pt(1.2, 0.53), 0.046, metal);
      b.beam(pt(1.2, 0.53), pt(2.4, 0.53), 0.045, metal);
      b.beam(pt(2.16, 0.52), pt(2.94, 0.52), 0.145, 0x47515a);
      b.beam(pt(2.25, 0.42), pt(2.88, 0.42), 0.095, 0xf5ebca);
    }
  }
}
