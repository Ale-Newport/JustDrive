import rows from "./bumps.json";
import type { Network } from "./network.ts";

// The coarse terrain runs below the streets, but its triangles cut the
// corners of a sharp slope and come out through the asphalt here and there.
// tools/bumps.mjs finds those places. Each row holds the position and the
// centimetres that the ground has to go down under that piece of road.
export type Bump = readonly [number, number, number];
const cell = 20,
  key = (x: number, z: number) =>
    Math.floor(x / cell) * 8192 + Math.floor(z / cell),
  // Metres around the place with the full depth, and to nothing.
  flat = 2.2,
  reach = 5.5;

export class Bumps {
  private cells = new Map<number, Bump[]>();
  constructor(list: Iterable<Bump> = rows as unknown as Bump[]) {
    for (const row of list) this.add(row);
  }
  add(row: Bump) {
    const keys = new Set<number>();
    for (const u of [-reach, reach])
      for (const v of [-reach, reach]) keys.add(key(row[0] + u, row[1] + v));
    for (const k of keys) {
      const list = this.cells.get(k);
      if (list) list.push(row);
      else this.cells.set(k, [row]);
    }
  }
  at(x: number, z: number) {
    const list = this.cells.get(key(x, z));
    if (!list) return 0;
    let res = 0;
    for (const [a, b, cm] of list) {
      const d = Math.hypot(x - a, z - b);
      if (d < reach)
        res = Math.max(
          res,
          (cm / 100) * Math.min(1, (reach - d) / (reach - flat)),
        );
    }
    return res;
  }
}
const known = new Bumps();

// Metres from the ground down to the coarse terrain drawn under it.
export function buried(net: Network, x: number, z: number, bumps = known) {
  const { levels } = net;
  return (
    0.48 +
    (levels?.touches(x, z)
      ? levels.onSlope(x, z)
        ? levels.sink(x, z)
        : levels.behind(x, z)
      : 0) +
    bumps.at(x, z)
  );
}
// Size of the squares of that terrain.
export const grain = (net: Network, x: number, z: number) =>
  net.levels?.touches(x, z) ? 1.25 : 5;
