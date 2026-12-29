import { frame } from "./light-frame.ts";
import type { Point } from "./network.ts";
import survey from "./hoya-axis.json";

import { dashEnds } from "./dash-ends.ts";

export const axisPaint = [
  ...survey.dashes.map(([a, b, q], i) => [...dashEnds(32196776, i, a, b), q]),
  survey.south,
];
export const poleSites = survey.lamps;
export const stripeHalf = 0.073;

export function coversAxis(u: number) {
  return (
    (u >= survey.dashes[0][0] - 1.5 && u < 25.5) ||
    (u >= survey.south[0] - 0.9 && u <= survey.south[1] + 1)
  );
}
export function axisMarked(p: Point) {
  const { u, q } = frame(p);
  if (Math.abs(q) > 0.5 || u < axisPaint[0][0] || u > survey.south[1])
    return false;
  let lo = 0,
    hi = axisPaint.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (axisPaint[mid][1] < u) lo = mid + 1;
    else hi = mid;
  }
  const [a, b, v] = axisPaint[lo];
  return u >= a && u <= b && Math.abs(v - q) <= stripeHalf;
}
