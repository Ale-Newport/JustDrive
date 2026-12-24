import data from "./archivero-bloques.json";

const same = (a: number[], b: number[]) =>
  a === b || (a.length === b.length && a.every((v, i) => v === b[i]));
const parts = new Map(data.parts.map((p) => [p.raw, p]));
const candidates = new Set(data.parts.map(({ raw }) => raw[1]));

export function archPart(row: number[]) {
  if (!candidates.has(row[1])) return;
  return parts.get(row) ?? data.parts.find((p) => same(p.raw, row));
}

// Apply the replacement atomically. A refreshed or already expanded tile
// must never get a second set of walls, or lose an unmatched building.
export function archBlocks(rows: number[][]) {
  const match = data.source.map((source) =>
    rows.find((row) => row[1] === source[1] && same(row, source)),
  );
  if (match.includes(undefined) || rows.some((row) => archPart(row)))
    return rows;
  return rows
    .filter((row) => !match.includes(row))
    .concat(data.parts.map((p) => p.raw));
}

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
