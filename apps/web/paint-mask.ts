import * as T from "three";
import type { Mark } from "../../core/markings.ts";

// Rasterise in metres at pixel centres. Extend each strip half a sample
// beyond the boundary and union strokes, including at the joints of ovals.
export function rasterize(
  strokes: Mark[],
  density: number,
  W: number,
  H: number,
  origin: number,
  bottom: number,
  data: Uint8Array,
  stride = 1,
  channel = 0,
  feather = false,
) {
  const halfPixel = 0.5 / density;
  for (const {
    a: [u, q],
    b: [U, Q],
    width,
  } of strokes) {
    const len = Math.hypot(U - u, Q - q);
    if (!len || width <= 0) continue;
    const c = (U - u) / len,
      s = (Q - q) / len;
    const margin = width * 0.5 + halfPixel;
    const start = Math.min(u, U) - margin,
      end = Math.max(u, U) + margin;
    const left = Math.max(0, Math.floor((start - origin) * density));
    const right = Math.min(W, Math.ceil((end - origin) * density));
    if (left >= right) continue;
    const j0 = Math.max(
      0,
      Math.floor((Math.min(q, Q) - margin - bottom) * density),
    );
    const j1 = Math.min(
      H,
      Math.ceil((Math.max(q, Q) + margin - bottom) * density),
    );
    const x0 = origin - u + halfPixel,
      y0 = bottom - q + halfPixel;
    for (let j = j0; j < j1; j++) {
      const y = y0 + j / density;
      for (let i = left; i < right; i++) {
        const x = x0 + i / density,
          t = x * c + y * s,
          v = y * c - x * s;
        const d = Math.max(-t, t - len, Math.abs(v) - width * 0.5);
        // The curb shadow has a radial falloff and round ends so that
        // adjoining segments meet without visible joins at corners.
        const ink = feather
          ? 1 - (2 * Math.sqrt(v * v + Math.max(0, -t, t - len) ** 2)) / width
          : Math.min(1, 0.5 - d * density);
        if (ink > 0) {
          const index = (j * W + i) * stride + channel;
          data[index] = Math.max(data[index], Math.round(ink * 255));
        }
      }
    }
  }
}

export function paintTexture(
  data: Uint8Array<ArrayBuffer>,
  W: number,
  H: number,
  format: T.PixelFormat = T.RedFormat,
) {
  const map = new T.DataTexture(data, W, H, format);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
