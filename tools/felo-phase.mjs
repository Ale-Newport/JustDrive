// node --import tsx tools/felo-phase.mjs
// One bus is held downstream while another waits before the signal.
// Prescribed test guides only. The walkers, signal controller and bus
// following the stop bar all use their normal traffic ticks.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { boulevards } from "../core/mall.ts";
import { Traffic, pedestrianPhase, signalPhase } from "../core/traffic.ts";
import { Bus, busBody } from "../core/transit.ts";
import { at } from "../core/light-frame.ts";
import { hullDistance } from "../core/contact.ts";
const row = boulevards[2].crossings[0],
  edge = 230984;
const origin = { ...row, yaw: row.yaw + Math.PI };
const watch = at(24, 0, row),
  foot = { length: 0.58, width: 0.58 };
assert.equal(net.controls.get(net.to(edge))[1], row.node);
const trace = process.argv.includes("--trace");
function test(hz, wet, lane, offset, flip) {
  const sim = new Traffic(net, 3, 571, wet);
  const road = (q, id) => ({
    direction: id,
    terminus: 46,
    junctions: new Map(),
    entries: [],
    stops: [],
    curves: [],
    crossings: [{ station: 20, edge }],
    at(s) {
      return { ...at(s - 20, q, origin), edge: s < 20 ? edge : edge + 1 };
    },
  });
  const lead = new Bus(road(lane * 1.72, -1), 20 + offset),
    following = new Bus(road(-lane * 1.72, -2), 20 - 9.05);
  // Park the first coach beyond the crossing until the pedestrian
  // admission interval has elapsed. Resume with its complete Bus state.
  const parked = { actor: lead.actor, path: lead.path, tick() {} };
  const pair = [lead, following];
  const legs = [0, 0],
    depart = [0, 0],
    finish = [0, 0];
  let gap = Infinity,
    split = 0,
    held = 0,
    run = 0,
    between = Infinity,
    started = 0,
    cleared = 0,
    stopped = 0,
    loss = 0;
  for (let j = 0; j < hz * 135; j++) {
    const t = j / hz;
    if (j === 57 * hz) {
      sim.service.runs = flip ? [following, parked] : [parked, following];
    }
    if (j === 72 * hz) sim.service.runs[flip ? 1 : 0] = lead;
    sim.tick(1 / hz, t, watch);
    const group = sim.commercial,
      ph = pedestrianPhase(net, edge, t),
      signal = signalPhase(net, edge, t);
    const people = [4, 8].map((style) =>
      group.walkers.find((p) => p.style === style),
    );
    if (j >= 57 * hz) {
      if (people.every(Boolean))
        between = Math.min(
          between,
          hullDistance(people[0], foot, people[1], foot),
        );
      const a = following.actor;
      if (t < 87) {
        assert.equal(signal, "red");
        held = Math.max(held, a.travel - (20 - 9.05));
        if (a.v < 0.01) stopped++;
      }
      if (a.v > 0.04 && !started) {
        started = t;
        assert.equal(signal, "green");
      }
      if (a.travel > 27.4 && !cleared) cleared = t;
      if (legs[0] === 3 && legs[1] === 2 && people[1]?.progress === 0) {
        if (a.v > 0.25) run++;
        split++;
        if (signal === "green" && group.requested.has(row.node)) loss++;
      }
    }
    for (const [k, p] of people.entries()) {
      if (!p) continue;
      if (legs[k] === 2) {
        for (const bus of sim.service.actors)
          gap = Math.min(gap, hullDistance(bus, busBody, p, foot));
        if (p.walking && !depart[k]) {
          depart[k] = t;
          assert.equal(ph, "green");
        }
        if (k === 1 && t >= 71 && t < 116) assert.equal(p.progress, 0);
        if (depart[k]) assert.ok(group.requested.has(row.node));
      }
      if (p.progress === 1 && ++legs[k] === 3) finish[k] = t;
    }
    if (trace && !(j % hz) && t >= 56)
      console.log(
        t,
        ph,
        signal,
        people.map((p) => p && [p.walking, p.progress.toFixed(2)]),
        pair.map((b) => b.actor.travel.toFixed(2)),
        group.requested.has(row.node),
      );
    if (finish.every(Boolean)) break;
  }
  return {
    hz,
    wet,
    lane,
    offset,
    flip,
    depart,
    finish,
    started,
    cleared,
    held,
    stopped: stopped / hz,
    gap,
    between,
    split: split / hz,
    run: run / hz,
    loss,
  };
}
const rows = [];
for (const hz of [30, 60])
  for (const wet of [false, true])
    for (const lane of [-1, 1])
      for (const offset of [7.03, 7.63])
        for (const flip of [false, true]) {
          const r = test(hz, wet, lane, offset, flip);
          if (trace) {
            console.log(r);
            process.exit(0);
          }
          rows.push(r);
        }
const bad = rows.filter(
  (r) =>
    r.depart[0] !== 58 ||
    r.finish[0] < 58 ||
    r.finish[0] >= r.started ||
    r.depart[1] < 116 ||
    r.finish[1] <= r.depart[1] ||
    r.started < 87 ||
    r.cleared <= r.started ||
    r.cleared > 111 ||
    r.held > 0.001 ||
    r.stopped < 29.9 ||
    r.loss ||
    r.split < 30 ||
    r.run < 3 ||
    r.gap < 0.48 ||
    r.between < 0.3,
);
console.log(
  JSON.stringify({
    cases: rows.length,
    failures: bad.length,
    examples: bad.slice(0, 2),
    min: Object.fromEntries(
      ["gap", "between", "split", "run", "stopped", "started", "cleared"].map(
        (k) => [k, Math.min(...rows.map((r) => r[k]))],
      ),
    ),
  }),
);
assert.equal(bad.length, 0);
