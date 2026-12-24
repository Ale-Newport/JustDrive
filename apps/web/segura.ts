import { archPart } from "../../core/archivero-blocks.ts";
import * as T from "three";
import data from "../../core/segura.json";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import { vilelaPart, vilelaRoof } from "./vilela.ts";

// These cadastral parts are one storey below a light well, or have too
// little frontage for the repeated full-size balconies in the city renderer.
const parts = new Map<number, number[][]>();
for (const part of [
  ...data.infill,
  ...data.wells.map((ring) => {
    // The hole and the podium share a first vertex and opposite winding.
    const floor = [31, ring[0], ring[1]];
    for (let i = ring.length - 2; i > 0; i -= 2)
      floor.push(ring[i], ring[i + 1]);
    return floor;
  }),
]) {
  const list = parts.get(part[1]) ?? [];
  list.push(part);
  parts.set(part[1], list);
}
const same = (a: number[], b: number[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
export function smallPart(row: number[]) {
  return !!parts.get(row[1])?.some((part) => same(row, part));
}

export function wells(row: number[]) {
  const cuts =
    row[1] === data.high[1] && same(row, data.high)
      ? data.wells
      : (vilelaPart(row)?.wells ?? archPart(row)?.wells);
  if (!cuts?.length) return [];
  return cuts.map((coords) => {
    const ring: T.Vector2[] = [];
    for (let i = 0; i < coords.length; i += 2)
      ring.push(new T.Vector2(coords[i] / 10, coords[i + 1] / 10));
    return ring;
  });
}

// Keep the real podium roofs below. The coping, drainage and openings are
// visual detail estimated from the interval between consecutive floors.
export function seguraRoof(
  b: Batch,
  row: number[],
  outer: T.Vector2[],
  ground: number,
  top: number,
  near: boolean,
) {
  const holes = wells(row);
  if (!holes.length) return false;
  const faces = T.ShapeUtils.triangulateShape(outer.slice(), holes);
  const pts = outer.concat(...holes).map(({ x, y }) => [x, top, y] as V);
  const part = vilelaPart(row);
  if (part) vilelaRoof(b, part, pts, faces, top, near);
  else for (const [a, d, c] of faces) b.tri(pts[a], pts[d], pts[c], 0xcbb5a1);
  for (const ring of holes) {
    const sign = T.ShapeUtils.isClockWise(ring) ? -1 : 1;
    for (const [i, a] of ring.entries()) {
      const e = ring[(i + 1) % ring.length],
        w = a.distanceTo(e);
      if (w < 0.001) continue;
      const dx = (e.x - a.x) / w,
        dz = (e.y - a.y) / w;
      const P = (u: number, h: number, inset = 0): V => [
        a.x + u * dx - sign * inset * dz,
        h,
        a.y + u * dz + sign * inset * dx,
      ];
      const panel = (
        l: number,
        r: number,
        y: number,
        Y: number,
        v: number,
        tint: number,
      ) => {
        b.quad(P(l, y, v), P(r, y, v), P(r, Y, v), P(l, Y, v), tint);
      };
      panel(0, w, ground, top + 0.39, 0, 0xc0ad95);
      if (!near) continue;
      member(b, P(0, top + 0.425), P(w, top + 0.425), 0.236, 0.07, 0xf1e4ce);
      if (w < 1.6) continue;
      member(
        b,
        P(0.19, ground, 0.073),
        P(0.19, top + 0.06, 0.073),
        0.084,
        0.092,
        0x897d70,
      );
      const n = Math.max(1, Math.floor(w / 2.54));
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) * w) / n;
        for (let floor = 0; floor < 5; floor++) {
          const h = top - 2.36 - 3.1 * floor;
          panel(u - 0.53, u + 0.53, h, h + 1.54, 0.022, 0xf0e7dc);
          panel(u - 0.47, u + 0.47, h + 0.064, h + 1.46, 0.04, 0x3b4b50);
          panel(u - 0.027, u + 0.027, h, h + 1.54, 0.05, 0xd4cabc);
          const drop = (i * 17 + j * 31 + floor * 7) % 11;
          if (drop > 6)
            panel(
              u - 0.47,
              u + 0.47,
              h + 1.46 - (drop - 6) * 0.31,
              h + 1.46,
              0.06,
              0xaaa18e,
            );
          b.quad(
            P(u - 0.59, h),
            P(u + 0.59, h),
            P(u + 0.59, h, 0.18),
            P(u - 0.59, h, 0.18),
            0xebe0cb,
          );
        }
      }
    }
  }
  return true;
}
