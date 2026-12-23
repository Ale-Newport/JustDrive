// node --import tsx tools/diego-traffic.mjs [seeds]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import {
  diegoFrame,
  diegoPoint,
  diegoCars,
  diegoNode,
  diegoWay,
} from "../core/diego.ts";

const seeds = Number(process.argv[2] ?? 16);
const issues = [];
for (const wet of [false, true]) {
  let walkers = 0,
    stops = 0,
    seen = 0,
    passed = 0,
    checks = 0;
  const watch = diegoPoint(0, -18);
  for (let seed = 0; seed < seeds; seed++) {
    const t = new Traffic(net, (seed % 3) + 1, seed, wet);
    const known = new Set(),
      waiting = new Set(),
      done = new Set(),
      reported = new Set();
    for (let n = 0; n < 2700; n++) {
      if (n % 30 === 0) t.populate(watch);
      t.tick(1 / 30, n / 30, watch, 0);
      const nearby = t.agents.filter((a) => {
        const { u, q } = diegoFrame(a);
        return u > -50 && u < 40 && Math.abs(q) < 12.5;
      });
      const people = t.school.walkers.filter(
        (w) => Math.abs(diegoFrame(w).u) < 0.1,
      );
      for (const p of people) if (p.progress === 1) walkers++;
      const issue = (a, b, kind) => {
        const key = [a.edge, b.edge, kind].join("-");
        if (reported.has(key)) return;
        reported.add(key);
        const info = (p) => [
          p.edge,
          p.next,
          ...Object.values(diegoFrame(p)).map((x) => +x.toFixed(2)),
          p.v,
        ];
        issues.push({ wet, seed, n, kind, a: info(a), b: info(b) });
      };
      for (const [i, a] of nearby.entries()) {
        const s = cars[trafficModel(a.slot)],
          { u } = diegoFrame(a);
        if (net.way(a.edge)[0] === diegoWay) {
          known.add(a);
          if (Math.sign(a.edge) * u >= 6) done.add(a);
          if (
            t.school.requested.has(diegoNode) &&
            a.v < 0.1 &&
            Math.abs(u) < 16
          )
            waiting.add(a);
        }
        for (const b of people) {
          checks++;
          if (hullContact(a, s, b, { length: 0.54, width: 0.54 }))
            issue(a, b, "walker");
        }
        for (const b of diegoCars)
          if (Math.abs(b.z - a.z) < 7 && hullContact(a, s, b, cars[b.index]))
            issue(a, b, "parked");
        for (let k = 0; k < i; k++) {
          const b = nearby[k];
          if (hullContact(a, s, b, cars[trafficModel(b.slot)]))
            issue(a, b, "vehicle");
        }
      }
    }
    seen += known.size;
    stops += waiting.size;
    passed += done.size;
  }
  console.log({ wet, seeds, walkers, stops, seen, passed, checks });
}
console.log(issues.length, JSON.stringify(issues.slice(0, 12)));
assert.equal(issues.length, 0);
