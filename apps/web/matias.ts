import { clamp, rng, type Network } from "../../core/network.ts";
import plan from "../../core/matias.json";
import {
  atCourt,
  axis,
  curb,
  westCurb,
  coordinates,
  kerbHeight,
  cycleAxis,
  cx,
  cz,
  pathWidth,
  zebra,
} from "../../core/matias.ts";
import type { Batch, V } from "./world.ts";

// A road frame shared by the MDT, the surveyed paint and the OSM paths.
type PointAt = (u: number, q: number, h?: number) => V;
function ground(net: Network): PointAt {
  return (u, q, h = 0) => {
    const { x, z } = atCourt(u, q);
    return [x, net.height(x, z) + h, z];
  };
}
const stone = 0xaaa79f,
  stripe = 0xf5f2df,
  rail = 0x545e62;
function bikeSymbol(b: Batch, P: PointAt, u: number, q: number, dir: number) {
  const point = (d: number, s: number) => P(u + dir * d, q + dir * s, 0.163);
  const line = (a: number, s: number, d: number, t: number) => {
    const l = Math.hypot(d - a, t - s),
      x = ((t - s) * 0.024) / l,
      y = ((a - d) * 0.024) / l;
    b.quad(
      point(a - x, s - y),
      point(a + x, s + y),
      point(d + x, t + y),
      point(d - x, t - y),
      stripe,
    );
  };
  for (const v of [-0.39, 0.39])
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * i) / 8,
        to = angle + Math.PI / 8;
      line(
        v + 0.25 * Math.cos(angle),
        0.124 + 0.18 * Math.sin(angle),
        v + 0.25 * Math.cos(to),
        0.124 + 0.18 * Math.sin(to),
      );
    }
  line(-0.39, 0.124, -0.18, -0.129);
  line(-0.18, -0.129, 0.01, 0.124);
  line(-0.39, 0.124, 0.01, 0.124);
  line(0.01, 0.124, 0.278, -0.149);
  line(0.278, -0.149, -0.18, -0.129);
  line(0.39, 0.124, 0.26, -0.236);
  line(0.26, -0.236, 0.388, -0.26);
  line(-0.22, -0.215, -0.16, -0.13);
  line(-0.31, -0.214, -0.14, -0.214);
  line(0.94, 0, 1.72, 0);
  line(1.72, 0, 1.4, -0.17);
  line(1.72, 0, 1.4, 0.17);
}
export function frontage(b: Batch, net: Network, wet: boolean) {
  const P = ground(net),
    road = wet ? 0x343b40 : 0x47494c,
    half = pathWidth / 2;
  const track = (u: number) =>
    u < 46 ? 10.85 : u > 540 ? axis(u) + 6.04 : cycleAxis(u);
  for (let u = 0; u < 562; u++) {
    const v = u + 1;
    const band = (
      l: number,
      r: number,
      L: number,
      R: number,
      h: number,
      H: number,
      c: number,
      tex = 0,
    ) => {
      const start = b.xyz.length;
      b.quad(P(u, l, h), P(v, L, H), P(v, R, H), P(u, r, h), c);
      if (tex) b.pavement.add(start, b.xyz.length, tex, cx, cz);
    };
    const a = curb(u),
      d = curb(v),
      h = kerbHeight(u),
      H = kerbHeight(v),
      p = track(u),
      n = track(v);
    const back = westCurb(u),
      next = westCurb(v);
    // Continuous west sidewalk, with dropped kerbs on both banks of the crossing.
    b.quad(
      P(u, back, -0.16),
      P(v, next, -0.16),
      P(v, next, H),
      P(u, back, h),
      0x928e87,
    );
    band(back - 0.19, back, next - 0.19, next, h + 0.009, H + 0.009, 0xd4cfc5);
    band(back - 2.16, back - 0.19, next - 2.16, next - 0.19, h, H, stone);
    band(back, back + 0.16, next, next + 0.16, 0.016, 0.016, 0x67696a);
    band(axis(u) + 3.075, a, axis(v) + 3.075, d, 0.007, 0.007, road);
    band(a - 0.184, a, d - 0.184, d, 0.017, 0.017, 0x67696a);
    b.quad(P(u, a), P(v, d), P(v, d, H), P(u, a, h), 0xaba69e);
    band(a, a + 0.21, d, d + 0.21, h + 0.008, H + 0.008, 0xd4cfc5);
    if (u < 46 || u >= 540) {
      band(a + 0.21, a + 2.42, d + 0.21, d + 2.42, h, H, stone);
      continue;
    }
    const lo = p - half,
      hi = p + half,
      LO = n - half,
      HI = n + half;
    const garden = u >= 215 && u < 244;
    band(
      a + 0.21,
      lo - 0.11,
      d + 0.21,
      LO - 0.11,
      h,
      H,
      garden ? 0x725742 : u < 212 ? 0x45484b : stone,
    );
    band(lo - 0.11, lo, LO - 0.11, LO, h, H, 0xebe4d6);
    const transition = u >= 266 && u < 304;
    band(lo, hi, LO, HI, h, H, transition ? 0x998e89 : 0x994f4a);
    if (u % 2 === 0 && !transition && !(u >= 333 && u < 339))
      band(
        p - 0.048,
        p + 0.048,
        n - 0.048,
        n + 0.048,
        h + 0.012,
        H + 0.012,
        stripe,
      );
    band(hi, hi + 0.09, HI, HI + 0.09, h, H, 0xddd4c2);
    band(hi + 0.09, hi + 1.23, HI + 0.09, HI + 1.23, h, H, 0x6c9389);
    band(hi + 1.23, hi + 2.06, HI + 1.23, HI + 2.06, h, H, stone);
    if (u >= 305) {
      const x = hi + 2.06,
        X = HI + 2.06;
      band(x, x + 2.31, X, X + 2.31, h, H, 0xb5b3ac, 1);
    }
    if (u % 18 === 4) {
      const y = P(u, a - 0.31, 0.026);
      b.quad(
        y,
        P(v - 0.41, d - 0.31, 0.026),
        P(v - 0.41, d - 0.04, 0.026),
        P(u, a - 0.04, 0.026),
        0x262a2d,
      );
      for (let j = 1; j < 8; j++) {
        const t = u + j * 0.07,
          q = curb(t);
        b.quad(
          P(t, q - 0.3, 0.029),
          P(t + 0.026, q - 0.3, 0.029),
          P(t + 0.026, q - 0.05, 0.029),
          P(t, q - 0.05, 0.029),
          rail,
        );
      }
    }
    if (u >= 245 && u < 303 && u % 2 === 1) {
      const t = 3.68;
      band(t, t + 0.16, t, t + 0.16, 0.033, 0.033, stripe);
    }
  }
  // The seven road stripes and the narrower bars across the track form one passage.
  for (const q of zebra.centres) {
    for (let u = zebra.lo; u < zebra.hi; u += 0.95) {
      const v = Math.min(zebra.hi, u + 0.95);
      b.quad(
        P(u, q - 0.25, 0.046),
        P(v, q - 0.25, 0.046),
        P(v, q + 0.25, 0.046),
        P(u, q + 0.25, 0.046),
        stripe,
      );
    }
  }
  for (let q = 4.16; q < 8.95; q += 0.54) {
    b.quad(
      P(334, q, 0.057),
      P(337.8, q, 0.057),
      P(337.8, q + 0.276, 0.057),
      P(334, q + 0.276, 0.057),
      stripe,
    );
  }
  for (const u of [74, 146, 224, 319, 359, 422, 496])
    for (const dir of [-1, 1])
      bikeSymbol(b, P, u, cycleAxis(u) + dir * 0.525, dir);
}

