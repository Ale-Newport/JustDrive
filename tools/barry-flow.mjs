// node --import tsx tools/barry-flow.mjs [--full]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { barryCars, barryGap, barryWalks } from "../core/barry.ts";
import { barryRoute } from "../core/barry-lanes.ts";
import { plazaPoint } from "../core/barranco.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel, hullDistance } from "../core/contact.ts";
const watch = { ...plazaPoint(-274, -27), index: 10, v: 0 };
const full = process.argv.includes("--full"),
  trace = process.argv.includes("--trace");
const actor = (turn, edge, d, slot) => {
  const t = 1 - d / net.len(edge);
  assert(t >= 0 && t < 1);
  return {
    ...net.point(edge, t, true),
    turn,
    edge,
    t,
    next: 0,
    v: edge === -57015 ? 6.6 : 4,
    slot,
    target: 0.91,
    done: false,
    braking: false,
    wait: 0,
    indicator: 0,
  };
};
const model = (a) => cars[trafficModel(a.slot)];
const state = (a) => [
  a.turn,
  a.edge,
  +a.t.toFixed(2),
  +a.v.toFixed(2),
  +a.wait.toFixed(2),
  a.done,
];
for (const wet of [false, true]) {
  const stats = {
    wet,
    cases: 0,
    departures: 0,
    stops: 0,
    walks: [0, 0],
    margin: 100,
    dwell: 100,
    parked: 100,
    foot: 100,
    traffic: 100,
    maxTime: 0,
  };
  const failed = [];
  function run(i, turns, offset, walk) {
    const tr = new Traffic(net, 0, 527, wet);
    const a = actor(turns[0], -57015, offset, i);
    const b = actor(turns[1], 89703, 18, i + 1);
    const c = actor(turns[2], -228912, 7, i + 2);
    const people = new Set();
    tr.agents.push(a, b, c);
    if (walk) tr.school.tick(-3, watch, [], []);
    stats.cases++;
    let dwell = 0,
      stopped = false;
    for (let n = 0; n < 1500; n++) {
      const time = n / 30;
      for (const agent of tr.agents) {
        const lane = barryRoute(net, agent.turn);
        if (agent.edge === lane.edges[0].edge && !agent.lane) agent.lane = lane;
      }
      if (walk) tr.school.tick(time, watch, tr.agents, []);
      tr.tick(1 / 30, time, watch, 0);
      if (trace && n % 15 === 0)
        console.log(n, tr.agents.map(state), [...tr.school.requested]);
      const fail = (why, value) => {
        failed.push({
          wet,
          i,
          turns,
          offset,
          walk,
          n,
          why,
          value,
          state: tr.agents.map(state),
        });
      };
      for (const w of tr.school.walkers)
        if (w.walking) people.add(w.crossingNode);
      for (const agent of [...tr.agents]) {
        const spec = model(agent);
        if (agent === a && a.edge === -57013 && !stopped) {
          const gap = barryGap(a, spec.length, spec.width);
          stats.margin = Math.min(stats.margin, gap);
          if (a.v < 0.06 && gap <= 1.17) dwell++;
          if (a.done) {
            stopped = true;
            stats.stops++;
            stats.dwell = Math.min(stats.dwell, dwell / 30);
          }
        }
        for (const other of tr.agents)
          if (agent !== other) {
            const gap = hullDistance(agent, spec, other, model(other));
            stats.traffic = Math.min(stats.traffic, gap);
            if (gap < 0.15) return fail("traffic", gap);
          }
        for (const w of tr.school.walkers) {
          const gap = hullDistance(agent, spec, w, {
            length: 0.58,
            width: 0.58,
          });
          stats.foot = Math.min(stats.foot, gap);
          if (gap < 0.48) return fail("walker", gap);
        }
        for (const p of barryCars) {
          const gap = hullDistance(agent, spec, p, cars[p.index]);
          stats.parked = Math.min(stats.parked, gap);
          if (gap < 0.26) return fail("parked", gap);
        }
        // Remove after clearing the second crossing or entering the southern bend.
        if (
          (agent.edge === 57015 && agent.t * net.len(agent.edge) > 16) ||
          (agent.edge === -89703 && agent.t > 0.8) ||
          agent.edge === 228911
        ) {
          if (agent === a && !stopped) return fail("stop", dwell);
          tr.agents.splice(tr.agents.indexOf(agent), 1);
          stats.departures++;
        }
      }
      if (!tr.agents.length) {
        stats.maxTime = Math.max(stats.maxTime, time);
        for (const [j, w] of barryWalks.entries())
          if (people.has(w.node)) stats.walks[j]++;
        return;
      }
      if (n === 1499) return fail("timeout", time);
    }
  }
  for (const i of full ? [0, 1, 2, 3, 4, 5, 6, 7] : [0])
    for (const w of ["WS", "WE"])
      for (const e of ["ES", "EW"])
        for (const s of ["SW", "SE"])
          for (const d of [16, 25, 32])
            for (const walk of [false, true]) run(i, [w, e, s], d, walk);
  console.log(
    JSON.stringify({
      stats,
      failures: failed.length,
      examples: failed.slice(0, 5),
    }),
  );
  assert.equal(failed.length, 0);
  assert.equal(stats.departures, stats.cases * 3);
  assert.equal(stats.stops, stats.cases);
  assert.ok(
    stats.margin > 0.13 &&
      stats.dwell >= 1.46 &&
      stats.walks.every((n) => n > 0),
  );
}
