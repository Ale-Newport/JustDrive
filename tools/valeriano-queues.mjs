// node --import tsx tools/valeriano-queues.mjs [--rain]
// Two arrivals per arm, staggered by 8 s. Exercise all 4^4 combinations of
// destinations, including four U-turns and four cars seeking the same exit.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel, hullContact, hullDistance } from "../core/contact.ts";
import { ringWays, laneRadius, radius, valeriano } from "../core/valeriano.ts";
import { valerianoLinks } from "../core/valeriano-lanes.ts";
import { planOrbit } from "../core/valeriano-orbit.ts";

const links = valerianoLinks(net);
const arms = Array.from(links).filter(([, link]) => link.entry);
const observer = { x: valeriano.x, z: valeriano.z, yaw: 0 };
const wet = process.argv.includes("--rain");
const spec = (a) => cars[trafficModel(a.slot)];
const summary = {
  wet,
  scenarios: 0,
  drivers: 0,
  exited: 0,
  inner: 0,
  missed: 0,
  maxSeconds: 0,
  clearance: Infinity,
};
const choices = [0.125, 0.5, 0.75, 0.9375];
assert.equal(arms.length, 4);
for (let code = 0; code < 256; code++) {
  const tr = new Traffic(net, 0, code, wet);
  const plans = new Map(),
    inner = new Set();
  const describe = (a) => [
    a.slot,
    a.edge,
    a.t,
    a.v,
    a.orbit?.phase,
    a.orbit?.missed,
  ];
  const second = [];
  for (const wave of [0, 1])
    for (const [j, [edge, l]] of arms.entries()) {
      const a = {
        ...l.position(0),
        edge,
        t: 0,
        v: 2,
        slot: (j + code + wave * 4) % 12,
        target: 0.89,
        done: false,
        braking: false,
        next: 0,
        indicator: 0,
        wait: 0,
      };
      (wave ? second : tr.agents).push(a);
      plans.set(
        a,
        planOrbit(
          net,
          net.choices(edge)[0],
          choices[wave ? 1 : (code >> (2 * j)) & 3],
        ),
      );
      summary.drivers++;
    }
  summary.scenarios++;
  for (
    let tick = 0;
    tick < 120 * 30 && (tr.agents.length || second.length);
    tick++
  ) {
    if (tick >= 8 * 30) {
      for (const a of second.slice()) {
        if (tr.agents.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < 9))
          continue;
        tr.agents.push(a);
        second.splice(second.indexOf(a), 1);
      }
    }
    for (const a of tr.agents) {
      // Inject only the destination draw on the first frame after entry.
      if (ringWays.has(net.way(a.edge)[0]) && !a.orbit) a.orbit = plans.get(a);
    }
    tr.tick(1 / 30, tick / 30, observer);
    for (const [j, a] of tr.agents.entries()) {
      if (a.orbit?.phase === "inside") inner.add(a);
      for (const b of tr.agents.slice(0, j)) {
        if (Math.hypot(a.x - b.x, a.z - b.z) > 9) continue;
        if (hullContact(a, spec(a), b, spec(b)))
          throw Error(
            JSON.stringify({ code, tick, a: describe(a), b: describe(b) }),
          );
        summary.clearance = Math.min(
          summary.clearance,
          hullDistance(a, spec(a), b, spec(b)),
        );
      }
    }
    tr.agents = tr.agents.filter((a) => {
      if (links.get(a.edge)?.entry || ringWays.has(net.way(a.edge)[0]))
        return true;
      const o = plans.get(a);
      assert.equal(a.edge, o.exit);
      assert.equal(o.phase, "outside");
      if (a.t < 0.05) assert.ok(Math.abs(radius(a) - laneRadius) < 0.09);
      if (a.t < 0.96) return true;
      summary.exited++;
      summary.missed += o.missed;
      summary.maxSeconds = Math.max(summary.maxSeconds, (tick + 1) / 30);
      return false;
    });
  }
  summary.inner += inner.size;
  if (tr.agents.length)
    throw Error(JSON.stringify({ code, pending: tr.agents.map(describe) }));
}
console.log(JSON.stringify(summary));
assert.equal(summary.exited, 2048);
// A missed exit depends on relative arrival times. The blocked return
// is forced separately by the parallel-driver test for both road states.
assert.equal(summary.inner, 7 * 64);
assert.ok(summary.clearance > 0.4 && summary.maxSeconds < 120);
