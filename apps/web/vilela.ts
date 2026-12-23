import { blocks } from "../../core/vilela.json";
import { valeriano } from "../../core/valeriano.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

type Part = (typeof blocks)[number];
const rows = new Map<number, Part[]>();
for (const part of blocks) {
  const x = part.key[1];
  const at = rows.get(x) ?? [];
  at.push(part);
  rows.set(x, at);
}

export function vilelaPart(raw: number[]) {
  return rows
    .get(raw[1])
    ?.find(
      (p) =>
        raw.length === 1 + 2 * p.edges.length &&
        p.key.every((x, j) => raw[j] === x),
    );
}

// Grey levels come from the interior of the cadastral outline. Avoid
// baking the deep shade over the single-storey courts into the material.
export function vilelaRoof(
  b: Batch,
  part: Part,
  roof: V[],
  triangles: number[][],
  top: number,
  near: boolean,
) {
  const m = part.light[0] ?? 104;
  const tar =
    part.floors < 3
      ? 0xb7a18d
      : m < 100
        ? 0x656567
        : m > 145
          ? 0xaaa79d
          : m > 116
            ? 0x858483
            : 0x747478;
  for (const [a, d, c] of triangles) b.tri(roof[a], roof[d], roof[c], tar);
  if (!near) return;
  // A dark patch in two flights suggests rooftop relief. Its type and
  // height are unknown. Use a simple ventilator with a projecting cap.
  for (const [u, v] of part.spots) {
    const x = valeriano.x + u,
      z = valeriano.z + v;
    const box = (y: number, r: number, h: number, col: number) =>
      member(b, [x - r, top + y, z], [x + r, top + y, z], 2 * r, h, col);
    box(0.069, 0.43, 0.14, 0x514b49);
    box(0.55, 0.28, 0.84, 0xd3c5b2);
    box(1.055, 0.25, 0.18, 0x434249);
    box(1.19, 0.385, 0.095, 0xf0ebdb);
  }
}

// Four palettes keep the adjoining parts of each courtyard legible as a
// single block. Only outlines and floor counts come from the cadastre.
export const vilelaRender = [0xe6d6c1, 0xeed9b8, 0xf0e0cb, 0xe2d6c5];
const accent = [0xa96950, 0xa27b56, 0xcc8058, 0x94786a];
const shade = [0x658078, 0x527571, 0x6a8278, 0x4d666c];
const stone = [0x907c6c, 0x857669, 0x988470, 0x837467];
const ivory = 0xf5ebd7,
  metal = 0x465459;