// Structural members with real side faces, including inclined sections.
export function member(
  b: Batch,
  a: V,
  d: V,
  w: number,
  depth: number,
  color: number,
) {
  const [x, y, z] = a,
    dx = d[0] - x,
    dy = d[1] - y,
    dz = d[2] - z;
  const h = Math.hypot(dx, dz),
    l = Math.hypot(h, dy);
  if (l < 1e-5) return;
  const c = h > 1e-6 ? dx / h : 1,
    s = h > 1e-6 ? dz / h : 0;
  const v = (p: V, i: number, j: number): V => [
    p[0] - i * s * w * 0.5 - (j * c * dy * depth * 0.5) / l,
    p[1] + (j * h * depth * 0.5) / l,
    p[2] + i * c * w * 0.5 - (j * s * dy * depth * 0.5) / l,
  ];
  for (const sign of [-1, 1]) {
    b.quad(v(a, sign, -1), v(d, sign, -1), v(d, sign, 1), v(a, sign, 1), color);
    b.quad(v(a, -1, sign), v(d, -1, sign), v(d, 1, sign), v(a, 1, sign), color);
  }
  for (const p of [a, d])
    b.quad(v(p, -1, -1), v(p, 1, -1), v(p, 1, 1), v(p, -1, 1), color);
}
// Deck relative to the upper forecourt. The local 5 m MDT interpolates
// through the ramps. Cut only the display terrain below the built surface.
export function arenaTerrain(x: number, z: number, y: number, base: number) {
  if (x < 45022 || x > 45219 || z < 11122 || z > 11465) return y;
  const { u, q } = coordinates({ x, z });
  if (u < 327 || u > 570 || q < 26 || q > 148) return y;
  const deck = base - 12.36 * clamp((u - 379.1) / 123.5, 0, 1);
  return Math.min(y, deck - 0.58 + Math.max(0, 32 - q) * 1.32);
}
function sign(b: Batch, f: PointAt) {
  // Letter strokes on the fascia, each specified on a 4 by 6 grid.
  const glyph: Record<string, string[]> = {
    G: ["41301001051636464323"],
    R: ["06003041423303", "2346"],
    A: ["060110304146", "0333"],
    N: ["06004640"],
    C: ["4130100105163645"],
    I: ["0040", "2026", "0646"],
    E: ["40000646", "0333"],
  };
  const text = "GRAN CANARIA ARENA";
  for (let j = 0; j < text.length; j++) {
    const col = (j - text.length * 0.5) * 2.18;
    const mark = (n: string, k: number) =>
      f(
        378.69,
        82 + col + Number(n[k]) * 0.35,
        17.04 - Number(n[k + 1]) * 0.414,
      );
    for (const n of glyph[text[j]] ?? [])
      for (let i = 2; i < n.length; i += 2)
        member(b, mark(n, i - 2), mark(n, i), 0.15, 0.152, 0xe9e9e3);
  }
}
export function courts(b: Batch, net: Network, detail: boolean) {
  const P = ground(net),
    base = net.groundHeight(45034, 11302.5);
  const f: PointAt = (u, q, h = 0) => {
    const { x, z } = atCourt(u, q);
    return [x, base + h, z];
  };
  const light = 0xd4cbbb,
    metal = 0x74767a;
  const groundTile = (
    u: number,
    q: number,
    v: number,
    r: number,
    h: number,
    c: number,
  ) => b.quad(P(u, q, h), P(v, q, h), P(v, r, h), P(u, r, h), c);
  // Western apron and the frame casting the repeating shadows on PNOA.
  for (let u = 50; u < 264; u += 2) {
    const Q = (d: number) => cycleAxis(d) + 3.107;
    b.quad(
      P(u, Q(u), 0.129),
      P(u + 2, Q(u + 2), 0.129),
      P(u + 2, 18.42, 0.111),
      P(u, 18.42, 0.111),
      0x585a5b,
    );
    for (let q = 18.42; q < 29.9; q += 1.95)
      groundTile(
        u,
        q,
        u + 2,
        q + 1.95,
        0.11,
        u > 194 && q < 25 ? 0x6f848b : 0x56595c,
      );
  }
  // Raised apron of the western grandstand. The filtered DEM falls
  // through the slab too early at the northern end of the canopy.
  const level = net.groundHeight(45136.125, 11595.575) + 17;
  for (let u = 68; u < 258; u += 2) {
    const deck = (u: number, q: number): V => {
      const p = P(u, q, 0.09);
      p[1] = Math.max(p[1], level - Math.max(0, 30 - q) * 0.56);
      return p;
    };
    for (let q = 24; q < 52; q += 2)
      b.quad(
        deck(u, q),
        deck(u + 2, q),
        deck(u + 2, q + 2),
        deck(u, q + 2),
        0x726f68,
      );
    for (const q of [24, 52])
      b.quad(
        P(u, q, -0.9),
        P(u + 2, q, -0.9),
        deck(u + 2, q),
        deck(u, q),
        0x82766c,
      );
  }
  for (const u of [68, 258])
    b.quad(
      P(u, 24, -0.58),
      P(u, 52, -0.58),
      f(u, 52, level - base),
      f(u, 24, level - base),
      0x867969,
    );
  const rand = rng(756948385);
  for (let i = 0; i <= 18; i++) {
    const u = 186 + i * 4.38;
    for (const q of [19.9, 27.65]) {
      member(b, P(u, q, -0.29), P(u, q, 5.25), 0.26, 0.26, 0x877e71);
      if (i < 18)
        member(b, P(u, q, 5.26), P(u + 4.38, q, 5.26), 0.23, 0.31, 0xb5a490);
    }
    member(b, P(u, 18.49, 5.61), P(u, 29.3, 5.61), 0.23, 0.48, light);
    if (detail && i < 18)
      for (const q of [21.54, 23.18, 24.82, 26.46])
        b.beam(P(u, q, 5.41), P(u + 4.38, q, 5.41), 0.071, 0x8c877f);
  }
  // Bullnose and concrete walls on the approach to the upper plaza.
  for (let u = 260; u < 335; u += 1.5) {
    const q = cycleAxis(u) + 3.1,
      r = cycleAxis(u + 1.5) + 3.1;
    b.quad(
      P(u, q, 0.09),
      P(u + 1.5, r, 0.09),
      P(u + 1.5, 18.1, 0.08),
      P(u, 18.1, 0.08),
      0xb6b1a7,
    );
    for (let v = 18.1; v < 27; v += 1.8)
      groundTile(u, v, u + 1.5, v + 1.8, 0.081, 0xc0baac);
    for (const v of [18.1, 24.8]) {
      b.quad(
        P(u, v, -0.71),
        P(u + 1.5, v, -0.71),
        P(u + 1.5, v, 0.96),
        P(u, v, 0.96),
        0x988b81,
      );
      member(b, P(u, v, 0.94), P(u + 1.5, v, 0.94), 0.34, 0.16, light);
    }
  }
  // Stair flight lengths, directions and endpoints from the two mapped ways.
  for (const [key, count, width] of [
    ["1046957684", 14, 5.25],
    ["1046957687", 12, 4.35],
  ] as const) {
    const [[a, q], [d, r]] = plan.paths[key];
    const v = (t: number, s: number, h: number) => {
      const pos = P(a + (d - a) * t, q + (r - q) * t + (s * width) / 2);
      pos[1] = h;
      return pos;
    };
    const y = P(a, q, 0.23)[1],
      Y = P(d, r, 0.22)[1];
    for (let i = 0; i < count; i++) {
      const lo = i / count,
        hi = (i + 1) / count,
        h = y + (Y - y) * lo;
      b.quad(v(lo, -1, h), v(hi, -1, h), v(hi, 1, h), v(lo, 1, h), 0xbbb8b1);
      b.quad(
        v(hi, -1, h),
        v(hi, -1, h + (Y - y) / count),
        v(hi, 1, h + (Y - y) / count),
        v(hi, 1, h),
        0x918c82,
      );
      for (const s of [-1, 1]) {
        if (i % 2 === 0) b.beam(v(lo, s, h), v(lo, s, h + 1), 0.033, rail);
        b.beam(v(lo, s, h + 1), v(hi, s, h + 1 + (Y - y) / count), 0.042, rail);
      }
    }
  }
  for (const s of [-1, 1]) {
    const north = s === 1,
      y = north ? -12.36 : 0;
    const edge = north ? 502.3 : 379.25,
      out = north ? 561 : 334;
    const n = north ? 13 : 10;
    const point = (i: number, q: number, h = 0) =>
      f(edge + ((out - edge) * i) / n, q, y + h);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 24; j++) {
        const q = 25.5 + 5 * j;
        const col = [0xc19882, 0xb99079, 0xc49b84, 0xc1987e][
          Math.floor(rand() * 4)
        ];
        b.quad(
          point(i, q),
          point(i + 1, q),
          point(i + 1, q + 5),
          point(i, q + 5),
          col,
        );
        if (detail) {
          b.quad(
            point(i, q, 0.009),
            point(i + 1, q, 0.009),
            point(i + 1, q + 0.049, 0.009),
            point(i, q + 0.049, 0.009),
            0x8b7365,
          );
          b.quad(
            point(i, q, 0.011),
            point(i, q + 5, 0.011),
            point(i + 0.014, q + 5, 0.011),
            point(i + 0.014, q, 0.011),
            0x8b7365,
          );
        }
      }
    for (const q of [25.5, 145.5]) {
      b.quad(
        f(out, q, y - 17),
        f(edge, q, y - 17),
        f(edge, q, y),
        f(out, q, y),
        0x877d76,
      );
      member(b, f(out, q, y + 0.48), f(edge, q, y + 0.48), 0.43, 1.04, light);
    }
    b.quad(
      f(out, 25.5, y - 14),
      f(out, 145.5, y - 14),
      f(out, 145.5, y),
      f(out, 25.5, y),
      0x907c6a,
    );
    if (north)
      b.quad(
        f(out, 25.5, y),
        f(out, 145.5, y),
        P(573, 145.5),
        P(573, 25.5),
        0x978e7e,
      );
  }
  for (let j = 0; j < 42; j++) {
    const u = 379.1 + (j * 123.5) / 42,
      v = 379.1 + ((j + 1) * 123.5) / 42,
      y = (-12.36 * j) / 42,
      Y = (-12.36 * (j + 1)) / 42;
    for (const [q, r] of [
      [25.5, 32.85],
      [131.3, 145.5],
    ]) {
      b.quad(f(u, q, y), f(u, r, y), f(v, r, Y), f(v, q, Y), 0x756e68);
      for (const edge of [q, r]) {
        b.quad(
          f(u, edge, y - 9),
          f(v, edge, Y - 9),
          f(v, edge, Y + 0.82),
          f(u, edge, y + 0.82),
          light,
        );
        member(
          b,
          f(u, edge, y + 0.85),
          f(v, edge, Y + 0.85),
          0.29,
          0.135,
          metal,
        );
      }
    }
  }
  // Tie the street garden to the lower walk. Retain the upper bank
  // rather than draping the court across a ten metre height difference.
  const garden = plan.paths[1299806909];
  for (let u = 335; u < 577; u += 2) {
    const v = u + 2;
    const bank = (n: number) => {
      let j = 6;
      while (j < garden.length - 2 && garden[j + 1][0] < n) j++;
      const [a, q] = garden[j],
        [b, r] = garden[j + 1];
      return q + (r - q) * clamp((n - a) / (b - a), 0, 1);
    };
    const q = bank(u),
      r = bank(v);
    const outer = (n: number) => 17.12 + 7.41 * clamp((n - 334.6) / 38.9, 0, 1);
    const xx = outer(u),
      X = outer(v);
    for (let i = 0; i < 5; i++) {
      const A = (k: number) => P(u, q + (xx - q) * k * 0.2, 0.12),
        D = (k: number) => P(v, r + (X - r) * k * 0.2, 0.12);
      b.quad(A(i), D(i), D(i + 1), A(i + 1), 0x536e25);
    }
    const a = P(u, xx, 0.12),
      d = P(v, X, 0.12);
    const ramp = (n: number) =>
      f(n, 25.5, -12.36 * clamp((n - 379.1) / 123.5, 0, 1) - 0.6);
    b.quad(a, d, ramp(v), ramp(u), 0x958877);
    member(b, a, d, 0.29, 0.16, light);
    if (u > 373) {
      const U = P(u, xx, 1.22),
        V = P(v, X, 1.22);
      member(b, a, U, 0.068, 0.071, rail);
      member(b, U, V, 0.074, 0.083, rail);
      b.beam(P(u, xx, 0.65), P(v, X, 0.65), 0.034, rail);
    }
    if (detail && u % 6 === 1) {
      // Low scrub follows the street-side edge of the mapped garden.
      const centre = q + 0.94 + rand() * 0.84;
      for (let j = 0; j < 20; j++) {
        const angle = j * 2.4,
          length = 0.32 + 0.63 * rand(),
          x = u + length * Math.cos(angle),
          z = centre + length * Math.sin(angle);
        const mid = P((x + u) * 0.5, (z + centre) * 0.5, 0.51 + 0.4 * rand());
        const color = [0x697136, 0x718341, 0x435729, 0x9b934e][j % 4];
        b.tri(
          P(u, centre, 0.09),
          [mid[0] + 0.091, mid[1], mid[2] + 0.056],
          P(x, z, 0.29 + rand() * 0.45),
          color,
        );
        b.tri(
          P(u, centre, 0.09),
          [mid[0] - 0.091, mid[1], mid[2] - 0.056],
          P(x, z, 0.29 + rand() * 0.41),
          color,
        );
      }
    }
  }
  const [west, east] = plan.north;
  const dark = (u: number, q: number) => f(u, q, -12.314);
  b.quad(
    dark(514, 83),
    dark(523, west),
    dark(550, west),
    dark(550, east),
    0x525453,
  );
  b.quad(
    dark(514, 83),
    dark(550, east),
    dark(523, east),
    dark(514, 117),
    0x525453,
  );
  b.quad(
    dark(550, west),
    dark(558, 103),
    dark(558, east),
    dark(550, east),
    0x525453,
  );
  for (const [u, q, z] of [
    [514, 83, 117],
    [523, west, east],
    [550, west, east],
    [558, 103, east],
  ]) {
    member(b, dark(u, q), dark(u, z), 0.14, 0.084, 0x707374);
  }
  for (const [a, q, d, r] of [
    [514, 83, 523, west],
    [523, west, 550, west],
    [550, west, 558, 103],
    [514, 117, 523, east],
    [523, east, 558, east],
  ])
    member(b, dark(a, q), dark(d, r), 0.27, 0.086, 0xaaa593);
  const edge = plan.paths[1299806910];
  for (let j = 1; j < 3; j++) {
    const [u, q] = edge[j],
      [v, r] = edge[j + 1];
    const g = (i: number) => f(u + i * (v - u), q + i * (r - q), -12.31);
    b.quad(g(0), g(1), P(578, r, 0.22), P(578, q, 0.22), 0x536e25);
    member(b, g(0), g(1), 0.29, 0.21, light);
  }
  // Square flush rooflights on the south forecourt.
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 5; j++) {
      const u = 347 + i * 9,
        q = 38 + j * 21;
      member(
        b,
        f(u, q - 1.08, 0.067),
        f(u, q + 1.08, 0.067),
        2.16,
        0.124,
        0x806956,
      );
      member(
        b,
        f(u, q - 0.98, 0.14),
        f(u, q + 0.98, 0.14),
        1.96,
        0.05,
        0xbec5c8,
      );
    }
  if (detail) sign(b, f);
  for (let u = 48; u <= 532; u += 27.5) {
    const q = cycleAxis(u) - 1.24;
    if (u > 262 && u < 306) continue;
    const base = P(u, q, -0.02);
    member(b, base, P(u, q, 7.58), 0.102, 0.102, 0x717075);
    member(b, P(u, q, 7.45), P(u, q - 2.85, 7.96), 0.079, 0.088, metal);
    member(b, P(u, q - 2.59, 7.93), P(u, q - 3.45, 7.93), 0.251, 0.11, rail);
    member(
      b,
      P(u, q - 2.68, 7.86),
      P(u, q - 3.38, 7.86),
      0.19,
      0.047,
      0xffefd7,
    );
  }
}

