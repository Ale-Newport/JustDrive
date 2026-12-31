// Hold the observer off the carriageway and the track. Both directions,
// the whole return loop and all crossing controllers stay active.
import { net } from "./load-network.mjs";
import * as cycling from "../core/cycling.ts";
import { footstep } from "../core/walker-motion.ts";
import { hullDistance } from "../core/contact.ts";
import { atCourt, matias, crossingU } from "../core/matias.ts";
import { distance } from "../core/network.ts";
const { CycleTraffic, riderSize } = cycling;
const foot = { length: 0.39, width: 0.46 };
const seconds = 300;
const results = [];
for (const u of [65, crossingU - 25, 515]) {
  const observer = { ...atCourt(u, -22), yaw: matias.yaw };
  for (const density of [1, 2, 3]) {
    const cycles = new CycleTraffic();
    const stats = {
      u,
      density,
      steps: 0,
      crossed: 0,
      turns: 0,
      walkerHits: 0,
      riderHits: 0,
      moving: 0,
      repeated: 0,
      maxSpeedStep: 0,
      walkPairs: 0,
      walkHeld: 0,
      minToWalker: Infinity,
      minBike: Infinity,
    };
    const previous = new Map();
    let last;
    for (let tick = 0; tick < 120 * seconds; tick++) {
      if (!(tick % 4))
        cycles.tick(net, 1 / 30, tick / 120, observer, [], density);
      const riders = cycles.riders.map(
        (r) => cycling.riderStep?.(r, tick) ?? r,
      );
      const raw = u > 150 && u < 420 ? cycles.person : cycles.outer.person;
      const walker = raw && footstep(raw, tick);
      if (walker?.walking && last?.walking) {
        stats.walkPairs++;
        if (distance(walker, last) < 1e-6) stats.walkHeld++;
      }
      if (walker?.progress === 1 && last?.progress < 1) stats.crossed++;
      last = walker;
      stats.steps++;
      for (let j = 0; j < riders.length; j++) {
        const a = riders[j],
          before = previous.get(a.id);
        if (before) {
          if (before.dir !== a.dir) stats.turns++;
          stats.maxSpeedStep = Math.max(
            stats.maxSpeedStep,
            Math.abs(a.v - before.v),
          );
          if (a.v > 0.4 && before.v > 0.4) {
            stats.moving++;
            if (distance(a, before) < 1e-6) stats.repeated++;
          }
        }
        previous.set(a.id, { ...a });
        if (walker && distance(a, walker) < 15) {
          const gap = hullDistance(a, riderSize, walker, foot);
          if (gap === 0) stats.walkerHits++;
          stats.minToWalker = Math.min(stats.minToWalker, gap);
        }
        for (const b of riders.slice(0, j)) {
          if (distance(a, b) > 12) continue;
          const gap = hullDistance(a, riderSize, b, riderSize);
          if (gap === 0) {
            stats.riderHits++;
            stats.first ??= { tick, a: { ...a }, b: { ...b } };
          }
          stats.minBike = Math.min(stats.minBike, gap);
        }
      }
    }
    results.push(stats);
  }
}
console.log(JSON.stringify({ seconds, results }, null, 2));
