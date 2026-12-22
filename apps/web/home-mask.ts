import * as T from "three";
import { homeSite, homeStrokes, homeDrains } from "../../core/home.ts";
import { frame } from "../../core/light-frame.ts";
import type { Batch } from "./world.ts";
import { paintTexture, rasterize } from "./paint-mask.ts";

// Crop the longitudinal extent per sector, using whole metres to preserve
// identical sample positions in overlaps. Allow for the skew of the road,
// the maximum panel overhang and the mip filter at the seam.
export function homeMask(originZ: number, size: number) {
  const pitch = Math.sin(homeSite.yaw);
  const a = Math.max(-18, Math.floor((originZ - homeSite.z) / pitch) - 5);
  const b = Math.min(218, Math.ceil((originZ + size - homeSite.z) / pitch) + 5);
  const density = 22,
    W = (b - a) * density,
    H = 13 * density;
  const data = new Uint8Array(2 * W * H);
  rasterize(homeStrokes, density, W, H, a, -6.5, data, 2, 0);
  rasterize(homeDrains, density, W, H, a, -6.5, data, 2, 1);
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
