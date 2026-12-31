import { activity } from "./district-demand.ts";
import { eastLip, homeSite, westLip } from "./home.ts";
import { at } from "./light-frame.ts";
import type { Stroll } from "./strolls.ts";

// The surveyed frontage has its own tiled slabs instead of StreetField.
// Each walk stays on one continuous stretch, away from the service drives
// and the lowered kerbs of the crossing. Stations are metres from the
// north end of the residential block. Counts and pace are scenario choices.
export function hoyaWalks(hour: number): Stroll[] {
  const people = activity("hoya", hour);
  if (!people) return [];
  function walk(west: boolean, start: number, end: number): Stroll {
    const n = end - start + 1;
    const x = new Float32Array(n),
      z = new Float32Array(n),
      height = new Float32Array(n),
      aside = new Float32Array(n).fill(0.29),
      distance = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = start + i;
      // The tree at station 63.8 is further into the walk. Pass its grate
      // on the building side, then return before the next projecting bay.
      const bend = Math.max(0, 1 - ((u - 64) / 5) ** 2);
      const depth = west ? 3.38 : 2.54 + 0.19 * bend * bend;
      const p = at(
        u,
        west ? westLip(u) + depth : -eastLip(u) - depth,
        homeSite,
      );
      x[i] = p.x;
      z[i] = p.z;
      // Same crossfall as sidewalk() from the kerb joint to the outer edge.
      height[i] = 0.126 - (0.004 * (depth - 0.29)) / (4.85 - 0.29);
      if (i)
        distance[i] =
          distance[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
    }
    return {
      x,
      z,
      height,
      aside,
      at: distance,
      length: distance[n - 1],
      closed: false,
      seed: 32196776 * 2 + Number(west),
      people,
      pace: west ? 1.37 : 1.21,
      pause: west ? 7 : 10,
    };
  }
  return [walk(false, 15, 142), walk(true, 25, 184)];
}
