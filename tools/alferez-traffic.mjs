import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { alferez, alferezPavement, nearAlferez } from "../core/alferez.ts";
import { Traffic } from "../core/traffic.ts";
// Fixed observer behind the fence. Track the first arrival and departure
// per actor and count overlaps for pairs inside the 25 m area of interest.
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
  const p = { x: alferez.x + 24, z: alferez.z + 22, yaw: 0, v: 0 };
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
      if (distance(a, alferez) > 25) continue;
      if (a.bus !== undefined) buses.add(a.bus);
      if (distance(a, alferez) < 8) seen.add(a);
      else if (seen.has(a) && distance(a, alferez) > 19) done.add(a);
      if (
        !alferezPavement(alferez.ways[0], a) &&
        nearAlferez(net.way(a.edge)[0], a)
      )
        miss++;
      for (let j = i + 1; j < list.length; j++) {
        const o = list[j];
        if (distance(o, alferez) > 25 || distance(o, a) > 11) continue;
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
assert.equal(results.length, 0);
assert.ok(passed >= 600 && visits >= 144);