// Long, narrow OSM building immediately behind the cemetery wall. Keep
// its exact projected footprint. Step the coping with the street grade.
const outlines = new Set(plan.rows.map((points) => points.join(",")));
export function cemeteryRow(row: number[]) {
  return (
    row[1] > 449000 &&
    row[1] < 450400 &&
    row[2] > 112000 &&
    row[2] < 117500 &&
    outlines.has(row.slice(1).join(","))
  );
}
export function isWest(row: number[]) {
  return (
    row.length === plan.west.length + 1 &&
    plan.west.every((v, i) => row[i + 1] === v)
  );
}
export function westBuilding(b: Batch, row: number[], net: Network) {
  if (!isWest(row)) return false;
  const P = ground(net),
    [a, d, c, e] = plan.paths[834348985];
  const side = (
    first: number[],
    last: number[],
    i: number,
    h: number,
    inset = 0,
  ) => {
    const t = i / 72;
    return P(
      first[0] + (last[0] - first[0]) * t,
      first[1] + (last[1] - first[1]) * t + inset,
      h,
    );
  };
  const F = (i: number, h: number, k = 0) => side(c, d, i, h, k);
  const R = (i: number, h: number) => side(e, a, i, h);
  for (let i = 0; i < 72; i++) {
    const j = i + 1;
    b.quad(F(i, -0.85), F(j, -0.85), F(j, 3.37), F(i, 3.37), 0xb9aa95);
    b.quad(R(i, -0.85), R(j, -0.85), R(j, 3.37), R(i, 3.37), 0xb0a08d);
    b.quad(F(i, 3.37), F(j, 3.37), R(j, 3.37), R(i, 3.37), 0x948f88);
    member(b, F(i, 3.38), F(j, 3.38), 0.36, 0.18, 0xd5c8b3);
    member(b, F(i, 3.23, 0.12), F(j, 3.23, 0.12), 0.054, 0.112, 0x71675e);
    member(b, F(i, 0.3, 0.085), F(j, 0.3, 0.085), 0.216, 0.64, 0x766f68);
    if (i % 2 === 0) {
      member(b, F(i, 0.15, 0.087), F(i, 3.28, 0.087), 0.31, 0.27, 0xd1c4af);
      member(b, F(i, 3.26, 0.162), F(i, 0.21, 0.162), 0.083, 0.086, rail);
      for (const h of [0.72, 2.77])
        member(
          b,
          F(i, h, 0.196),
          F(i, h + 0.053, 0.196),
          0.107,
          0.11,
          0x36393a,
        );
    }
    if (i % 4 === 0) {
      member(
        b,
        F(i + 0.16, 0.83, 0.11),
        F(i + 0.16, 1.35, 0.11),
        0.46,
        0.17,
        0x7d7e78,
      );
      for (let n = 0; n < 6; n++)
        member(
          b,
          F(i + 0.13, 1.08 + 0.041 * n, 0.2),
          F(i + 0.19, 1.08 + 0.041 * n, 0.2),
          0.03,
          0.019,
          0x393e42,
        );
    }
  }
  for (const i of [0, 72])
    b.quad(R(i, -0.8), F(i, -0.8), F(i, 3.37), R(i, 3.37), 0xb9aa95);
  return true;
}
