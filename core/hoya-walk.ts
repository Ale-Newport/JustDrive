import { activity } from "./district-demand.ts";
import { eastLip, homeSite, westLip } from "./home.ts";
import { at } from "./light-frame.ts";
import type { Network } from "./network.ts";
import { halfStreet } from "./hoya-landing.ts";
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

// The straight crosses a sector boundary. Both routes have a single owner
// and stop outside the 12 m walks of the two people who use the crossings.
export function landingWalks(net: Network, hour: number): Stroll[] {
  const busy = activity("hoya", hour);
  if (!busy) return [];
  const axis = net.point(26556, 0, false);
  return [-1, 1].map((side) => {
    const homes = side < 0;
    const start = homes ? 16 : 21;
    const length = homes ? 194 : 183;
    const n = length + 1;
    const x = new Float32Array(n),
      z = new Float32Array(n);
    const distance = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = at(start + i, side * (halfStreet + 1.56), axis);
      x[i] = p.x;
      z[i] = p.z;
      distance[i] = i;
    }
    return {
      x,
      z,
      at: distance,
      height: new Float32Array(n).fill(0.122),
      aside: new Float32Array(n).fill(0.284),
      length,
      closed: false,
      seed: 40890551 * 2 + Number(homes),
      // More people on the residential side. Quieter beside the vacant lot.
      people: homes ? busy + 1 : busy,
      pace: homes ? 1.27 : 1.415,
      pause: homes ? 8.3 : 5.7,
    };
  });
}
