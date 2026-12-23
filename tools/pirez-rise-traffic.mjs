// Two approaches to the painted crossing. Use the actual pedestrian clock
// and queue solver, removing cars only once they have cleared the study area.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { schoolCurb, offset } from "../core/parking.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { trafficModel, hullDistance } from "../core/contact.ts";
import { riseAxis, riseRow, riseSetback } from "../core/pirez-rise.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  palmRow,
  palmAxis,
  palmSetback,
  palmCars,
} from "../core/palm-crossing.ts";
import { northSite, northRow, northSetback } from "../core/norte-frame.ts";
import { northCars } from "../core/alferez-norte.ts";
const north = process.argv.includes("--north");
const palms = process.argv.includes("--palms");
const axis = north ? northSite : palms ? palmAxis : riseAxis;
const watch = north
  ? at(-14, 12, axis)
  : palms
    ? at(-53, -8, axis)
    : at(-3, 19, axis);
const body = (a) => cars[trafficModel(a.slot)];
let failures = 0;
for (const wet of [false, true])
  for (const queue of [false, true]) {
    let completed = 0,
      served = 0,
      separation = 99,
      distance = 99,
      longest = 0,
      peakWait = 0,
      stops = 0,
      margin = 99;
    const issues = [];
    for (let k = 0; k < 8; k++)
      for (let j = 0; j < 4; j++)
        for (const request of [0, 1.5, 2.75, 4]) {
          const traffic = new Traffic(net, 1, 527, wet);
          traffic.school.tick(request - 4, watch, [], []);
          function add(edge, t, v) {
            traffic.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              v,
              slot: (k + traffic.agents.length) % 8,
              next: net.choices(edge)[0],
              target: 0.89,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          }
          if (north) {
            add(56414, 1 - 20 / net.len(56414), [5, 6.6, 8.3, 9.3][j]);
            add(-56415, 1 - 18 / net.len(56415), [7, 6.6, 5.5, 4][j]);
            if (queue) {
              add(56414, 1 - 10 / net.len(56414), 4);
              add(-56415, 1 - 8 / net.len(56415), 3);
            }
          } else if (palms) {
            add(56416, 1 - 26 / net.len(56416), [5, 6.6, 8.3, 9.3][j]);
            add(-56417, 1 - 18 / net.len(56417), [7, 6.6, 5.5, 4][j]);
            if (queue) {
              add(56416, 1 - 40 / net.len(56416), 5);
              add(-56417, 1 - 30 / net.len(56417), 4.2);
            }
          } else {
            add(56661, 0.646, [5, 6.6, 8.3, 9.3][j]);
            add(-56663, 0.338, [7, 6.6, 5.5, 4][j]);
            if (queue) {
              add(56661, 0.476, 5);
              add(-56663, 0.056, 4.2);
            }
          }
          const stopped = new Set();
          let walked = false,
            bad = false;
          for (let n = 0; n < 36 * 30; n++) {
            traffic.tick(1 / 30, n / 30, watch);
            const person = traffic.school.walkers.find(
              (p) =>
                Math.abs(
                  frame(p, axis).u -
                    (north ? northRow : palms ? palmRow : riseRow).u,
                ) < 0.001 &&
                Math.abs(frame(p, axis).q) < 6.01 &&
                !p.steps,
            );
            if (!walked && person?.progress === 1) {
              walked = true;
              served++;
            }
            if (person && !person.walking && !walked)
              peakWait = Math.max(peakWait, n / 30 - request);
            const pos = (a) => [
              a.edge,
              +frame(a, axis).u.toFixed(2),
              +frame(a, axis).q.toFixed(2),
              +(a.v ?? 0).toFixed(2),
            ];
            function fail(why, ...agents) {
              if (!bad)
                issues.push([why, k, j, request, n, ...agents.map(pos)]);
              bad = true;
            }
            for (const [i, a] of traffic.agents.entries()) {
              const s = body(a);
              if (
                schoolCurb(
                  vehicle(
                    trafficModel(a.slot),
                    offset(a, s.base * (s.staticFront - 0.5), 0),
                  ),
                )
              )
                fail("curb", a);
              for (const b of traffic.agents.slice(i + 1)) {
                const gap = hullDistance(a, s, b, body(b));
                separation = Math.min(gap, separation);
                if (gap <= 0) fail("contact", a, b);
              }
              if (palms || north)
                for (const b of north ? northCars : palmCars)
                  if (
                    Math.abs(b.z - a.z) < 7 &&
                    hullDistance(a, s, b, cars[b.index]) <= 0
                  )
                    fail("parked", a, b);
              if (!person) continue;
              const d = hullDistance(a, s, person, {
                length: 0.6,
                width: 0.65,
              });
              distance = Math.min(distance, d);
              if (d <= 0) fail("walker", a, person);
              const dir = Math.sign(a.edge),
                p =
                  -dir *
                  (frame(a, axis).u -
                    (north ? frame(net.point(56415, 0), axis).u : 0));
              if (p > 0 && p < 11 && a.v < 0.08) {
                const yaw = a.yaw - axis.yaw;
                const tip =
                  (s.length * Math.abs(Math.cos(yaw)) +
                    s.width * Math.abs(Math.sin(yaw))) /
                  2;
                const clearance =
                  p -
                  tip -
                  (north ? northSetback : palms ? palmSetback : riseSetback)(
                    dir,
                  );
                margin = Math.min(margin, clearance);
                if (!stopped.has(a)) {
                  stops++;
                  stopped.add(a);
                }
                if (clearance < 0) fail("line", a, person);
              }
            }
            traffic.agents = traffic.agents.filter((a) =>
              north
                ? a.edge > 0
                  ? frame(a, axis).u < -9
                  : frame(a, axis).u > -36
                : palms
                  ? a.edge > 0
                    ? a.z < 10819
                    : a.z > 10740
                  : a.edge > 0
                    ? a.z < 10819
                    : a.z > 10754,
            );
            if (!traffic.agents.length && walked) {
              completed++;
              longest = Math.max(longest, n / 30);
              break;
            }
            if (n === 1079) fail("timeout", ...traffic.agents);
          }
        }
    failures += issues.length;
    console.log(
      JSON.stringify({
        wet,
        queue,
        completed,
        served,
        separation,
        distance,
        stops,
        margin,
        longest,
        peakWait,
        errors: issues.length,
        first: issues.slice(0, 2),
      }),
    );
    assert.equal(completed, 128);
    assert.equal(served, 128);
  }
assert.equal(failures, 0);
