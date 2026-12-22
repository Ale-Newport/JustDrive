import * as T from "three";
import {
  homeSite,
  homeStrokes,
  northStrokes,
  homeDrains,
  centralDrains,
  centralStrokes,
  centralBlue,
  asLocal,
} from "../../core/home.ts";
import { frame } from "../../core/light-frame.ts";
import type { Batch } from "./world.ts";
import { paintTexture, rasterize } from "./paint-mask.ts";

import { blueBays } from "../../core/lights.ts";
import type { Mark } from "../../core/markings.ts";

// Schematic bay symbols. White on blue, all on the same road surface.
const icons: Mark[] = [];
for (const u of blueBays) {
  const pt = (x: number, y: number) => asLocal([u + x, 4.23 + y]);
  const stroke = (
    x: number,
    y: number,
    X: number,
    Y: number,
    width = 0.078,
  ) => {
    icons.push({ a: pt(x, y), b: pt(X, Y), width });
  };
  for (let j = 0; j < 17; j++) {
    const a = 0.27 + j * 0.284,
      k = a + 0.284;
    stroke(
      -0.17 + 0.357 * Math.cos(a),
      -0.13 + 0.357 * Math.sin(a),
      -0.17 + 0.357 * Math.cos(k),
      -0.13 + 0.357 * Math.sin(k),
    );
  }
  for (let j = 0; j < 7; j++) {
    const y = 0.03 * (j - 3),
      x = Math.sqrt(0.106 ** 2 - y * y);
    stroke(0.53 - x, -0.14 + y, 0.53 + x, -0.14 + y, 0.034);
  }
  stroke(0.36, -0.14, -0.09, -0.05);
  stroke(-0.09, -0.05, -0.09, 0.32);
  stroke(-0.09, 0.32, -0.41, 0.49);
  stroke(0.12, -0.08, 0.12, 0.25);
}
const white = [...northStrokes, ...homeStrokes, ...centralStrokes, ...icons];
const secondary = [...homeDrains, ...centralBlue, ...centralDrains];
// Crop the longitudinal extent per sector, using whole metres to preserve
// identical sample positions in overlaps. Allow for the skew of the road,
// the maximum panel overhang and the mip filter at the seam.
export function homeMask(originZ: number, size: number) {
  const pitch = Math.sin(homeSite.yaw);
  const a = Math.max(-345, Math.floor((originZ - homeSite.z) / pitch) - 5);
  const b = Math.min(218, Math.ceil((originZ + size - homeSite.z) / pitch) + 5);
  const density = 22,
    W = (b - a) * density,
    H = 13 * density;
  const data = new Uint8Array(2 * W * H);
  rasterize(white, density, W, H, a, -6.5, data, 2, 0);
  rasterize(secondary, density, W, H, a, -6.5, data, 2, 1);
  const map = paintTexture(data, W, H, T.RGFormat);
  map.userData.bounds = new T.Vector3(a, 1 / (b - a), 1 / 13);
  return map;
}

export function bindHomePanel(
  b: Batch,
  start: number,
  originZ: number,
  size: number,
) {
  if (start === b.xyz.length) return;
  b.paint ??= homeMask(originZ, size);
  // Project after the pavement taper, mitres and any portal clipping.
  for (let j = start; j < b.xyz.length; j += 3) {
    const p = frame({ x: b.xyz[j], z: b.xyz[j + 2] }, homeSite);
    b.pavement.add(j, j + 3, -5, p.u, p.q);
  }
}
