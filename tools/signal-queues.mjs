import { net } from "./load-network.mjs";
import { Traffic, walker } from "../core/traffic.ts";
import {
  at,
  frame,
  signalPlan,
  setback,
  barHalf,
  lightTime,
} from "../core/lights.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import assert from "node:assert/strict";
// Release a queue at each surveyed stop. Give the first car at least nine metres from the graph node.
const foot = { length: 0.6, width: 0.65 };
for (const edge of [20018, -20019, 56556, 211668, 60105, 202515, 19694]) {
  const s = signalPlan(net.controls.get(net.to(edge))[1]);
  const launch = Math.min(net.len(edge) - 1.5, 31);
  const n = Math.floor((launch - 9) / 8) + 1;
  let smallest = 1e6,
    stop = 1e6,
    collisions = 0,
    ped = 0,
    clear = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const traffic = new Traffic(net, 0, seed);
    const { green } = lightTime(s, 0);
    const p = at(-180, 0, s);
    for (let j = 0; j < n; j++) {
      const t = 1 - (launch - (n - 1 - j) * 8) / net.len(edge);
      traffic.agents.push({
        ...net.point(edge, t, true),
        edge,
        t,
        next: 0,
        v: 1.4 + seed * 0.23,
        wait: 0,
        target: 0.85,
        done: false,
        indicator: 0,
        braking: false,
      });
    }
    for (let t = 0; t < (green + 14) * 30; t++) {
      const time = t / 30;
      traffic.tick(1 / 30, time, p);
      const person = walker(
        net,
        { 56556: 211668, 60105: 202515 }[edge] ?? edge,
        time,
      );
      for (let j = 0; j < n; j++) {
        const a = traffic.agents[j],
          body = cars[trafficModel(j)];
        if (time < green)
          stop = Math.min(
            stop,
            -frame(a, s).u * Math.sign(edge) -
              body.length / 2 -
              setback(s, edge) -
              barHalf(s, edge),
          );
        if (person && hullContact(a, body, person, foot)) ped++;
        if (j && a.edge === edge) {
          const b = traffic.agents[j - 1],
            bb = cars[trafficModel(j - 1)];
          smallest = Math.min(
            smallest,
            Math.hypot(a.x - b.x, a.z - b.z) - 0.5 * (body.length + bb.length),
          );
          if (hullContact(a, body, b, bb)) collisions++;
        }
      }
    }
    if (traffic.agents.every((a) => a.edge !== edge)) clear++;
  }
  assert.ok(
    smallest > 0 && stop > 0 && collisions === 0 && ped === 0 && clear === 10,
  );
  console.log({ edge, n, smallest, stop, collisions, ped, clear });
}
