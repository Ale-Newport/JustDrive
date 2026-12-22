import type { Batch, V } from "./world.ts";
import type { Network } from "../../core/network.ts";
type Frame = (u: number, v: number, h: number) => V;

// Modelled finishes on the walks between the two OSM service roads.
// The centre lines are imported. Apron widths, falls and stonework are estimates.
export function sidewalk(
  b: Batch,
  frame: Frame,
  from: number,
  to: number,
  q: number,
  lowStart: boolean,
  lowEnd: boolean,
  depth = 4.85,
) {
  // Mirror the same construction details along the park frontage.
  const west = q > 0;
  const f: Frame = west ? (u, v, h) => frame(u, -v, h) : frame;
  q = -Math.abs(q);
  const edge = (u: number, h: number) =>
    (lowStart && u === from) || (lowEnd && u === to) ? 0.02 : h;
  const strip = (
    left: number,
    right: number,
    h: number,
    H: number,
    c: number,
  ) => {
    b.quad(
      f(from, left, edge(from, h)),
      f(from, right, edge(from, H)),
      f(to, right, edge(to, H)),
      f(to, left, edge(to, h)),
      c,
    );
  };
  strip(q, q - 0.18, 0.101, 0.144, 0xded7c7);
  strip(q - 0.18, q - 0.29, 0.144, 0.137, 0xbfb8ab);
  strip(q - 0.29, q - depth, 0.126, 0.122, 0xaaa79f);
  strip(q, q + 0.23, 0.014, 0.003, 0x797976);
  strip(q, q, 0, 0.104, 0xb2aba1);
  b.quad(
    f(from, q - depth, -0.72),
    f(to, q - depth, -0.72),
    f(to, q - depth, edge(to, 0.122)),
    f(from, q - depth, edge(from, 0.122)),
    0x897d6d,
  );
  if (lowStart || lowEnd) return;
  for (let u = from; u < to - 0.04; u += 0.99) {
    b.quad(
      f(u, q, 0.104),
      f(u, q - 0.18, 0.147),
      f(u + 0.013, q - 0.18, 0.147),
      f(u + 0.013, q, 0.104),
      0x72695f,
    );
  }
  if (from % 24 === 12 && to - from > 0.81) {
    const grate = (a: number, end: number, h: number, c: number) =>
      b.quad(
        f(a, q + 0.05, h),
        f(a, q + 0.39, h),
        f(end, q + 0.39, h),
        f(end, q + 0.05, h),
        c,
      );
    grate(from, from + 0.64, 0.021, 0x202327);
    for (let i = 0; i < 8; i++)
      grate(from + 0.08 * i, from + 0.08 * i + 0.036, 0.025, 0x616362);
  }
}

// A frame aligned with the planting strip. Preserve the mapped trunk origins.
export function treeWell(
  b: Batch,
  net: Network,
  x: number,
  z: number,
  west: boolean,
  cos = 0.98157,
  sin = 0.1906,
) {
  const half = west ? 0.61 : 0.49;
  const pt = (u: number, v: number, h: number): V => {
    const a = x + cos * u - sin * v,
      d = z + sin * u + cos * v;
    return [a, net.height(a, d) + h, d];
  };
  const rect = (
    l: number,
    r: number,
    a: number,
    d: number,
    h: number,
    color: number,
  ) => b.quad(pt(l, a, h), pt(r, a, h), pt(r, d, h), pt(l, d, h), color);
  rect(-half - 0.055, half + 0.055, -0.76, 0.76, 0.147, 0x847968);
  rect(-half, half, -0.705, 0.705, 0.151, 0x3e382e);
  for (const sign of [-1, 1]) {
    rect(half * sign, (half - 0.065) * sign, -0.7, 0.7, 0.159, 0x565654);
    for (let j = 0; j < 7; j++) {
      const u = (0.65 - j * 0.095) * sign;
      const slot = j > 3 ? 0.52 * half : 0;
      for (const side of [-1, 1])
        rect(
          slot * side,
          (half - 0.05) * side,
          u,
          u + 0.044 * sign,
          0.164,
          0x555750,
        );
    }
  }
}

