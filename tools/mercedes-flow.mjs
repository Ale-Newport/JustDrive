// node --import tsx tools/mercedes-flow.mjs [--full] [--walk]
// Prescribe the two destinations, leaving both agents in the normal
// queue, priority and braking solvers until they have cleared the junction.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { estateTurns } from "../core/mercedes-lanes.ts";
import { mercedesWalks } from "../core/mercedes.ts";

const full = process.argv.includes("--full"),
  walk = process.argv.includes("--walk");
const observer = { x: 46058.48, z: 10323.6, yaw: 0, v: 0, index: 0 };
const foot = { length: 0.58, width: 0.58 };
const size = (a) => cars[trafficModel(a.slot)];
function car(edge, slot, v, next = 0) {
  // Edge 25533 also starts on a zebra. Enter upstream of its bar.
  const t = edge === 25532 ? 1 - 17 / net.len(edge) : 0.005;
  return {
    ...net.point(edge, t, true),
    edge,
    slot,
    v,
    t,
    next,
    indicator: 0,
    braking: false,
    target: 0.93,
    wait: 0,
    done: false,
  };
}
function encounter(k, way, delay, wet, flip, v) {
  const [edge, next, after] = estateTurns[k];
  const tr = new Traffic(net, 0, 85, wet);
  // −25535 starts on the preceding zebra. Approach it via −25536
  // so a late arrival has to brake for the walker already crossing.
  const a = car(
    k === 0 ? edge : k === 1 ? -25536 : k < 4 ? -224676 : 188756,
    5,
    3.8,
    k === 0 ? next : 0,
  );
  const b = car(
    k < 4 ? (way > 0 ? 25534 : -25536) : way > 0 ? 25532 : -25534,
    6,
    v,
  );
  const exit = k < 4 ? (way > 0 ? 25536 : -25533) : way > 0 ? 25535 : -25532;
  let min = Infinity,
    pedestrian = Infinity,
    arrived = false,
    through = false,
    stopped = false,
    crossed = false;
  const index = Number(k >= 4);
  if (walk) tr.school.tick(-4 - 4 * index, observer, [], []);
  let n = 0;
  for (; n < 45 * 30; n++) {
    if (n === Math.max(0, -delay * 30)) tr.agents.push(a);
    if (n === Math.max(0, delay * 30)) tr.agents.push(b);
    if (tr.agents.length === 2 && tr.agents[0] !== (flip ? a : b))
      tr.agents.reverse();
    if (!a.lane && a.edge === edge) a.next = next;
    if (!b.lane) {
      if (b.edge === 25534) b.next = 25535;
      if (b.edge === -25535) b.next = -25534;
    }
    if (a.done && (a.edge === -224676 || a.edge === 188757) && a.v < 0.07)
      stopped = true;
    if (walk) tr.school.tick(n / 30, observer, tr.agents, []);
    tr.tick(1 / 30, n / 30, observer);
    if (tr.agents.length === 2)
      min = Math.min(min, hullDistance(a, size(a), b, size(b)));
    if (walk)
      for (const p of tr.school.walkers) {
        if (!p.walking && !p.progress) continue;
        if (p.crossingNode === mercedesWalks[index].node && p.progress === 1)
          crossed = true;
        for (const actor of tr.agents)
          pedestrian = Math.min(
            pedestrian,
            hullDistance(actor, size(actor), p, foot),
          );
      }
    if (a.edge === after) arrived = true;
    if (b.edge === exit) through = true;
    if (through && arrived && (!walk || crossed)) break;
  }
  return {
    min,
    pedestrian,
    arrived,
    through,
    stopped,
    crossed,
    seconds: n / 30,
    delay,
    wet,
    flip,
    v,
    a: a.edge,
    b: b.edge,
  };
}
let failures = 0;
for (const k of estateTurns.keys())
  for (const way of k === 0 ? [-1] : k === 1 ? [1] : [-1, 1]) {
    const results = [];
    for (const wet of [false, true])
      for (const flip of [false, true])
        for (const v of full ? [3, 6, 9] : [6])
          for (const delay of full
            ? Array.from({ length: 22 }, (_, j) => j * 0.5 - 4)
            : [-2, 1, 3, 5])
            results.push(encounter(k, way, delay, wet, flip, v));
    const errors = results.filter(
      (r) =>
        !r.arrived ||
        !r.through ||
        !Number.isFinite(r.min) ||
        r.min < 0.25 ||
        (k >= 2 && !r.stopped) ||
        (walk && (!r.crossed || r.pedestrian < 0.48)),
    );
    failures += errors.length;
    console.log(
      JSON.stringify({
        k,
        way,
        cases: results.length,
        min: Math.min(...results.map((r) => r.min)),
        seconds: Math.max(...results.map((r) => r.seconds)),
        foot: Math.min(...results.map((r) => r.pedestrian)),
        failures: errors.length,
        example: errors[0],
      }),
    );
  }
assert.equal(failures, 0);
