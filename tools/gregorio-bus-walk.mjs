// node --import tsx tools/gregorio-bus-walk.mjs [--full]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Bus, busBody, busPaths } from "../core/transit.ts";
import { at, frame } from "../core/light-frame.ts";
import { archWalk } from "../core/archivero.ts";
import { gregorioWalk } from "../core/gregorio.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { hullDistance } from "../core/contact.ts";

const full = process.argv.includes("--full");
let runs = 0,
  stops = 0,
  clear = Infinity,
  margin = Infinity,
  brake = 0;
for (const path of busPaths(net))
  for (const edge of [path.gregorio.inlet, path.direction ? 20882 : 100011]) {
    const s = path.crossings.find((c) => c.edge === edge).station;
    const node = net.controls.get(net.to(edge))[1];
    const road = archWalk(node) ?? gregorioWalk(node);
    const observer = { ...at(-24, 10, road.axis), index: 0, v: 0 };
    for (const hz of full ? [30, 60] : [30])
      for (const wet of [false, true])
        for (const speed of full ? [3.5, 5, 6.5] : [5])
          for (const delay of full ? [0, 1.5, 2.5, 3.5, 4.5, 6, 9] : [0, 4])
            for (const block of [0, 11]) {
              const school = new SchoolCrossings(),
                run = new Bus(path, s - 32, speed);
              const a = run.actor,
                queue = { ...path.at(s + block), index: 3, v: 0 };
              school.tick(
                delay - (archWalk(node) ? 3.4 : edge === 19390 ? 3 : 10),
                observer,
                [],
                [],
              );
              let held = 0,
                passed = false,
                finished = false;
              for (let n = 0; n < hz * 55; n++) {
                const now = n / hz,
                  player = block && now < 17 ? queue : observer;
                school.tick(now, observer, [], [a]);
                const person = school.walkers.find(
                  (p) => p.crossingNode === node,
                );
                if (person) {
                  clear = Math.min(
                    clear,
                    hullDistance(a, busBody, person, {
                      length: 0.58,
                      width: 0.58,
                    }),
                  );
                  if (person.progress === 1) finished = true;
                }
                const v = a.v;
                run.tick(
                  1 / hz,
                  net,
                  player,
                  player.edge ?? 0,
                  [],
                  [],
                  (e) => e === edge && school.requested.has(node),
                  wet,
                );
                brake = Math.max(brake, (v - a.v) * hz);
                if (a.travel < s && a.braking && a.v < 0.05) {
                  held++;
                  for (const side of [-1, 1]) {
                    const corner = at(
                      busBody.length / 2,
                      (side * busBody.width) / 2,
                      a,
                    );
                    margin = Math.min(
                      margin,
                      -(road.direction ?? 1) * frame(corner, road.axis).u -
                        road.setback,
                    );
                  }
                }
                if (a.travel > s + 13) passed = true;
                if (passed && finished) break;
              }
              assert.ok(
                passed &&
                  finished &&
                  (!block || held > 2 * hz) &&
                  clear > 0.5 &&
                  margin > 0.05 &&
                  brake < 4.8,
                JSON.stringify({
                  edge,
                  hz,
                  wet,
                  speed,
                  delay,
                  block,
                  held,
                  passed,
                  finished,
                  clear,
                  margin,
                  brake,
                }),
              );
              runs++;
              if (held) stops++;
            }
    console.log({ edge, runs, stops, clear, margin, brake });
  }
