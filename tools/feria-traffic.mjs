import assert from "node:assert/strict";
import { net } from "../tools/load-network.mjs";
import { feria, feriaPavement, feriaRing, nearFeria } from "../core/feria.ts";
import { Traffic } from "../core/traffic.ts";
// Fixed observer on the island. Track the first arrival and departure
// per actor and count overlaps for pairs inside the 32 m area of interest.
import { busBody } from "../core/transit.ts";
import { distance } from "../core/network.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
const wet = process.argv.includes("--wet");
let results = [],
  entered = 0,
  passed = 0,
  miss = 0,
  visits = 0;
for (let seed = 0; seed < 144; seed++) {
  const p = { x: feria.x, z: feria.z, yaw: 0, v: 0 };
  const t = new Traffic(net, (seed % 3) + 1, seed, wet),
    seen = new Set(),
    done = new Set(),
    pair = new Set(),
    buses = new Set();
  for (let n = 0; n < 90 * 30; n++) {
    if (n % 30 === 0) t.populate(p);
    t.tick(1 / 30, n / 30, p, 0);
    const list = t.participants;
    for (const [i, a] of list.entries()) {
      if (distance(a, feria) > 32) continue;
      if (a.bus !== undefined) buses.add(a.bus);
      if (feriaRing.has(net.way(a.edge)[0])) seen.add(a);
      else if (seen.has(a)) done.add(a);
      if (!feriaPavement(feria.ring[0], a) && nearFeria(net.way(a.edge)[0], a))
        miss++;
      for (let j = i + 1; j < list.length; j++) {
        const o = list[j];
        if (distance(o, feria) > 32 || distance(o, a) > 11) continue;
        const h = hullContact(
          a,
          a.bus !== undefined ? busBody : cars[trafficModel(a.slot ?? i)],
          o,
          o.bus !== undefined ? busBody : cars[trafficModel(o.slot ?? j)],
        );
        if (h && !pair.has(a)) {
          pair.add(a);
          results.push([
            seed,
            n,
            a.edge,
            o.edge,
            a.bus,
            o.bus,
            a.v.toFixed(2),
            o.v.toFixed(2),
          ]);
        }
      }
    }
  }
  entered += seen.size;
  passed += done.size;
  visits += buses.size;
}
console.log(
  { wet, entered, passed, visits, miss, contacts: results.length },
  JSON.stringify(results.slice(0, 20)),
);
assert.equal(miss, 0);
assert.deepEqual(results, []);
assert.ok(passed >= 1000 && visits >= 144);
