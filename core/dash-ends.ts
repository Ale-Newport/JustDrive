import pairs from "./dash-ends.json";

// Ordinal in the source survey (including clipped intervals). Use the
// midpoint of two independent edge estimates only where both exist.
export function dashEnds(
  way: number,
  index: number,
  start: number,
  end: number,
) {
  const row = (pairs as Record<number, number[][]>)[way]?.find(
    ([k]) => k === index,
  );
  return row ? [(row[1] + row[3]) / 2, (row[2] + row[4]) / 2] : [start, end];
}
