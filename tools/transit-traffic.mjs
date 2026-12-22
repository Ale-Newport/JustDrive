// Fixed observers outside the road. Count bus-to-car and bus-to-bus
// intersections and calls at the watched stop during the 90 s interval.
import { net } from "../tools/load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { busBody, busPaths } from "../core/transit.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { local, offset } from "../core/parking.ts";
import assert from "node:assert/strict";
import { cars } from "../core/vehicle.ts";
let results = [],
  stalls = [],
  completed = 0;
for (let stopIndex = 0; stopIndex < 3; stopIndex++)
  for (let seed = 0; seed < 40; seed++) {
    const road = busPaths(net)[seed % 2],
      s = road.stops[stopIndex];
    const p = offset(road.at(s.station), -17, 12);
    const traffic = new Traffic(net, (seed % 3) + 1, seed);
    let hit = false,
      arr = new Set();
    for (let n = 0; n < 30 * 90; n++) {
      if (n % 30 === 0) traffic.populate(p);
      traffic.tick(1 / 30, n / 30, p, 0);
      const buses = traffic.service.actors;
      for (const a of buses) {
        if (a.platform) arr.add(a.platform);
        for (const [j, o] of [...traffic.agents, ...buses].entries()) {
          if (o === a) continue;
          let h = hullContact(
            a,
            busBody,
            o,
            o.bus !== undefined ? busBody : cars[trafficModel(j)],
          );
          if (h && !hit) {
            hit = true;
            results.push([
              s.ref,
              seed,
              (n / 30).toFixed(2),
              a.edge,
              o.edge,
              Math.round(a.travel),
              Math.round(local(o, a).along),
              Math.round(local(o, a).right),
            ]);
          }
        }
      }
    }
    if (!arr.has(s.ref)) stalls.push([s.ref, seed, [...arr]]);
    else completed++;
  }
console.log("contacts", results.length, JSON.stringify(results));
console.log("stalls", stalls.length, JSON.stringify(stalls));

console.log("Visitas observadas", completed);
assert.deepEqual(results, []);
assert.deepEqual(stalls, []);
assert.equal(completed, 120);
