import { paintTexture, rasterize } from "./paint-mask.ts";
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
  const lines = span * density;
  for (let row = 0; row < rows; row++) {
    const left = maskStart + row * rowLength - gutter;
    rasterize(
      arenaStrokes,
      density,
      W,
      lines,
      left,
      -west,
      data.subarray(row * lines * W, (row + 1) * lines * W),
    );
  }
  return paintTexture(data, W, H);
}
