import assert from "node:assert/strict";
import { net } from "../tools/load-network.mjs";
import { farinos, farinosPavement, farinosRing } from "../core/farinos.ts";
import { Traffic, walker } from "../core/traffic.ts";
// Fixed observer on the island. Track the first arrival and departure
// per actor and count overlaps for pairs inside the 45 m area of interest.
import { busBody } from "../core/transit.ts";
import { distance } from "../core/network.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
let onFoot = 0,
  refugeContacts = [],
  legs = 0,
  results = [],
  entered = 0,
  passed = 0,
  miss = 0,
  visits = 0;
for (let seed = 0; seed < Number(process.argv[2] ?? 72); seed++) {
  const p = { x: farinos.x, z: farinos.z, yaw: 0, v: 0 };
  const t = new Traffic(net, (seed % 3) + 1, seed),
    seen = new Set(),
    done = new Set(),
    pair = new Set(),
    buses = new Set();
  for (let n = 0; n < 90 * 30; n++) {
    if (n % 30 === 0) t.populate(p);
    t.tick(1 / 30, n / 30, p, 0);
    const list = t.participants;
    const walking = [19715, 24456]
      .map((i) => walker(net, i, n / 30))
      .filter(Boolean);
    for (const p of t.commercial.walkers) if (p.progress === 1) legs++;
    for (const [i, a] of list.entries()) {
      if (distance(a, farinos) > 55) continue;
      for (const b of t.commercial.walkers) {
        if (
          hullContact(
            a,
            a.bus !== undefined ? busBody : cars[trafficModel(a.slot ?? i)],
            b,
            { width: 0.54, length: 0.54 },
          ) &&
          refugeContacts.at(-1)?.[0] !== seed
        )
          refugeContacts.push([
            seed,
            n,
            a.edge,
            a.t,
            a.v,
            b.progress,
            b.x,
            b.z,
            a.x,
            a.z,
          ]);
      }
      for (const b of walking)
        if (
          hullContact(
            a,
            a.bus !== undefined ? busBody : cars[trafficModel(a.slot ?? i)],
            b,
            {
              width: 0.54,
              length: 0.54,
            },
          )
        )
          onFoot++;
      if (distance(a, farinos) > 45) continue;
      if (a.bus !== undefined) buses.add(a.bus);
      if (farinosRing.has(net.way(a.edge)[0])) seen.add(a);
      else if (seen.has(a)) done.add(a);
      if (!farinosPavement(a) && distance(a, farinos) < 39) miss++;
      for (let j = i + 1; j < list.length; j++) {
        const o = list[j];
        if (distance(o, farinos) > 45 || distance(o, a) > 11) continue;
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
  {
    entered,
    passed,
    visits,
    miss,
    onFoot,
    contacts: results.length,
    legs,
    refugeContacts: refugeContacts.length,
  },
  JSON.stringify(refugeContacts.slice(0, 5)),
  JSON.stringify(results.slice(0, 20)),
);
assert.equal(miss, 0);
assert.equal(refugeContacts.length, 0);
assert.ok(legs >= 6 * Number(process.argv[2] ?? 72));
assert.deepEqual(results, []);
assert.equal(onFoot, 0);
assert.ok(passed >= Number(process.argv[2] ?? 72) * 2);
