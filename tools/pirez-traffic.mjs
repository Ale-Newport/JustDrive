import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { albahaca } from "../core/saramago.ts";
import { pirezLane } from "../core/pirez-lanes.ts";
import { pirez, pirezRow } from "../core/pirez.ts";
import { at, frame } from "../core/light-frame.ts";
import { trafficModel, hullContact } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";

const observer = at(173, 21, albahaca);
const sides = [30836, -30837, -56654];
const variants = sides.map((edge) =>
  net.choices(edge).map((next) => ({
    edge,
    next,
    turn: pirezLane(net, edge, next).pirezTurn,
  })),
);
const queue = process.argv.includes("--queue");
const wet = process.argv.includes("--rain");
const issues = [],
  times = [];
let walked = 0;
for (const south of variants[0])
  for (const north of variants[1])
    for (const east of variants[2])
      for (let index = 0; index < 8; index++) {
        const routes = [south, north, east];
        // Repeat each triple with a following driver on every approach.
        if (queue)
          routes.push(
            ...routes.map(({ edge }, i) =>
              variants[i].find((r) => r.next !== routes[i].next),
            ),
          );
        const movement = routes.map((a) => a.turn).join("/");
        const traffic = new Traffic(net, 1, 123, wet);
        traffic.agents = routes.map(({ edge, next }, i) => {
          const slot = (i + index) % 8;
          const t = queue
            ? i < 3
              ? [0.41, 0.335, 0.37][i]
              : 0
            : i === 1
              ? (index % 4) * 0.068
              : 0;
          return {
            ...net.point(edge, t, true),
            edge,
            next,
            slot,
            t,
            v: queue && i >= 3 ? 2.45 : [3.1, 4.35, 5.5][(i + index) % 3],
            target: 0.87,
            indicator: 0,
            braking: false,
            wait: 0,
            done: false,
          };
        });
        const carsHere = traffic.agents.slice();
        if (index % 2) traffic.agents.reverse();
        const body = (c) => cars[trafficModel(c.slot)];
        const pos = (c) => {
          const { u, q } = frame(c, albahaca);
          return [c.edge, +u.toFixed(2), +q.toFixed(2), +c.v?.toFixed(2)];
        };
        let hit = false;
        for (let n = 0; n < 30 * (queue ? 90 : 58); n++) {
          traffic.tick(1 / 30, n / 30, observer);
          for (const person of traffic.school.walkers)
            if (
              person.progress === 1 &&
              Math.abs(frame(person, pirez).u - pirezRow.u) < 0.001
            )
              walked++;
          const fail = (a, b) => {
            if (!hit) issues.push([movement, index, n, pos(a), pos(b)]);
            hit = true;
          };
          for (const [j, a] of traffic.agents.entries()) {
            for (const b of traffic.agents.slice(j + 1)) {
              if (hullContact(a, body(a), b, body(b))) fail(a, b);
            }
            for (const person of traffic.school.walkers) {
              if (hullContact(a, body(a), person, { length: 0.6, width: 0.65 }))
                fail(a, person);
            }
          }
          traffic.agents = traffic.agents.filter(
            (a) => a.edge !== routes[carsHere.indexOf(a)].next || a.t < 0.98,
          );
          if (!traffic.agents.length) {
            times.push(n / 30);
            break;
          }
        }
        if (traffic.agents.length)
          issues.push([movement, index, "blocked", traffic.agents.map(pos)]);
      }
console.log(
  JSON.stringify({
    wet,
    queue,
    completed: times.length,
    shortest: Math.min(...times),
    longest: Math.max(...times),
    walked,
    errors: issues.length,
    first: issues.slice(0, 6),
  }),
);
assert.equal(issues.length, 0);
assert.equal(times.length, 64);
