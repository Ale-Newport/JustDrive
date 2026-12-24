// Fixed observers outside the road. Count bus-to-car and bus-to-bus
// intersections and calls at the watched stop during the 90 s interval.
import { net } from "../tools/load-network.mjs";
import { Traffic, walker } from "../core/traffic.ts";
import { busBody, busPaths, avenuePaths } from "../core/transit.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { local, offset } from "../core/parking.ts";
import assert from "node:assert/strict";
import { cars } from "../core/vehicle.ts";
const rain = process.argv.includes("--rain");
import { frame } from "../core/light-frame.ts";
import { pirez, pirezRow } from "../core/pirez.ts";
import { riseAxis, riseRow } from "../core/pirez-rise.ts";
import { palmRow, palmAxis } from "../core/palm-crossing.ts";
let uphill = 0,
  upper = 0;
let walks = 0,
  sideWalks = 0;
let results = [],
  stalls = [],
  completed = 0;
for (const roadSet of [busPaths(net), avenuePaths(net)])
  for (let stopIndex = 0; stopIndex < roadSet[0].stops.length; stopIndex++)
    for (let seed = 0; seed < 40; seed++) {
      const road = roadSet[seed % 2],
        s = road.stops[stopIndex];
      const p = offset(road.at(s.station), -17, 12);
      const traffic = new Traffic(net, (seed % 3) + 1, seed, rain);
      let hit = false,
        arr = new Set();
      for (let n = 0; n < 30 * 90; n++) {
        if (n % 30 === 0) traffic.populate(p);
        traffic.tick(1 / 30, n / 30, p, 0);
        const buses = traffic.service.actors;
        {
          const people =
            roadSet === avenuePaths(net)
              ? [...traffic.avenue.walkers, walker(net, 211668, n / 30)]
              : traffic.school.walkers;
          for (const person of traffic.school.walkers)
            if (person.progress === 1) {
              if (Math.abs(frame(person, riseAxis).u - riseRow.u) < 0.01)
                uphill++;
              if (Math.abs(frame(person, palmAxis).u - palmRow.u) < 0.01)
                upper++;
              walks++;
              if (Math.abs(frame(person, pirez).u - pirezRow.u) < 0.01)
                sideWalks++;
            }
          for (const person of people)
            if (person)
              for (const [j, o] of traffic.participants.entries()) {
                const body =
                  o.bus !== undefined
                    ? busBody
                    : cars[trafficModel(o.slot ?? j)];
                assert.equal(
                  hullContact(o, body, person, { length: 0.6, width: 0.65 }),
                  undefined,
                  JSON.stringify({ seed, n, person, edge: o.edge }),
                );
              }
        }
        for (const a of buses) {
          if (a.platform) arr.add(a.platform);
          for (const [j, o] of [...traffic.agents, ...buses].entries()) {
            if (o === a) continue;
            let h = hullContact(
              a,
              busBody,
              o,
              o.bus !== undefined ? busBody : cars[trafficModel(o.slot ?? j)],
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
console.log("Cruces completos en Albahaca, Germán Pirez y Alférez", walks);
assert.ok(walks >= 160);
console.log(
  "De ellos junto al aparcamiento",
  sideWalks,
  "y en la subida",
  uphill,
  "y en Alférez",
  upper,
);
assert.ok(sideWalks > 0);
assert.deepEqual(results, []);
assert.deepEqual(stalls, []);
assert.equal(
  completed,
  40 * (busPaths(net)[0].stops.length + avenuePaths(net)[0].stops.length),
);
