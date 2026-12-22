import * as T from "three";
import { arenaStrokes } from "../../core/matias.ts";
import type { Pavement } from "./pavement.ts";

// Eight rows of an R8 texture. All UVs in a single quad belong to the
// same row. The extra metre at either end carries the adjoining paint
// into the mip levels, including the continuous line under the wheels.
export const maskStart = -20,
  rowLength = 80;
const density = 22,
  gutter = 1,
  rows = 8,
  west = 13,
  span = 22;
const length = rowLength + 2 * gutter;
const W = length * density,
  H = rows * span * density;
export function maskRow(u: number) {
  return Math.floor((u - maskStart) / rowLength);
}
const along = (u: number, row: number) =>
  (u - maskStart - row * rowLength + gutter) / length;
const across = (q: number, row: number) =>
  (q + west + row * span) / (span * rows);
export function markPanel(
  p: Pavement,
  end: number,
  u: number,
  v: number,
  l: number,
  r: number,
  L: number,
  R: number,
) {
  const row = maskRow((u + v) * 0.5);
  p.panel(
    end,
    -4,
    along(u, row),
    along(v, row),
    across(l, row),
    across(L, row),
    across(r, row),
    across(R, row),
  );
}
export function arenaMask() {
  const data = new Uint8Array(W * H);
  const halfPixel = 0.5 / density;
  for (const {
    a: [u, q],
    b: [U, Q],
    width,
  } of arenaStrokes) {
    const len = Math.hypot(U - u, Q - q),
      c = (U - u) / len,
      s = (Q - q) / len;
    const margin = width * 0.5 + halfPixel;
    const start = Math.min(u, U) - margin,
      end = Math.max(u, U) + margin;
    for (let row = 0; row < rows; row++) {
      const left = Math.max(0, Math.floor(W * along(start, row)));
      const right = Math.min(W, Math.ceil(W * along(end, row)));
      if (left >= right) continue;
      const j0 = Math.max(
        0,
        Math.floor(H * across(Math.min(q, Q) - margin, row)),
      );
      const j1 = Math.min(
        H,
        Math.ceil(H * across(Math.max(q, Q) + margin, row)),
      );
      const x0 = maskStart + row * rowLength - gutter - u + halfPixel,
        y0 = -west - row * span - q + halfPixel;
      for (let j = j0; j < j1; j++) {
        const y = y0 + j / density;
        for (let i = left; i < right; i++) {
          const x = x0 + i / density,
            t = x * c + y * s,
            v = y * c - x * s;
          const d = Math.max(-t, t - len, Math.abs(v) - width * 0.5);
          const ink = Math.min(1, 0.5 - d * density);
          if (ink > 0)
            data[j * W + i] = Math.max(data[j * W + i], Math.round(ink * 255));
        }
      }
    }
  }
  const map = new T.DataTexture(data, W, H, T.RedFormat);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
