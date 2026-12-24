import avenue from "./juan-bloques.json";
import data from "./archivero-bloques.json";

const same = (a: number[], b: number[]) =>
  a === b || (a.length === b.length && a.every((v, i) => v === b[i]));
export const residences = [...data.parts, ...avenue.parts];
const parts = new Map(residences.map((p) => [p.raw, p]));
const candidates = new Set(residences.map(({ raw }) => raw[1]));

export function archPart(row: number[]) {
  if (!candidates.has(row[1])) return;
  return parts.get(row) ?? residences.find((p) => same(p.raw, row));
}

// Apply the replacement atomically. A refreshed or already expanded tile
// must never get a second set of walls, or lose an unmatched building.
export function replaceBlocks(
  rows: number[][],
  data: { source: number[][]; parts: { raw: number[] }[] },
) {
  const match = rows.filter((row) =>
    data.source.some((s) => s[1] === row[1] && same(row, s)),
  );
  if (
    match.length !== data.source.length ||
    data.source.some((s) => !match.some((row) => same(row, s))) ||
    rows.some((row) =>
      data.parts.some((p) => p.raw[1] === row[1] && same(p.raw, row)),
    )
  )
    return rows;
  return rows
    .filter((row) => !match.includes(row))
    .concat(data.parts.map((p) => p.raw));
}

export const archBlocks = (rows: number[][]) => replaceBlocks(rows, data);
// Each site can be upgraded independently when the complete original
// set is present. A partial update to one need not suppress the other.
export const streetBlocks = (rows: number[][]) =>
  replaceBlocks(archBlocks(rows), avenue);
export const avenueResidence = (p: (typeof residences)[number]) =>
  avenue.parts.some((a) => a === p);

// Wind and diffuse-light rasters fill the same even-odd intervals through
// all rings. The interior coordinates have no leading storey height.
export function archContours<T>(
  row: number[],
  outer: T[],
  point: (x: number, z: number) => T,
) {
  const contours = [outer];
  for (const ring of archPart(row)?.wells ?? []) {
    const inner: T[] = [];
    for (let i = 0; i < ring.length; i += 2)
      inner.push(point(ring[i] / 10, ring[i + 1] / 10));
    contours.push(inner);
  }
  return contours;
}

function inside(ring: number[], x: number, z: number, start: number) {
  let hit = false;
  for (let i = start, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if (
      ring[i + 1] > z !== ring[j + 1] > z &&
      x <
        ((ring[j] - ring[i]) * (z - ring[i + 1])) /
          (ring[j + 1] - ring[i + 1]) +
          ring[i]
    )
      hit = !hit;
  }
  return hit;
}

export function insideBuilding(row: number[], x: number, z: number) {
  return (
    inside(row, x * 10, z * 10, 1) &&
    !archPart(row)?.wells.some((r) => inside(r, x * 10, z * 10, 0))
  );
}
