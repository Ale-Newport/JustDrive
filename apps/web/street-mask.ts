import * as T from "three";
import { paintTexture, rasterize } from "./paint-mask.ts";
import type { Mark } from "../../core/markings.ts";
import type { Point } from "../../core/network.ts";
import type { Batch } from "./world.ts";

// Bounds use the same metre grid on both sides of each sector boundary.
export function streetMask(
  origin: Point,
  marks: Mark[],
  gutters: Mark[],
  drains: Mark[],
  first: number,
) {
  // A triangle can touch at most one drain. Carry its index without a
  // separate set of vertices, a draw call or a height offset.
  const inlets = drains.map(({ a, b }) => ({
    x: (a[0] + b[0]) / 2,
    z: (a[1] + b[1]) / 2,
  }));
  function inlet(x: number, z: number) {
    for (let i = 0; i < inlets.length; i++) {
      const p = inlets[i];
      // Road triangles have a diagonal below 2 m. Include a full margin
      // around the ends so the whole filter footprint sees one rectangle.
      if (Math.abs(x - p.x) < 3 && Math.abs(z - p.z) < 3) return i;
    }
    return -1;
  }
  return (b: Batch, tracks?: Mark[]) => {
    if (!b.xyz.length) return;
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity;
    let id = -10;
    for (let j = 0; j < b.xyz.length; j += 3) {
      const x = b.xyz[j] - origin.x,
        z = b.xyz[j + 2] - origin.z;
      if (j % 9 === 0) {
        const hit = inlet(x, z);
        id = hit < 0 ? -10 : -11 - first - hit;
      }
      b.pavement.add(j, j + 3, id, x, z);
      left = Math.min(left, x);
      top = Math.min(top, z);
      right = Math.max(right, x);
      bottom = Math.max(bottom, z);
    }
    const density = 20,
      x = Math.floor(left) - 1,
      z = Math.floor(top) - 1;
    const W = density * (Math.ceil(right) + 1 - x),
      H = density * (Math.ceil(bottom) + 1 - z);
    const bytes = new Uint8Array(2 * W * H);
    rasterize(marks, density, W, H, x, z, bytes, 2);
    rasterize(gutters, density, W, H, x, z, bytes, 2, 1, true);
    if (tracks) rasterize(tracks, density, W, H, x, z, bytes, 2, 1, true);
    b.paint = paintTexture(bytes, W, H, T.RGFormat);
    b.paint.userData.bounds = new T.Vector3(x, z, density);
  };
}
