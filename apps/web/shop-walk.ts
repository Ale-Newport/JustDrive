import plan from "./mall.json";
import { frame } from "../../core/light-frame.ts";
import { boulevards } from "../../core/mall.ts";

// The north and south street-facing runs in the checked building rings.
// Stop at the corner by the roundabout and at the returns towards the
// car parks. The opposite carriageway has no shop plots on its sidewalk.
const ranges = [
  [9, 18],
  [0, 1],
];
const fronts = ranges.map(([first, last], i) =>
  plan.plots[i].outline
    .slice(first, last + 2)
    .map(([x, z]) => frame({ x, z }, boulevards[2 * i]))
    .sort((a, b) => a.u - b.u),
);

export function onShopWalk(south: boolean, wall: number) {
  const [a, b] = ranges[Number(south)];
  return wall >= a && wall <= b;
}

export function walkBack(index: number, u: number) {
  if (index % 2) return 12.63;
  const line = fronts[index / 2];
  const base = 16.13;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i];
    if (u < a.u || u > b.u) continue;
    const depth = a.q + ((b.q - a.q) * (u - a.u)) / (b.u - a.u);
    // Let the deck disappear just inside the building. Blend to the
    // existing return at both ends without changing the surveyed lip.
    const blend = Math.max(
      0,
      Math.min(1, (u - line[0].u) / 6, (boulevards[index].length - u) / 6),
    );
    return base + Math.max(0, depth + 0.46 - base) * blend;
  }
  return base;
}
