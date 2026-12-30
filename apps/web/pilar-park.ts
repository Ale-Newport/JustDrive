import east from "../../core/guillermo.json";
import survey from "../../core/pilar.json";
import type { Batch, V } from "./world.ts";
import type { Pair } from "../../core/pilar.ts";

export const bank = survey.banks[0];
export const bankZ = (x: number) => bank.offset + bank.slope * x;
const scale = Math.hypot(1, bank.slope);
const span = bank.width * scale * 0.5;
// The adjoining orthophoto continues the same paved strip up to
// the last supported profile beside the dirt track.
export const pathStart = 18.5;
export const pathEnd = east.end;
export const apron = east.apron;
export function byLastRoof(t: number, q: number): Pair {
  const c = Math.cos(0.624),
    s = Math.sin(0.624);
  return [east.roof[0] + c * t - s * q, east.roof[1] + s * t + c * q];
}
export const pathWidth = span * 2;

const c = Math.cos(0.61),
  s = Math.sin(0.61);
export function bandPosition(t: number, q: number): Pair {
  // Taper the ends to the outline of the triangular apron.
  const a = 0.627 * q * (1 - t) + (9.82 - 0.7 * q) * t;
  return [8 + c * a + s * q, -25.8 + s * a - c * q];
}
export const bankOutline: Pair[] = [
  [-36, -18.3],
  [-37, -39],
  [-14, -49],
  [29, -48],
  [63, -48],
  [89, -47],
  [95, -44],
  [109, -29],
  [114, -10],
  [118, 5],
  [124, 23],
  [127, 39],
  [123, 55],
  [105, 53],
  [96, 43],
  [77.04, 30.23],
  [66.85, 22.08],
  [58.41, 16.9],
  [53, 12.11],
  [40, 4],
  [32, -2],
  [28, -5],
  [14, -12],
  [-2, -15],
  [-21, -17.8],
];
// Unpaved track and lines of pale stones traced by hand on the
// eastern image. Width, relief and individual stones are estimates.
const track: Pair[] = [
  [91, -41.8],
  [92.8, -39.2],
  [96.7, -33.5],
  [100.8, -26.4],
  [102.7, -17.5],
  [105.2, -9],
  [109.4, 0.4],
  [110.7, 10.6],
  [113, 19.5],
  [115.7, 28],
  [117.4, 39],
  [119.3, 47.3],
  [122, 52.4],
];
const stoneLines: Pair[][] = [
  [
    [68, -11.2],
    [74.6, -10.7],
    [83.4, -5.7],
    [88.6, -0.6],
    [95, 8.5],
    [100.8, 14.2],
    [103, 22.4],
  ],
  [
    [76, -34.2],
    [83, -29.3],
    [88.2, -20.4],
    [94, -16.2],
    [99.7, -8.7],
    [104.2, 0.3],
    [109.3, 9.2],
  ],
  [
    [65.6, 0.6],
    [70.7, 4.7],
    [76.1, 10.4],
    [80.4, 17.2],
    [83.5, 23.7],
  ],
];

