// Match only entire edges shared by two imported footprints. Opposite
// interior half-planes exclude duplicate outlines. Keep the solid mesh
// on both sides, since the eaves and streaming distances can differ.
type City = Record<string, number[][]>;
type Shared = Map<number[], Set<number>>;
const byCity = new WeakMap<City, Map<number, Shared>>();
export function partyWalls(city: City, sector: number) {
  let cache = byCity.get(city);
  if (!cache) byCity.set(city, (cache = new Map()));
  const saved = cache.get(sector);
  if (saved) return saved;
  const result: Shared = new Map();
  cache.set(sector, result);
  const local = city[sector];
  if (!local?.length) return result;
  type Side = { to: number; raw: number[]; edge: number };
  const sides = new Map<number, Side[]>();
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const key = sector + i * 512 + j;
      const rows = city[key];
      if (!rows) continue;
      for (const raw of rows) {
        let area = 0;
        for (let p = 1; p < raw.length; p += 2) {
          const q = p + 2 < raw.length ? p + 2 : 1;
          area += raw[p] * raw[q + 1] - raw[q] * raw[p + 1];
        }
        if (!area) continue;
        for (let p = 1; p < raw.length; p += 2) {
          const q = p + 2 < raw.length ? p + 2 : 1;
          // The local decimetre grid spans fewer than 2^20 units on each axis.
          const a = raw[p] * 1048576 + raw[p + 1],
            b = raw[q] * 1048576 + raw[q + 1];
          if (a === b) continue;
          const from = area > 0 ? a : b,
            to = area > 0 ? b : a;
          for (const entry of sides.get(to) ?? []) {
            if (entry.to !== from || entry.raw === raw) continue;
            for (const [outline, idx] of [
              [raw, (p - 1) / 2],
              [entry.raw, entry.edge],
            ] as const) {
              if (!local.includes(outline)) continue;
              let seen = result.get(outline);
              if (!seen) result.set(outline, (seen = new Set()));
              seen.add(idx);
            }
          }
          const group = sides.get(from) ?? [];
          group.push({ to, raw, edge: (p - 1) / 2 });
          sides.set(from, group);
        }
      }
    }
  return result;
}
