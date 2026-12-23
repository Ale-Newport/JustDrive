// node --import tsx tools/rada-flow.mjs [--full]
// Three drivers approach from the north, west and east. Fix only their
// destination choices. The east car starts behind the pedestrian crossing.
import assert from "node:assert/strict";
import { radaBar, radaCars } from "../core/pablo-rada.ts";
import { pilarCars } from "../core/pilar.ts";
import { westNode } from "../core/pilar-west.ts";
import { net } from "./load-network.mjs";
import { pilarLocal, pilarPoint } from "../core/pilar.ts";
import { radaRoute } from "../core/rada-lanes.ts";
import { Traffic } from "../core/traffic.ts";
import { bodyCenter, trafficModel, hullDistance } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
const watch = { ...pilarPoint(-83, 12), index: 10, v: 0 };
function car(key, slot, d = 25, v = 4) {
  const l = radaRoute(net, key),
    first = l.edges[0],
    t = Math.max(0, 1 - d / first.length);
  return {
    ...first.position(t),
    edge: first.edge,
    t,
    lane: l,
    next: l.edges[1].edge,
    v,
    slot,
    target: 0.89,
    done: false,
    braking: false,
    indicator: 0,
    wait: 0,
  };
}
const model = (a) => cars[trafficModel(a.slot)],
  person = { length: 0.58, width: 0.58 },
  parked = [...pilarCars, ...radaCars];
const full = process.argv.includes("--full");
function through(edge, slot, d, v) {
  const t = 1 - d / net.len(edge);
  assert.ok(t >= 0 && t < 1);
  return {
    ...net.point(edge, t, true),
    edge,
    t,
    next: edge + 1,
    v,
    slot,
    target: 0.89,
    done: false,
    braking: false,
    indicator: 0,
    wait: 0,
  };
}
for (const wet of [false, true]) {
  const failures = [],
    result = {
      wet,
      runs: 0,
      depart: 0,
      walk: 0,
      stop: 0,
      dwell: Infinity,
      margin: Infinity,
      traffic: Infinity,
      foot: Infinity,
      parked: Infinity,
      peak: 0,
      time: 0,
    };
  function run(key, wn, en, walk, i, d) {
    const tr = new Traffic(net, 0, 527, wet);
    const a = car(key, i, d, 5),
      b = wn ? car("WN", i + 1, 36, 6) : through(224660, i + 1, 36, 6),
      c = through(-224663, i + 2, 18, 6);
    const drivers = [a, b, c];
    result.runs++;
    tr.agents.push(...drivers);
    if (walk) tr.school.tick(-3, watch, [], []);
    let stopped = 0,
      passed = false,
      ped = false;
    const clear = new Set();
    const fail = (n, why) =>
      failures.push({
        key,
        wn,
        en,
        walk,
        i,
        d,
        n,
        why,
        pose: drivers.map((a) => [
          a.edge,
          ...pilarLocal(a).map((v) => +v.toFixed(2)),
          +a.v.toFixed(2),
        ]),
      });
    for (let n = 0; n < 40 * 30; n++) {
      if (c.edge === -224661 && !c.next) c.next = en ? -160791 : -224660;
      if (walk) tr.school.tick(n / 30, watch, tr.agents, []);
      const vs = drivers.map((a) => a.v);
      tr.tick(1 / 30, n / 30, watch, 0);
      const w = tr.school.walkers.find(
        (p) => p.crossingNode === westNode && p.walking,
      );
      ped ||= !!w;
      if (!passed) {
        const margin = radaBar - pilarLocal(a)[1] - model(a).length / 2;
        if (margin < 1.6 && a.v < 0.07) {
          stopped++;
          result.margin = Math.min(result.margin, margin);
        }
        if (margin < 0.25) {
          if (stopped < 45) return fail(n, "STOP");
          passed = true;
          result.stop++;
          result.dwell = Math.min(result.dwell, stopped / 30);
        }
      }
      for (const [j, l] of drivers.entries()) {
        result.peak = Math.max(result.peak, (vs[j] - l.v) * 30);
        const [x, z] = pilarLocal(l);
        if (
          (z < -31 && l.edge === -160790) ||
          (x < -134 && l.edge === -224660) ||
          (x > -83 && l.edge === 224663)
        )
          clear.add(l);
        if (clear.has(l)) continue;
        for (const q of drivers.slice(0, j)) {
          const gap = hullDistance(l, model(l), q, model(q));
          result.traffic = Math.min(result.traffic, gap);
          if (gap < 0.65) return fail(n, ["traffic", j, gap]);
        }
        for (const q of parked) {
          if (Math.abs(q.x - l.x) > 8 || Math.abs(q.z - l.z) > 8) continue;
          const gap = hullDistance(l, model(l), q, cars[q.index]);
          result.parked = Math.min(result.parked, gap);
          if (gap < 0.65) return fail(n, ["parked", j, gap]);
        }
        if (w) {
          const gap = hullDistance(l, model(l), w, person);
          result.foot = Math.min(result.foot, gap);
          if (gap < 0.45) return fail(n, ["foot", j, gap]);
        }
      }
      if (clear.size === 3) {
        result.depart += 3;
        result.time = Math.max(result.time, n / 30);
        if (ped) result.walk++;
        return;
      }
    }
    fail(1200, "timeout");
  }
  for (const i of full ? [0, 1, 2, 3, 4, 5, 6, 7] : [1])
    for (const key of ["NW", "NE"])
      for (const wn of [false, true])
        for (const en of [false, true])
          for (const walk of [false, true])
            for (const d of [14, 25, 36]) run(key, wn, en, walk, i, d);
  console.log(
    JSON.stringify(result),
    failures.length,
    JSON.stringify(failures.slice(0, 4)),
  );
  assert.equal(failures.length, 0);
  assert.equal(result.stop, result.runs);
  assert.equal(result.walk, result.runs / 2);
  assert.equal(result.depart, result.runs * 3);
}

// Wait behind the measured STOP in all twelve player cars, while traffic
// turns in from the two main-road approaches.
if (full) {
  let clearance = Infinity,
    cases = 0;
  for (const wet of [false, true])
    for (const key of ["EN", "WN"])
      for (let i = 0; i < 8; i++)
        for (const index of cars.keys()) {
          const tr = new Traffic(net, 0, 527, wet),
            a = car(key, i),
            driver = {
              ...pilarPoint(-114.4, radaBar - 0.85 - cars[index].length * 0.5),
              yaw: 1.5242,
              index,
              v: 0,
            };
          tr.agents.push(a);
          cases++;
          for (let n = 0; n < 420; n++) {
            tr.tick(1 / 30, n / 30, driver, 160790);
            clearance = Math.min(
              clearance,
              hullDistance(
                a,
                model(a),
                bodyCenter(driver, cars[index]),
                cars[index],
              ),
            );
          }
          assert.ok(pilarLocal(a)[1] < -30);
        }
  console.log({ cases, clearance });
  assert.equal(cases, 384);
  assert.ok(clearance > 0.85);
}