function eastGarden(
  b: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h?: number) => V,
) {
  let seed = 8147;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // One shared cross-section between successive spans prevents triangular
  // gaps at bends. The path narrows into the surrounding scrub.
  let previous: V[] | undefined;
  for (let i = 1; i < track.length; i++) {
    const [x, z] = track[i - 1],
      [u, v] = track[i];
    const n = Math.ceil(Math.hypot(u - x, v - z) / 0.72);
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const t = j / n;
      const X = x + (u - x) * t,
        Z = z + (v - z) * t;
      const r =
        Math.min(1, (track.length - i - t) * 1.25 + 0.04) *
        (0.83 + 0.12 * rand() + 0.17 * Math.sin(i + t));
      const row = [-1.42, -0.8, 0, 0.8, 1.42].map((q) =>
        pos(X + r * q, Z, 0.051 - Math.abs(q) * 0.019),
      );
      if (previous && own(X, Z))
        for (let k = 0; k < 4; k++)
          b.quad(
            previous[k],
            previous[k + 1],
            row[k + 1],
            row[k],
            k === 0 || k === 3 ? 0x99805d : 0xb89c75,
          );
      previous = row;
    }
  }
  for (const line of stoneLines)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i];
      const n = Math.ceil(Math.hypot(u - x, v - z) / 0.68);
      for (let j = 0; j < n; j++) {
        const a = x + ((u - x) * j) / n + 0.26 * (rand() - 0.5),
          d = z + ((v - z) * j) / n + 0.31 * (rand() - 0.5);
        const h = 0.14 + 0.25 * rand(),
          width = 0.21 + 0.15 * rand(),
          angle = rand() * 6.28;
        if (!own(a, d)) continue;
        const crown = pos(a + 0.06, d - 0.04, h);
        const edge = (k: number, r: number, y: number) =>
          pos(
            a + width * r * Math.cos(angle + (k * Math.PI) / 3),
            d + width * 0.83 * r * Math.sin(angle + (k * Math.PI) / 3),
            y,
          );
        for (let k = 0; k < 6; k++) {
          const l = edge(k, 0.77, 0.71 * h),
            r = edge(k + 1, 0.77, 0.71 * h);
          b.quad(
            edge(k, 1, -0.093),
            l,
            r,
            edge(k + 1, 1, -0.093),
            k % 2 ? 0x786c5e : 0x817469,
          );
          b.tri(l, crown, r, i % 3 ? 0xa89884 : 0x978978);
        }
      }
    }
}

export function parkDetail(
  b: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h?: number) => V,
) {
  eastGarden(b, own, pos);
  const n = Math.ceil(((pathEnd - pathStart) * scale) / 1.26);
  const path = (x: number, q: number, y = 0.096) =>
    pos(x, bankZ(x) + q * span, y);
  for (let i = 0; i < n; i++) {
    const a = pathStart + ((pathEnd - pathStart) * i) / n,
      e = pathStart + ((pathEnd - pathStart) * (i + 1)) / n;
    if (!own((a + e) / 2, bankZ((a + e) / 2))) continue;
    const start = a + 0.012;
    b.quad(path(a, -1), path(start, -1), path(start, 1), path(a, 1), 0x726857);
    b.quad(
      path(start, -1),
      path(e, -1),
      path(e, 1),
      path(start, 1),
      i % 4 ? 0xbcb4a4 : 0xb4ac9f,
    );
    for (const sign of [-1, 1]) {
      const edge = sign * 1.16;
      b.quad(
        path(a, sign),
        path(e, sign),
        path(e, edge, 0.077),
        path(a, edge, 0.077),
        0x918672,
      );
      b.quad(
        path(a, edge, 0.077),
        path(e, edge, 0.077),
        path(e, edge, -0.38),
        path(a, edge, -0.38),
        0x695541,
      );
    }
  }
  // The bands descend towards the park. Keep each tread nearly level
  // across the slope, placing its riser at the observed dark seam.
  const bands = bank.bands.map(([q]) => q);
  bands.push(6.39);
  const N = 14;
  for (let j = 1; j < bands.length; j++) {
    const q = bands[j - 1],
      r = bands[j];
    const g = (i: number, d: number, h = 0): V => {
      const [x, z] = bandPosition(i / N, d);
      const y = pos(...bandPosition(i / N, q), 0.087 + h)[1];
      return [46365.48 + x, y, 10128.6 + z];
    };
    for (let i = 0; i < N; i++) {
      if (!own(...bandPosition((i + 0.5) / N, (q + r) / 2))) continue;
      b.quad(
        g(i, q),
        g(i + 1, q),
        g(i + 1, r - 0.071),
        g(i, r - 0.071),
        i % 4 ? 0xa29381 : 0xb1a28e,
      );
      b.quad(
        g(i, r - 0.071),
        g(i + 1, r - 0.071),
        g(i + 1, r),
        g(i, r),
        0xdec7ae,
      );
      b.quad(
        g(i, r),
        g(i + 1, r),
        g(i + 1, r, -0.42),
        g(i, r, -0.42),
        0x756354,
      );
      for (const k of [i === 0 ? 0 : -1, i === N - 1 ? N : -1])
        if (k >= 0)
          b.quad(g(k, q), g(k, r), g(k, r, -0.42), g(k, q, -0.42), 0x726658);
    }
  }
}

