import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars } from "../core/vehicle.ts";
import { Traffic } from "../core/traffic.ts";
import { atCourt, coordinates, matias } from "../core/matias.ts";
import { riderSize } from "../core/cycling.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
const walker = { width: 0.46, length: 0.39 };
const counts = {
  runs: 0,
  crossed: 0,
  walkContacts: 0,
  cycleContacts: 0,
  paired: 0,
  departures: 0,
  waiting: 0,
};
for (let seed = 1; seed <= 36; seed++) {
  const traffic = new Traffic(net, 1 + (seed % 3), seed);
  const pos = { ...atCourt(321, -8), yaw: matias.yaw };
  let moving = false;
  const stopped = new Set(),
    passed = new Set();
  for (let n = 0; n < 2700; n++) {
    if (n % 30 === 0) traffic.populate(pos);
    traffic.tick(1 / 30, n / 30, pos);
    const { riders, person } = traffic.cycles;
    if (person?.walking && !moving) counts.crossed++;
    moving = !!person?.walking;
    function contact(a, b, key) {
      if (!counts[key]++)
        console.log(
          "First contact",
          seed,
          n / 30,
          key,
          coordinates(a),
          coordinates(b),
        );
    }
    for (const a of riders) {
      if (a.v < 0.02) stopped.add(a.id);
      if (stopped.has(a.id) && a.v > 1) passed.add(a.id);
      if (person && hullContact(a, riderSize, person, walker))
        contact(a, person, "walkContacts");
      for (const b of riders)
        if (a.id < b.id && hullContact(a, riderSize, b, riderSize))
          contact(a, b, "paired");
    }
    for (const [i, car] of traffic.agents.entries()) {
      const box = cars[trafficModel(i)];
      if (person && hullContact(car, box, person, walker))
        contact(car, person, "walkContacts");
      for (const rider of riders)
        if (hullContact(car, box, rider, riderSize))
          contact(car, rider, "cycleContacts");
    }
  }
  counts.waiting += stopped.size;
  counts.departures += passed.size;
  counts.runs++;
}
console.log(counts);
assert.equal(counts.walkContacts + counts.cycleContacts + counts.paired, 0);
assert.ok(counts.crossed >= counts.runs * 2 && counts.departures > 0);
