// Traffic on both short upstream links before, during and after a request.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import { pilarPoint, pilarLocal, pilarCars } from "../core/pilar.ts";
import { westNode, westWalk } from "../core/pilar-west.ts";
const watch = { ...pilarPoint(-83, 12), index: 10, v: 0 };
const person = { length: 0.58, width: 0.58 };
function agent(dir, slot, d, v) {
  const last = dir === 1 ? 224661 : -224662;
  const edge = d <= net.len(last) ? last : last - 1;
  const t = 1 - (d - (edge === last ? 0 : net.len(last))) / net.len(edge);
  assert.ok(t >= 0 && t <= 1);
  return {
    ...net.point(edge, t, true),
    edge,
    t,
    slot,
    next: edge + 1,
    v,
    indicator: 0,
    target: 0.89,
    done: false,
    braking: false,
    wait: 0,
  };
}
const model = (a) => cars[trafficModel(a.slot)];
for (const wet of [false, true]) {
  let runs = 0,
    stopped = 0,
    depart = 0,
    foot = Infinity,
    bodies = Infinity,
    parked = Infinity,
    peak = 0,
    pass = 0;
  const failures = [];
  for (let i = 0; i < 8; i++)
    for (const start of [-3, -1, 0])
      for (const speed of [5.5, 8, 10.5])
        for (const gap of [16, 26, 38]) {
          const tr = new Traffic(net, 0, 527, wet);
          tr.school.tick(start, watch, [], []);
          const a = agent(1, i, gap, speed),
            b = agent(-1, (i + 2) % 8, gap, speed);
          tr.agents.push(a, b);
          let wait = false,
            freed = false,
            walk = false,
            complete = false,
            min = Infinity,
            near = Infinity,
            veh = Infinity;
          let finish;
          for (let n = 0; n < 27 * 30; n++) {
            const t = n / 30;
            tr.school.tick(t, watch, tr.agents, []);
            const w = tr.school.walkers.find(
              (p) => p.crossingNode === westNode,
            );
            if (w?.walking) {
              if (!walk) depart = Math.max(depart, t - start - 3);
              walk = true;
            } else if (walk) freed = true;
            const speeds = [a.v, b.v];
            tr.tick(1 / 30, t, watch, 0);
            if (w?.walking && a.v < 0.07 && b.v < 0.07) wait = true;
            veh = Math.min(veh, hullDistance(a, model(a), b, model(b)));
            for (const [k, c] of [a, b].entries()) {
              peak = Math.max(peak, (speeds[k] - c.v) * 30);
              if (w?.walking)
                min = Math.min(min, hullDistance(c, model(c), w, person));
              for (const p of pilarCars)
                if (Math.abs(p.x - c.x) < 9)
                  near = Math.min(
                    near,
                    hullDistance(c, model(c), p, cars[p.index]),
                  );
            }
            if (
              freed &&
              pilarLocal(a)[0] > westWalk.u + 7 &&
              pilarLocal(b)[0] < westWalk.u - 7
            ) {
              complete = true;
              finish = t;
              break;
            }
          }
          runs++;
          foot = Math.min(foot, min);
          bodies = Math.min(bodies, veh);
          parked = Math.min(parked, near);
          if (wait) stopped++;
          if (complete) pass = Math.max(pass, finish);
          if (!(min > 0.5 && near > 0.25 && veh > 0.4 && complete))
            failures.push({
              i,
              start,
              speed,
              gap,
              min,
              near,
              veh,
              complete,
              wait,
            });
        }
  console.log(
    JSON.stringify({
      wet,
      runs,
      stopped,
      depart,
      foot,
      bodies,
      parked,
      peak,
      pass,
      failures: failures.length,
      examples: failures.slice(0, 3),
    }),
  );
  assert.equal(failures.length, 0);
}
