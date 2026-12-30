import { homeSite, homeDrains, centralDrains } from "./home.ts";
import { mallGrates } from "./mall.ts";
import { at } from "./light-frame.ts";
import { coverage } from "./paint-area.ts";
import type { Mark } from "./markings.ts";

function world([u, q]: number[]): [number, number] {
  const { x, z } = at(u, q, homeSite);
  return [x, z];
}

const grates: Mark[] = [
  ...[...homeDrains, ...centralDrains].map(({ a, b, width }) => ({
    a: world(a),
    b: world(b),
    width,
  })),
  ...mallGrates,
];

// A wheel at 50 km/h may pass an entire grate between recorded poses.
// Clip the inlet against each square of the *water* grid once, rather
// than smearing the grip under the wheel across a metre of asphalt.
export function grateGrid(
  perMetre: number,
  key: (i: number, j: number) => number,
) {
  const result = new Map<number, number>();
  const size = 1 / perMetre;
  for (const { a, b, width } of grates) {
    // Use local coordinates so clipping doesn't lose precision in the
    // large island frame. A unit cell has equal half-length and half-width.
    const share = coverage([
      { a: [0, 0], b: [b[0] - a[0], b[1] - a[1]], width },
    ]);
    const d = width / 2;
    const x0 = Math.floor((Math.min(a[0], b[0]) - d) * perMetre);
    const x1 = Math.floor((Math.max(a[0], b[0]) + d) * perMetre);
    const z0 = Math.floor((Math.min(a[1], b[1]) - d) * perMetre);
    const z1 = Math.floor((Math.max(a[1], b[1]) + d) * perMetre);
    for (let i = x0; i <= x1; i++)
      for (let j = z0; j <= z1; j++) {
        const fraction = share(
          (i + 0.5) * size - a[0],
          (j + 0.5) * size - a[1],
          0,
          size,
          0,
          1 / 0.7,
        );
        if (fraction > 0) result.set(key(i, j), fraction);
      }
  }
  return result;
}
