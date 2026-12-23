import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { boulevards } from "../core/mall.ts";
import { at, frame } from "../core/light-frame.ts";
import { Traffic } from "../core/traffic.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import { busBody } from "../core/transit.ts";

// Observers on the frontage, away from moving vehicles. Track the two
// crossings on either side of the median separately.
const count = Number(process.argv[2] ?? 24);
const conflicts = [];
for (const [west, east] of [
  [0, 1],
  [2, 3],
]) {
  const road = boulevards[west];
  for (const end of [0, 1]) {
    const p = at(end ? road.length - 19 : 19, 13, road);
    const pair = [road.crossings[end], boulevards[east].crossings[1 - end]];
    const totals = [0, 0],
      requests = [0, 0];
    for (let seed = 0; seed < count; seed++) {
      const traffic = new Traffic(net, (seed % 3) + 1, seed);
      for (let n = 0; n < 2700; n++) {
        if (n % 30 === 0) traffic.populate(p);
        traffic.tick(1 / 30, n / 30, p);
        for (const [k, c] of pair.entries()) {
          if (traffic.commercial.requested.has(c.node)) requests[k]++;
          for (const w of traffic.commercial.walkers) {
            const { u, q } = frame(w, c);
            if (Math.abs(q) > 7.8 || Math.abs(u) > 0.03) continue;
            if (w.progress === 1) totals[k]++;
            if (Math.abs(q) < 4.5) assert.ok(w.walking);
            for (const [j, a] of traffic.participants.entries()) {
              if (Math.hypot(a.x - w.x, a.z - w.z) > 9) continue;
              const car =
                a.bus !== undefined ? busBody : cars[trafficModel(a.slot ?? j)];
              const hit = hullContact(a, car, w, { width: 0.65, length: 0.6 });
              if (
                hit &&
                conflicts.length < 8 &&
                conflicts.at(-1)?.seed !== seed
              )
                conflicts.push({
                  seed,
                  n,
                  node: c.node,
                  edge: a.edge,
                  v: a.v,
                  depth: hit.depth,
                  progress: w.progress,
                });
            }
          }
        }
      }
    }
    console.log({
      nodes: pair.map((c) => c.node),
      sessions: count,
      totals,
      requests,
    });
    assert.ok(totals.every((n) => n > 0) && requests.every((n) => n > 0));
  }
}
assert.deepEqual(conflicts, []);