// Three repeated rectangles along Guillermo Santana Rivero. The slats,
// support heights and benches interpret the plan, not a measured elevation.
export const frames: Pair[] = [
  [36.74, 4.12],
  [53.03, 15.95],
  [69.28, 27.58],
  byLastRoof(0, 0),
];
export function frameScene(
  b: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h?: number) => V,
  support: (p: V) => void,
  quality: number,
) {
  const c = Math.cos(0.624),
    s = Math.sin(0.624);
  for (const [x, z] of frames) {
    if (!own(x, z)) continue;
    const at = (u: number, v: number, h = 0) =>
      pos(x + c * u - s * v, z + s * u + c * v, h);
    const base = at(0, 0, 0.116)[1];
    const p = (u: number, v: number, h: number): V => [
      46365.48 + x + c * u - s * v,
      base + h,
      10128.6 + z + s * u + c * v,
    ];
    function beam(
      t: number,
      q: number,
      h: number,
      l: number,
      w: number,
      r: number,
      col: number,
    ) {
      const a = t - l * 0.5,
        d = t + l * 0.5,
        y = q - w * 0.5,
        e = q + w * 0.5;
      const lo = [p(a, y, h), p(d, y, h), p(d, e, h), p(a, e, h)];
      const hi = [
        p(a, y, h + r),
        p(d, y, h + r),
        p(d, e, h + r),
        p(a, e, h + r),
      ];
      for (let j = 0; j < 4; j++)
        b.quad(lo[j], lo[(j + 1) % 4], hi[(j + 1) % 4], hi[j], col);
      b.quad(hi[0], hi[1], hi[2], hi[3], col);
      b.quad(lo[0], lo[1], lo[2], lo[3], col);
    }
    for (const v of [-1.21, 1.21]) {
      beam(0, v, 2.81, 12.12, 0.14, 0.23, 0x684433);
      for (const u of [-5.8, 0, 5.8]) {
        const foot = at(u, v, 0.116);
        const h = foot[1] - base;
        support(foot);
        beam(u, v, h - 0.055, 0.35, 0.35, 0.27, 0x908679);
        beam(u, v, h + 0.19, 0.22, 0.22, 0.081, 0x46433d);
        beam(u, v, h + 0.27, 0.153, 0.153, 2.55 - h, 0x815544);
      }
    }
    for (let j = -2; j <= 2; j++)
      beam(j * 2.9, 0, 2.91, 0.158, 2.89, 0.178, 0x795141);
    for (let j = -2; j < 2; j++) {
      const count = quality > 0 ? 14 : 4;
      for (let i = 0; i < count; i++) {
        const d = 2.9 / count;
        beam(
          j * 2.9 + (i + 0.5) * d,
          0,
          3.094,
          d * 0.72,
          2.64,
          0.072,
          (j + i) % 3 ? 0xc7bba3 : 0xdbccae,
        );
      }
    }
    if (quality === 0) continue;
    for (const u of [-3.1, 3.1]) {
      const y = at(u, 0, 0.116)[1] - base;
      for (const q of [-1.14, 1.14])
        beam(u + q, -0.48, y - 0.11, 0.14, 0.61, 0.53, 0x68665e);
      for (let j = 0; j < 5; j++)
        beam(u, -0.747 + j * 0.124, y + 0.418, 3.06, 0.104, 0.062, 0x986842);
      for (let j = 0; j < 3; j++)
        beam(
          u,
          -0.76 - j * 0.023,
          y + 0.54 + j * 0.125,
          3.06,
          0.076,
          0.106,
          0x895435,
        );
      for (const q of [-1.14, 1.14])
        beam(u + q, -0.858, y + 0.36, 0.08, 0.102, 0.557, 0x514b44);
    }
  }
}