export function hoyaBlock(raw: number[]) {
  // map-261220. First two vertices and vertex count identify each four-storey
  // building, so adjacent footprints do not inherit the same facade.
  return (
    raw.length === 73 &&
    raw[0] === 124 &&
    [
      [458326, 113532, 458333, 113493],
      [458234, 113998, 458242, 113957],
      [458144, 114462, 458151, 114423],
    ].some((row) => row.every((v, i) => raw[i + 1] === v))
  );
}
export function roofDetails(b: Batch, raw: number[], top: number) {
  // The short side of the three blocks runs across the street axis.
  const x = raw[1] / 10,
    z = raw[2] / 10;
  const a = Math.atan2(raw[20] - raw[2], raw[19] - raw[1]);
  const dx = Math.cos(a),
    dz = Math.sin(a);
  const point = (u: number, v: number, h: number): V => [
    x + dx * u - dz * v,
    top + h,
    z + dz * u + dx * v,
  ];
  function raised(
    u: number,
    v: number,
    w: number,
    l: number,
    h: number,
    color: number,
  ) {
    const rim = (y: number) => [
      point(u - w, v - l, y),
      point(u + w, v - l, y),
      point(u + w, v + l, y),
      point(u - w, v + l, y),
    ];
    const base = rim(0),
      cap = rim(h);
    b.quad(cap[0], cap[1], cap[2], cap[3], color);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.quad(base[i], base[j], cap[j], cap[i], i % 2 ? 0xd4b997 : 0xe9d8bd);
    }
  }
  raised(17.2, 12.4, 2.4, 1.8, 1.25, 0x535756);
  raised(17.2, 12.4, 0.091, 1.88, 1.31, 0xc0b29e);
  for (const u of [6.8, 10.6, 13.3, 21.1, 24.5, 27.2])
    for (const v of [7.6, 16.9]) raised(u, v, 0.31, 0.33, 0.79, 0xa9a294);
}

export function frontage(
  b: Batch,
  f: Frame,
  w: number,
  sign: number,
  top: number,
  base: number,
  entrance: boolean,
) {
  const p = (u: number, h: number, d: number) => f(u, h, d * sign);
  const face = (
    u: number,
    v: number,
    y: number,
    Y: number,
    d: number,
    c: number,
  ) => b.quad(p(u, y, d), p(v, y, d), p(v, Y, d), p(u, Y, d), c);
  const ledge = (u: number, v: number, y: number, d: number, c: number) =>
    b.quad(p(u, y, 0), p(v, y, 0), p(v, y, d), p(u, y, d), c);
  face(0, w, top - 0.24, top + 0.39, 0.014, 0xf6e1bb);
  face(0, w, top, top + 0.39, -0.17, 0xab8063);
  b.quad(
    p(0, top + 0.39, 0.05),
    p(w, top + 0.39, 0.05),
    p(w, top + 0.39, -0.22),
    p(0, top + 0.39, -0.22),
    0xffedc9,
  );
  if (w < 2) return;
  for (const u of [0.067, w - 0.067]) {
    face(u - 0.062, u + 0.062, base, top - 0.22, 0.071, 0xf8e4c3);
    b.beam(p(u, base, 0.094), p(u, top - 0.19, 0.094), 0.039, 0xbfb39f);
  }
  for (let i = 1; i <= 3; i++) {
    const y = top - i * 3.15;
    face(0, w, y - 0.16, y + 0.013, 0.062, 0xf1dfc2);
    ledge(0, w, y + 0.013, 0.07, 0xfdf1d9);
  }
  if (!entrance) return;
  const x = w * 0.5;
  face(x - 1.42, x + 1.42, base, base + 2.94, 0.054, 0x60564a);
  face(x - 0.83, x + 0.83, base, base + 2.65, 0.123, 0x294350);
  face(x - 0.026, x + 0.026, base, base + 2.65, 0.147, 0xc8bfac);
  for (const side of [-1, 1]) {
    const u = x + side * 0.122;
    face(u - 0.019, u + 0.019, base + 1.04, base + 1.68, 0.176, 0xd3c5a7);
    face(x + side * 1.03, x + side * 1.33, base, base + 2.92, 0.17, 0xc8b59e);
  }
  face(x + 1.09, x + 1.26, base + 1.53, base + 1.83, 0.191, 0x242c34);
  face(x - 1.66, x + 1.66, base + 2.82, base + 3.01, 0.92, 0xb89777);
  ledge(x - 1.66, x + 1.66, base + 2.82, 0.92, 0x806854);
  ledge(x - 1.66, x + 1.66, base + 3.01, 0.92, 0xf7e4c5);
}
