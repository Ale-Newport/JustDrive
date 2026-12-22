import * as T from "three";
import blocks from "../../core/alferez-buildings.json";
import { rng } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";

// Bind to the actual podium in the published 46_10 tile. The height of
// the first floor already exists and must not be added a second time.
const podiums = [
  [461380, 108047, 45, 1302946827],
  [460624, 108887, 95, 1308915838],
  [461026, 108737, 141, 1308915840],
  [461127, 108034, 425, 1308915841],
];
export function podium(raw: number[]) {
  if (raw[0] !== 31) return;
  return podiums.find(
    ([x, z, n]) => raw[1] === x && raw[2] === z && raw.length === n,
  )?.[3];
}
export const silhouette = blocks.map(({ levels, outline }) => [
  levels * 31,
  ...outline,
]);
export function upperFloors(
  b: Batch,
  id: number,
  floor: number,
  detail: boolean,
) {
  for (const part of blocks) {
    if (part.base !== id) continue;
    const ring: T.Vector2[] = [];
    for (let i = 0; i < part.outline.length; i += 2)
      ring.push(
        new T.Vector2(part.outline[i] * 0.1, part.outline[i + 1] * 0.1),
      );
    const height = floor + 3.1 * (part.levels - 1);
    const cap = ring.map((p) => [p.x, height, p.y] as V);
    const civic = id === 1302946827;
    const tower = part.levels >= 7;
    const balcony = tower && ring.length > 30;
    const white = 0xe6ded0;
    const roof = civic ? 0xb7b9b9 : 0xa45244;
    const wall = civic
      ? 0xebe8dd
      : tower
        ? part.levels === 9
          ? 0xcb957f
          : 0xf0dcbe
        : 0xe6ba9d;
    const rand = rng(part.id);
    for (const [a, d, c] of T.ShapeUtils.triangulateShape(ring.slice(), []))
      b.tri(cap[a], cap[d], cap[c], roof);
    for (const [j, a] of ring.entries()) {
      const d = ring[(j + 1) % ring.length],
        w = a.distanceTo(d);
      if (w < 0.03) continue;
      const dx = (d.x - a.x) / w,
        dz = (d.y - a.y) / w;
      const pt = (u: number, y: number, h = 0): V => [
        a.x + dx * u + dz * h,
        y,
        a.y + dz * u - dx * h,
      ];
      const pane = (
        u: number,
        v: number,
        lo: number,
        hi: number,
        h: number,
        color: number,
      ) =>
        b.quad(pt(u, lo, h), pt(u, hi, h), pt(v, hi, h), pt(v, lo, h), color);
      pane(0, w, floor - 0.13, height, 0, wall);
      pane(0, w, height - 0.22, height + 0.18, 0.018, white);
      if (!detail) continue;
      b.quad(
        pt(0, height + 0.18, 0.018),
        pt(w, height + 0.18, 0.018),
        pt(w, height + 0.18, -0.13),
        pt(0, height + 0.18, -0.13),
        white,
      );
      // Narrow stairwells with recessed bands of glass above the landings.
      if (w > 1.55 && (part.levels === 9 || (ring.length <= 6 && !civic))) {
        for (let l = 1; l < part.levels; l++) {
          const y = floor + l * 3.1 - 1.6;
          const h = Math.min(0.59, w * 0.25);
          pane(
            w / 2 - h - 0.08,
            w / 2 + h + 0.08,
            y - 0.55,
            y + 0.6,
            0.054,
            0xf2e5d1,
          );
          const start = b.xyz.length;
          pane(w / 2 - h, w / 2 + h, y - 0.48, y + 0.52, 0.075, 0x354c57);
          if (b.xyz.length - start === 18) b.glazing.pane(start, dx, dz);
          pane(
            w / 2 - 0.024,
            w / 2 + 0.024,
            y - 0.48,
            y + 0.52,
            0.09,
            0xb7bbb4,
          );
          pane(w / 2 - h, w / 2 + h, y + 0.085, y + 0.127, 0.09, 0xb7bbb4);
        }
        continue;
      }
      if (w < 1.46) continue;
      const count = Math.max(1, Math.floor(w / (civic ? 1.84 : 2.48)));
      for (let l = 1; l < part.levels; l++) {
        const y = floor + (l - 1) * 3.1;
        pane(0, w, y - 0.04, y + 0.15, 0.034, 0xe3d1bb);
        for (let k = 0; k < count; k++) {
          const x = (w * (k + 0.5)) / count;
          const half = Math.min(0.91, (w / count) * 0.34);
          const porch = balcony && w > 2.42 && (j % 3 === 0 || w > 4.5);
          const lo = porch ? y + 0.23 : y + 0.87;
          const hi = y + 2.53;
          pane(
            x - half - 0.09,
            x + half + 0.09,
            lo - 0.08,
            hi + 0.09,
            0.052,
            0x67625c,
          );
          const idx = b.xyz.length;
          pane(x - half, x + half, lo, hi, 0.069, 0x354c57);
          if (b.xyz.length - idx === 18) b.glazing.pane(idx, dx, dz);
          pane(x - 0.031, x + 0.031, lo, hi, 0.094, white);
          const shut = rand() ** 2 * (hi - lo) * 0.97;
          if (shut > 0.05)
            pane(
              x - half,
              x + half,
              hi - shut,
              hi,
              0.113,
              rand() > 0.21 ? 0xe9e0ca : 0x9caea1,
            );
          if (porch) {
            const l = x - half - 0.24,
              r = x + half + 0.24;
            b.quad(
              pt(l, y + 0.16),
              pt(l, y + 0.16, 0.85),
              pt(r, y + 0.16, 0.85),
              pt(r, y + 0.16),
              white,
            );
            pane(l, r, y - 0.04, y + 0.16, 0.85, 0xbd9078);
            pane(l, r, y + 0.15, y + 0.61, 0.84, 0xe1ccb6);
            for (const side of [l, r]) {
              b.quad(
                pt(side, y - 0.04),
                pt(side, y + 0.61),
                pt(side, y + 0.61, 0.85),
                pt(side, y - 0.04, 0.85),
                0xd3c0ae,
              );
              b.beam(
                pt(side, y + 1.12),
                pt(side, y + 1.12, 0.84),
                0.028,
                0x485354,
              );
            }
            b.beam(
              pt(l, y + 1.12, 0.84),
              pt(r, y + 1.12, 0.84),
              0.033,
              0x485354,
            );
            for (let v = 0; v <= 6; v++) {
              const t = l + ((r - l) * v) / 6;
              b.beam(
                pt(t, y + 0.61, 0.84),
                pt(t, y + 1.12, 0.84),
                0.017,
                0x5a5b56,
              );
            }
          } else
            pane(x - half - 0.15, x + half + 0.15, lo - 0.12, lo, 0.172, white);
        }
      }
    }
  }
}
