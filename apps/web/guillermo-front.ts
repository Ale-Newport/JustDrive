import survey from "../../core/guillermo-roof.json";
import { blindSlats } from "./facade.ts";
import { entranceMesh } from "./entrance.ts";
import { frontageSeed } from "./street-wall.ts";
import type { Batch, V } from "./world.ts";

export function guillermoBlock(row: number[]) {
  return (
    row.length === 305 &&
    row[0] === 155 &&
    row[1] === 463816 &&
    row[2] === 101744 &&
    survey.outline.every((v, i) => v === row[1 + 2 * survey.first + i])
  );
}

// The footprint is clockwise. Positive depth faces the parking aisles.
// Three projecting cores separate the arcs. Their blue roofs are
// visible in three flights. Openings, materials and heights are estimates.
type PointAt = (x: number, y: number, d?: number) => V;
const windows = new Set([
  90, 92, 93, 94, 96, 100, 102, 104, 105, 107, 108, 112, 113, 114, 115, 116,
  117,
]);
export function guillermoFront(
  b: Batch,
  side: number,
  w: number,
  top: number,
  bottom: number,
  left: number,
  right: number,
  point: PointAt,
  near: boolean,
  wall: number,
) {
  if (
    side < survey.first ||
    side >= survey.first + survey.outline.length / 2 - 1
  )
    return false;
  const f: PointAt = (x, y, d = 0) => point(x, y, -d);
  const a = f(0, 0),
    c = f(w, 0),
    dx = c[0] - a[0],
    dz = c[2] - a[2];
  const key = frontageSeed(a[0], a[2], c[0], c[2]);
  const roof = survey.roofs.find((r) => r.side === side);
  const core = roof || survey.roofs.some((r) => Math.abs(r.side - side) === 1);
  const stone = 0x938676,
    trim = 0xe9e3d6,
    frame = 0x464e50;
  const render = core ? 0xe5d6bf : wall;
  const face = (
    l: number,
    r: number,
    y: number,
    Y: number,
    d: number,
    tint: number,
  ) => b.wallQuad(f(l, y, d), f(r, y, d), f(r, Y, d), f(l, Y, d), tint, -1);
  const masonry = (
    l: number,
    r: number,
    y: number,
    Y: number,
    tint = render,
  ) => {
    if (r - l < 0.001 || Y - y < 0.001) return;
    const start = b.xyz.length;
    face(l, r, y, Y, 0, tint);
    if (near)
      b.plaster.add(
        start,
        b.xyz.length,
        l,
        r,
        y,
        Y,
        (left + right) * 0.5,
        Y,
        key,
      );
  };
  const reveal = (l: number, r: number, y: number, Y: number, d: number) => {
    for (const x of [l, r])
      b.quad(f(x, y), f(x, y, d), f(x, Y, d), f(x, Y), stone);
    for (const h of [y, Y])
      b.quad(
        f(l, h),
        f(r, h),
        f(r, h, d),
        f(l, h, d),
        h === y ? trim : 0x736757,
      );
  };
  // Set the threshold back from the narrowest parts of the pavement.
  // The door furniture fits inside a 36 cm recess in the core.
  const floor = Math.max(left, right) + 0.17;
  const centre = w * 0.5,
    door = 0.91;
  const plinth = (l: number, r: number) => {
    const line = (x: number) => left + ((right - left) * x) / w + 0.61;
    b.wallQuad(
      f(l, bottom, 0.017),
      f(r, bottom, 0.017),
      f(r, line(r), 0.017),
      f(l, line(l), 0.017),
      stone,
      -1,
    );
    b.wallQuad(
      f(l, line(l), 0.022),
      f(r, line(r), 0.022),
      f(r, line(r) + 0.074, 0.022),
      f(l, line(l) + 0.074, 0.022),
      trim,
      -1,
    );
  };
  if (roof) {
    const l = centre - door,
      r = centre + door,
      h = floor + 2.67;
    const inset: PointAt = (x, y, d = 0) => f(x, y, -0.36 + d);
    face(l, r, bottom, h, -0.36, 0x655f59);
    reveal(l, r, floor, h, -0.36);
    face(l, r, bottom, floor, 0, stone);
    entranceMesh(
      b,
      inset,
      (x, X, y, Y, d, tint) => face(x, X, y, Y, d - 0.36, tint),
      1,
      centre,
      floor - 0.16,
      43,
      floor + 0.008,
    );
    if (near) {
      // Recessed call panel on the right jamb. Keep both columns of
      // buttons off the glass and clear of the doorway.
      const mid = (w + r) / 2;
      const plate = (
        half: number,
        low: number,
        high: number,
        d: number,
        tint: number,
      ) => face(mid - half, mid + half, floor + low, floor + high, d, tint);
      plate(0.128, 1.04, 1.57, 0.017, frame);
      plate(0.112, 1.054, 1.556, 0.025, 0xb6b8b2);
      for (let j = 0; j < 5; j++) {
        const level = 1.415 + 0.024 * j;
        plate(0.067, level, level + 0.009, 0.032, 0x353639);
        for (const s of [-1, 1]) {
          const x = mid + 0.05 * s;
          const y = floor + 1.092 + 0.058 * j;
          face(x - 0.04, x + 0.04, y, y + 0.036, 0.033, frame);
          face(x - 0.034, x + 0.006, y + 0.006, y + 0.03, 0.038, trim);
        }
      }
    }
    plinth(0, l);
    plinth(r, w);
    const length = roof.length,
      y = top + 1.86;
    // The footprint fixes the outer edge even when a flight shows
    // a lateral shift of the roof relative to the kerb.
    for (const x of [0, w])
      b.quad(
        f(x, top),
        f(x, top, -length),
        f(x, y, -length),
        f(x, y),
        0xcdbca3,
      );
    for (const d of [0, -length]) {
      face(0, w, top, y, d, render);
      face(0, w, y - 0.16, y, d + (d ? -0.03 : 0.03), frame);
    }
    const ridge = (x: number) => y + 0.24 * (1 - Math.abs(x - centre) / centre);
    for (const s of [0, centre]) {
      const e = s + centre;
      b.quad(
        f(s, ridge(s)),
        f(e, ridge(e)),
        f(e, ridge(e), -length),
        f(s, ridge(s), -length),
        s ? 0xaac6d5 : 0x809caf,
      );
      if (near)
        for (let k = 1; k < 11; k++) {
          const d = (-length * k) / 11;
          b.quad(
            f(s, ridge(s) + 0.015, d),
            f(e, ridge(e) + 0.015, d),
            f(e, ridge(e) + 0.015, d - 0.028),
            f(s, ridge(s) + 0.015, d - 0.028),
            0x637b8c,
          );
        }
    }
    for (const d of [0, -length])
      b.tri(f(0, y, d), f(w, y, d), f(centre, ridge(centre), d), trim);
  } else plinth(0, w);
  face(0, w, top - 0.24, top, 0.048, trim);
  // One common floor datum around the bend, independent of edge length.
  const n = roof ? 1 : windows.has(side) ? (side === 90 ? 2 : 1) : 0;
  if (!n) masonry(0, w, bottom, top);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n,
      half = roof ? 0.54 : Math.min(0.715, (0.5 * w) / n - 0.173);
    const l = x - half,
      r = x + half;
    const base = roof ? floor + 2.67 : bottom;
    if (roof) {
      masonry(0, centre - door, bottom, base);
      masonry(centre + door, w, bottom, base);
    }
    masonry((i * w) / n, l, base, top);
    masonry(r, ((i + 1) * w) / n, base, top);
    let low = base;
    for (let row = roof ? 3 : 4; row >= 0; row--) {
      const y = top - 2.95 - row * 3.18 - (roof ? 0.59 : 0);
      const h = y + (roof ? 1.88 : 1.55);
      masonry(l, r, low, y);
      const d = near ? -0.148 : 0;
      const start = b.xyz.length;
      face(l, r, y, h, d, 0x344950);
      if (b.xyz.length - start === 18)
        b.glazing.pane(start, dx, dz, key, i, row);
      low = h;
      if (!near) continue;
      reveal(l, r, y, h, d);
      face(l, r, y - 0.075, y, 0.058, trim);
      b.quad(f(l, y), f(l, y, 0.058), f(r, y, 0.058), f(r, y), trim);
      for (const mid of [l + 0.027, x, r - 0.027])
        face(mid - 0.027, mid + 0.027, y, h, d + 0.022, frame);
      for (const mid of [
        y + 0.031,
        h - 0.031,
        ...(roof ? [y + 0.71, y + 1.32] : []),
      ])
        face(l, r, mid - 0.031, mid + 0.031, d + 0.027, frame);
      if (roof) continue;
      const slats = blindSlats(key, i, row);
      for (let j = 0; j < slats; j++) {
        const v = h - 0.097 * j;
        face(l, r, v - 0.092, v, -0.058, j % 2 ? 0xd4cabc : 0xd9d2c4);
      }
      face(l - 0.057, r + 0.057, h, h + 0.117, 0.028, trim);
    }
    masonry(l, r, low, top);
  }
  if (near && survey.roofs.some((r) => r.side + 1 === side)) {
    const pipe = (y: number) => f(w * 0.52, y, 0.076);
    b.post(pipe(bottom), pipe(top - 0.14), 0.054, 0.054, 0x767572);
    for (let j = 0; j < 5; j++) {
      const y = top - 0.94 - j * 3.18;
      b.post(pipe(y), pipe(y + 0.074), 0.069, 0.069, frame);
    }
  }
  return true;
}