export function vilelaFront(
  b: Batch,
  part: Part,
  j: number,
  w: number,
  top: number,
  ground: number,
  f: (t: number, y: number, d?: number) => V,
  near: boolean,
) {
  // Every source polygon is counterclockwise in the x,z plane.
  const { zone, floors } = part,
    bays = part.edges[j],
    foot = top - floors * 3.1;
  const a = f(0, 0),
    d = f(w, 0),
    dx = (d[0] - a[0]) / w,
    dz = (d[2] - a[2]) / w;
  const x = (a[0] + d[0]) * 0.5 - valeriano.x,
    z = (a[2] + d[2]) * 0.5 - valeriano.z;
  const visible = dz * x - dx * z < 6 && Math.hypot(x, z) < 105;
  const pitch = w / bays.length;
  const face = (
    l: number,
    r: number,
    y: number,
    Y: number,
    o: number,
    c: number,
  ) => b.quad(f(l, y, o), f(r, y, o), f(r, Y, o), f(l, Y, o), c);
  const shelf = (
    l: number,
    r: number,
    y: number,
    h: number,
    o: number,
    c: number,
  ) => {
    b.quad(f(l, y, 0.018), f(r, y, 0.018), f(r, y, o), f(l, y, o), c);
    face(l, r, y - h, y, o, c);
    b.quad(
      f(l, y - h, 0.018),
      f(r, y - h, 0.018),
      f(r, y - h, o),
      f(l, y - h, o),
      0x897964,
    );
  };
  const walls = vilelaRender[zone],
    brick = accent[zone];
  if (bays.every((n) => n >= floors)) return;
  const plinth = foot + 2.94;
  face(0, w, ground, plinth, 0.028, stone[zone]);
  face(0, w, top - 0.48, top + 0.29, 0.035, floors < 3 ? walls : brick);
  face(0, w, top - 0.145, top + 0.32, 0.049, ivory);
  if (near) {
    b.quad(
      f(0, top + 0.32, 0.05),
      f(w, top + 0.32, 0.05),
      f(w, top + 0.32, -0.18),
      f(0, top + 0.32, -0.18),
      ivory,
    );
    face(0, w, top, top + 0.32, -0.18, 0xcac1b2);
    if (visible && w > 1.3 && floors > 2) {
      shelf(0, w, plinth + 0.09, 0.21, 0.205, ivory);
      shelf(0, w, top - 0.4, 0.075, 0.185, ivory);
    }
  }
  if (w < 1.82 || floors <= 1) return;
  for (const [i, adjacent] of bays.entries()) {
    if (adjacent >= floors) continue;
    const mid = (i + 0.5) * pitch;
    const seed = part.key[1] + 13 * j + i;
    const balcony =
      visible && pitch > 2.65 && ((i + zone) % 3 === 1 || bays.length === 1);
    const half = Math.min(pitch * 0.39, balcony ? 1.27 : 0.82),
      l = mid - half,
      r = mid + half;
    const deep = near && visible;
    if (balcony && deep)
      face(
        l - 0.19,
        r + 0.19,
        foot + 3.1 * Math.max(1, adjacent),
        top - 0.49,
        0.045,
        brick,
      );
    if (!adjacent) {
      const wide = mid - 0.43 * pitch,
        end = mid + 0.43 * pitch;
      const lobby = visible && i === Math.floor((bays.length - 1) / 2) && w > 5;
      const low = lobby ? ground : foot + 0.36;
      face(wide, end, low, plinth - 0.26, 0.061, metal);
      const start = b.xyz.length;
      face(wide + 0.09, end - 0.09, low + 0.09, plinth - 0.38, 0.078, 0x566367);
      if (near) {
        b.glazing.lobby(b.xyz, start);
        face(mid - 0.033, mid + 0.033, low, plinth - 0.29, 0.096, 0xa59c8d);
        if (lobby) {
          member(
            b,
            f(wide - 0.13, plinth - 0.14, 0.39),
            f(end + 0.13, plinth - 0.14, 0.39),
            0.79,
            0.105,
            shade[zone],
          );
          face(
            wide + 0.15,
            end - 0.15,
            plinth - 0.73,
            plinth - 0.62,
            0.094,
            0xd8d8ca,
          );
        } else if (visible && seed % 3 === 0) {
          face(wide, end, low + 0.09, plinth - 0.23, 0.11, 0x8e8880);
          for (let h = low + 0.24; h < plinth - 0.3; h += 0.28)
            face(wide, end, h, h + 0.038, 0.136, 0x595b58);
        }
      }
    }
    for (let k = Math.max(1, adjacent); k < floors; k++) {
      const floor = foot + k * 3.1;
      const y = floor + (balcony ? 0.29 : 0.83),
        Y = floor + 2.4;
      const depth = balcony ? 0.094 : 0.061;
      if (near) face(l - 0.067, r + 0.067, y - 0.083, Y + 0.085, depth, metal);
      const start = b.xyz.length;
      face(l, r, y, Y, depth + 0.019, 0x4b6067);
      if (!near) continue;
      if (b.xyz.length - start === 18) b.glazing.pane(start, dx, dz);
      if (!deep) continue;
      face(mid - 0.025, mid + 0.025, y, Y, depth + 0.038, ivory);
      const out = balcony ? 0.56 : 0.19;
      shelf(l - 0.115, r + 0.115, y, 0.102, out, ivory);
      b.quad(
        f(l - 0.08, y, 0.046),
        f(l - 0.08, Y + 0.09, 0.046),
        f(l - 0.08, Y + 0.09, 0.162),
        f(l - 0.08, y, 0.162),
        0xc7b7a3,
      );
      b.quad(
        f(r + 0.08, y, 0.046),
        f(r + 0.08, Y + 0.09, 0.046),
        f(r + 0.08, Y + 0.09, 0.162),
        f(r + 0.08, y, 0.162),
        0xc7b7a3,
      );
      if (balcony) {
        // Shallow loggias with solid spandrels, top rails and returns.
        for (const t of [l - 0.095, r + 0.095])
          b.quad(
            f(t, y, 0.121),
            f(t, y, out),
            f(t, y + 0.705, out),
            f(t, y + 0.705, 0.121),
            walls,
          );
        face(l - 0.095, r + 0.095, y, y + 0.65, out, walls);
        face(l - 0.095, r + 0.095, y + 0.65, y + 0.715, out + 0.012, ivory);
        for (const t of [l, r, mid])
          face(t - 0.024, t + 0.024, y + 0.71, y + 0.94, out - 0.01, metal);
        face(l - 0.09, r + 0.09, y + 0.916, y + 0.96, out, metal);
      }
      if ((seed + k * 7) % 5 < 2) {
        const drop = ((seed + 3 * k) % 3) * 0.23 + 0.35;
        face(l - 0.045, r + 0.045, Y - drop, Y + 0.065, 0.177, shade[zone]);
        face(l - 0.065, r + 0.065, Y - drop - 0.054, Y - drop, 0.2, ivory);
      }
    }
  }
}
