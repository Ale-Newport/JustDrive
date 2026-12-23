import { streetLens } from "./street-lighting.ts";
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
  arenaCrossings,
  arenaStart,
  arenaEnd,
  crossOffset,
} from "../../core/matias.ts";
import { arenaMask, markPanel } from "./arena-mask.ts";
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
  const angle = Math.atan(cycleAxis(u + 0.5) - cycleAxis(u - 0.5));
  const c = Math.cos(angle) * dir,
    k = Math.sin(angle) * dir;
  const point = (d: number, s: number) =>
    P(u + c * d - k * s, q + k * d + c * s, 0.151);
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
  b.paint = arenaMask();
  // Do not straddle atlas boundaries. Additional pieces follow both
  // slopes of the lowered kerbs and the lay-by entrance.
  const stations = [arenaStart];
  for (let u = Math.ceil(arenaStart); u < arenaEnd; u++) {
    stations.push(u);
    if (
      u < 5 ||
      (u >= 276 && u < 283) ||
      (u >= 331 && u < 341) ||
      (u >= 556 && u < 568)
    )
      stations.push(u + 0.25, u + 0.5, u + 0.75);
  }
  stations.push(arenaEnd);
  for (let j = 1; j < stations.length; j++) {
    const u = stations[j - 1],
      v = stations[j];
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
      if (tex === -4) markPanel(b.pavement, b.xyz.length, u, v, l, r, L, R);
      else if (tex === -3) b.pavement.panel(b.xyz.length, -3, u, v, l, L, r, R);
      else if (tex) b.pavement.add(start, b.xyz.length, tex, cx, cz);
    };
    const a = curb(u),
      d = curb(v),
      h = kerbHeight(u),
      H = kerbHeight(v),
      p = cycleAxis(u),
      n = cycleAxis(v);
    const back = westCurb(u),
      next = westCurb(v);
    const tactile = kerbHeight((u + v) * 0.5) < 0.055;
    const edge = 0x686967;
    // Flush enamel and gutters share the grade of the full road.
    band(back, back + 0.16, next, next + 0.16, 0, 0, edge, -4);
    band(back + 0.16, axis(u), next + 0.16, axis(v), 0, 0, road, -4);
    band(axis(u), a - 0.18, axis(v), d - 0.18, 0, 0, road, -4);
    band(a - 0.18, a, d - 0.18, d, 0, 0, edge, -4);
    // Continuous west sidewalk with three lowered landings.
    b.quad(
      P(u, back, -0.16),
      P(v, next, -0.16),
      P(v, next, H),
      P(u, back, h),
      0x928e87,
    );
    band(back - 0.19, back, next - 0.19, next, h + 0.009, H + 0.009, 0xd4cfc5);
    band(back - 2.16, back - 1.11, next - 2.16, next - 1.11, h, H, stone, 2);
    band(
      back - 1.11,
      back - 0.19,
      next - 1.11,
      next - 0.19,
      h,
      H,
      tactile ? 0xc99d72 : stone,
      tactile ? -3 : 2,
    );
    b.quad(P(u, a), P(v, d), P(v, d, H), P(u, a, h), 0xaba69e);
    band(a, a + 0.21, d, d + 0.21, h + 0.008, H + 0.008, 0xd4cfc5);
    if (u < 38) {
      band(
        a + 0.21,
        a + 1.14,
        d + 0.21,
        d + 1.14,
        h,
        H,
        tactile ? 0xc99d72 : stone,
        tactile ? -3 : 2,
      );
      const flare = (s: number) =>
        Math.max(0, Math.min(1, (s - 17) / 21)) ** 1.3;
      band(
        a + 1.14,
        a + 2.42 + 9 * flare(u),
        d + 1.14,
        d + 2.42 + 9 * flare(v),
        h,
        H,
        stone,
        2,
      );
      if (u >= 17) {
        const edge = (s: number) => curb(s) + 2.42 + 9 * flare(s);
        b.quad(
          P(u, edge(u), h),
          P(v, edge(v), H),
          P(v, edge(v), -0.51),
          P(u, edge(u), -0.51),
          0xb2aba4,
        );
      }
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
      tactile ? 0xc99d72 : garden ? 0x725742 : u < 212 ? 0x45484b : stone,
      tactile ? -3 : garden || u < 212 ? 0 : 1,
    );
    band(lo - 0.11, lo, LO - 0.11, LO, h, H, 0xebe4d6);
    const transition = u >= 266 && u < 304;
    band(lo, hi, LO, HI, h, H, transition ? 0x998e89 : 0x994f4a);
    if (Math.floor(u) % 2 === 0 && !transition && !tactile)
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
    band(hi + 1.23, hi + 2.06, HI + 1.23, HI + 2.06, h, H, stone, 2);
    if (u >= 305) {
      const x = hi + 2.06,
        X = HI + 2.06;
      band(x, x + 2.31, X, X + 2.31, h, H, 0xb5b3ac, 1);
    }
    if (u % 18 === 4 && v - u === 1 && !tactile) {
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
  }
  // The two groups on the cycle path follow the slope of the landings.
  for (const s of arenaCrossings)
    for (const [q, width] of s.bike ?? []) {
      const point = (t: number, d: number) => {
        const [u, r] = crossOffset(s, t, q + d * width * 0.5);
        return P(u, r, kerbHeight(u) + 0.014);
      };
      for (let t = s.lo; t < s.hi; t += 0.5) {
        const v = Math.min(t + 0.5, s.hi);
        b.quad(point(t, -1), point(v, -1), point(v, 1), point(t, 1), stripe);
      }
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
  if (u < 327 || u > 578 || q < 22 || q > 150) return y;
  const deck = base - 12.36 * clamp((u - 379.1) / 123.5, 0, 1);
  const ceiling = deck - 0.98 + Math.max(0, 25.5 - q) * 0.38;
  // Ease the cut back to the original surface under the garden.
  const blend = clamp((u - 566) / 12, 0, 1);
  return Math.min(y, ceiling + blend * (y - ceiling));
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
  // Raised planting bed west of the stadium forecourt. The boundary
  // comes from the OSM polygon, individual succulents are procedural.
  const bed = plan.paths[1214576057];
  for (let i = 1; i < bed.length; i++) {
    const [u, q] = bed[i - 1],
      [v, r] = bed[i];
    const n = Math.ceil(Math.hypot(v - u, r - q) / 1.5);
    const point = (t: number, h: number) =>
      P(u + ((v - u) * t) / n, q + ((r - q) * t) / n, h);
    for (let k = 0; k < n; k++) {
      member(b, point(k, 0.218), point(k + 1, 0.218), 0.145, 0.192, 0xa69b85);
      member(b, point(k, 0.321), point(k + 1, 0.321), 0.186, 0.042, light);
    }
  }
  if (detail) {
    const leaves = rng(1214576057);
    for (let j = 0; j < 52; j++) {
      const u = 215.72 + j * 0.525,
        q = 4.64 + leaves() * 3.24;
      const size = 0.36 + leaves() * 0.51;
      for (let k = 0; k < 15; k++) {
        const a = k * 2.4 + u,
          r = size * (0.87 - k * 0.038),
          x = r * Math.cos(a),
          z = r * Math.sin(a);
        const point = (f: number, off: number, h: number) =>
          P(u + f * x - off * z, q + f * z + off * x, 0.15 + h * size);
        const tip = point(1, 0, 0.28 + 0.073 * k);
        const color = [0x6f813b, 0x446438, 0x9b9d53, 0x77865a][k % 4];
        b.tri(point(0, 0, 0), point(0.57, 0.158, 0.48 + 0.042 * k), tip, color);
        b.tri(
          point(0, 0, 0),
          point(0.57, -0.158, 0.44 + 0.042 * k),
          tip,
          color,
        );
      }
    }
  }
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
    if (!north) {
      // A retaining wall carries the high plaza down to the local ground.
      // Let the foot follow the MDT along the full 120 m frontage.
      for (let q = 25.5; q < 145.5; q += 2.5) {
        const base = (r: number) => P(out, r, -1.34);
        b.quad(base(q), base(q + 2.5), f(out, q + 2.5), f(out, q), 0x907c6a);
        const top = (r: number, h: number) => f(out - 0.08, r, h);
        member(b, top(q, 0.06), top(q + 2.5, 0.06), 0.24, 0.19, light);
        member(b, top(q, 0.08), top(q, 1.08), 0.068, 0.068, rail);
        member(b, top(q, 1.08), top(q + 2.5, 1.08), 0.102, 0.098, rail);
        if (detail) {
          b.beam(top(q, 0.54), top(q + 2.5, 0.54), 0.034, rail);
          const foot = base(q);
          member(
            b,
            [foot[0] - 0.08, foot[1], foot[2]],
            top(q, -0.05),
            0.091,
            0.13,
            0x685f59,
          );
        }
      }
    }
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
  // Follow the mapped garden edge. Keep its western tip on the deck,
  // then grade each transverse section down or up to the surrounding land.
  const border = plan.paths[1299806910].slice(1, 8);
  const knots = [25.5, ...border.map(([, q]) => q), 145.5];
  for (let j = 1; j < knots.length; j++) {
    const a = knots[j - 1],
      z = knots[j];
    const n = Math.ceil((z - a) / 2.5);
    const garden = j > 1 && j < knots.length - 1;
    const edge = (i: number) =>
      garden
        ? border[j - 2][0] + ((border[j - 1][0] - border[j - 2][0]) * i) / n
        : 561;
    const q = (i: number) => a + ((z - a) * i) / n;
    const join = (i: number) => f(edge(i), q(i), -12.31);
    const end = (i: number) => P(578, q(i), 0.18);
    const point = (i: number, k: number): V => {
      const v = q(i),
        u = Math.max(561, edge(i));
      const p = join(i),
        d = end(i);
      return f(
        u + ((578 - u) * k) / 6,
        v,
        p[1] - base + ((d[1] - p[1]) * k) / 6,
      );
    };
    for (let i = 0; i < n; i++) {
      if (garden) member(b, join(i), join(i + 1), 0.29, 0.21, light);
      for (const side of [-1, 1]) {
        const left = side > 0 ? Math.max : Math.min;
        const x = left(561, edge(i)),
          X = left(561, edge(i + 1));
        if (x === 561 && X === 561) continue;
        b.quad(
          f(561, q(i), -12.31),
          f(561, q(i + 1), -12.31),
          f(X, q(i + 1), -12.31),
          f(x, q(i), -12.31),
          side > 0 ? 0xba957f : 0x536e25,
        );
      }
      for (let k = 0; k < 6; k++)
        b.quad(
          point(i, k),
          point(i + 1, k),
          point(i + 1, k + 1),
          point(i, k + 1),
          garden ? 0x536e25 : 0x978e7e,
        );
      // The ground grid lies below the sampled MDT surface.
      b.quad(
        end(i),
        end(i + 1),
        P(578, q(i + 1), -1.42),
        P(578, q(i), -1.42),
        0x89765a,
      );
    }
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
    b.lamps.push(P(u, q - 3.03, 7.79));
    member(b, P(u, q - 2.59, 7.93), P(u, q - 3.45, 7.93), 0.251, 0.11, rail);
    member(
      b,
      P(u, q - 2.68, 7.86),
      P(u, q - 3.38, 7.86),
      0.19,
      0.047,
      streetLens(0xffefd7),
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
