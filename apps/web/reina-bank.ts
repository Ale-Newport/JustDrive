import { rng } from "../../core/network.ts";
import survey from "../../core/reina-sur.json";
import { lotHeight } from "./barry.ts";
import type { Batch, V } from "./world.ts";

// On these slopes the shadow of the ridge and unlit rock would look
// like a plantation if every dark patch produced a tall, radial tuft.
// Cues are local to the 1 m cells. Nothing here identifies species.
export function bankCover(
  b: Pick<Batch, "tri">,
  inside: (x: number, z: number) => boolean,
  terrain: (x: number, z: number) => V,
  quality: number,
  cells = survey.scrub,
) {
  const cache = new Map<number, V>();
  const sample = (x: number, z: number) => {
    const key = x * 65536 + z;
    let p = cache.get(key);
    if (!p) cache.set(key, (p = terrain(x, z)));
    return p;
  };
  for (const [u, v, dark, code] of cells) {
    // Seed with the position so clipping, adding or sorting cells preserves
    // every clump. Keep the low detail subset at identical coordinates.
    let k = Math.imul(u, 73856093) ^ Math.imul(v, 19349663);
    k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
    const rnd = rng(k ^ (k >>> 16));
    const x = 46365.48 + u + 0.08 + 0.84 * rnd(),
      z = 10128.6 + v + 0.08 + 0.84 * rnd();
    if (!inside(x, z)) continue;
    const green = !!(code & 4),
      rough = !!(code & 1),
      shadow = !!(code & 2);
    if (!quality && !green && k & 3) continue;
    const y = lotHeight(x, z, sample),
      angle = 6.283185 * rnd();
    const spread =
      0.5 +
      0.24 * Math.sin(0.63 * u + 0.24 * v) +
      0.26 * Math.sin(0.32 * v - 0.17 * u);
    const size = (0.32 + 0.54 * spread + 0.38 * rnd()) * (0.58 + 0.0042 * dark);
    const stone = !green && rnd() < (rough ? 0.49 : 0.78);
    if (stone) {
      const n = quality ? 6 : 4,
        radius = Math.min(0.65, (0.21 + 0.47 * rnd()) * size);
      const h = radius * (0.21 + 0.53 * rnd());
      const top: V = [x + 0.14 * radius, y + h, z - 0.08 * radius];
      const base: V[] = [],
        shoulder: V[] = [];
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const palette = shadow
        ? [0x48423f, 0x524e4a, 0x625b54]
        : [0x74675b, 0x897a6b, 0x655a52];
      const phase = Math.floor(3 * rnd());
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.21 * rnd()) * 2 * Math.PI) / n;
        const dx = radius * (0.66 + 0.6 * rnd()) * Math.cos(a),
          dz = radius * 0.69 * Math.sin(a);
        const X = dx * c - dz * s,
          Z = dx * s + dz * c;
        const floor = lotHeight(x + X, z + Z, sample);
        base.push([x + X, floor - 0.053, z + Z]);
        shoulder.push([
          x + 0.69 * X,
          y + 0.67 * (floor - y) + h * (0.35 + 0.47 * rnd()),
          z + 0.69 * Z,
        ]);
      }
      for (let j = 0; j < n; j++) {
        const next = (j + 1) % n,
          col = palette[(j + phase) % 3];
        if (!quality) {
          b.tri(base[next], base[j], top, col);
          continue;
        }
        b.tri(base[next], base[j], shoulder[j], palette[2]);
        b.tri(shoulder[j], shoulder[next], base[next], col);
        b.tri(shoulder[next], shoulder[j], top, palette[phase]);
      }
      continue;
    }
    const bush = green || (rough && rnd() < 0.29);
    const h =
      size * (green ? 0.94 : bush ? 0.69 : 0.39) * (0.65 + 0.74 * rnd());
    const n = quality ? (green ? 26 : bush ? 17 : 11) : 6;
    const colours = green
      ? [0x344126, 0x667133, 0x525d2e, 0x868341]
      : bush
        ? [0x4c402f, 0x76683e, 0x5b5531, 0x958253]
        : [0x69543a, 0xaf905e, 0x91815a, 0xb3a074];
    // A narrow root cluster, offset branches and bent tips. Keep irregular
    // silhouettes when viewed from the driver's seat along the wall.
    for (let j = 0; j < n; j++) {
      const a = angle + j * 2.39996 + 0.42 * rnd();
      const c = Math.cos(a),
        s = Math.sin(a);
      const r = (0.13 + 0.84 * rnd()) * h;
      const root: V = [x + 0.14 * r * c, y - 0.047, z + 0.14 * r * s];
      const tip = h * (1.16 - (0.37 * r) / h) * (0.68 + 0.49 * rnd());
      const w = (bush ? 0.135 : 0.071) * h + 0.012;
      const X = x + 0.57 * r * c + 0.11 * h,
        Z = z + 0.57 * r * s - 0.08 * h;
      const l: V = [X - w * s, y + tip * 0.61, Z + w * c],
        p: V = [X + w * s, y + tip * 0.68, Z - w * c];
      b.tri(root, l, p, colours[0]);
      b.tri(
        p,
        l,
        [x + r * c + 0.24 * h, y + tip, z + r * s - 0.12 * h],
        colours[1 + Math.floor(3 * rnd())],
      );
    }
  }
}
