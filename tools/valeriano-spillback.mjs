// node --import tsx tools/valeriano-spillback.mjs [--rain] [--full]
// A stationary driver blocks one outbound branch while all four arms feed
// it. Release along the same curve and check that all followers restart.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel, hullDistance, bodyCenter } from "../core/contact.ts";
import { ringWays } from "../core/valeriano.ts";
import { valerianoLinks } from "../core/valeriano-lanes.ts";
import { planOrbit, destinations } from "../core/valeriano-orbit.ts";

const links = valerianoLinks(net);
const arms = Array.from(links).filter(([, l]) => l.entry);
const exits = Array.from(links).filter(([, l]) => l.limit && !l.entry);
const spec = (a) => cars[trafficModel(a.slot)];
const wet = process.argv.includes("--rain"),
  full = process.argv.includes("--full");
const choices = [0.125, 0.5, 0.75, 0.9375];
const result = {
  wet,
  runs: 0,
  arrivals: 0,
  stopped: 0,
  finished: 0,
  wait: 0,
  player: Infinity,
  traffic: Infinity,
  peakBrake: 0,
};
const problems = [];
const describe = (a) => [
  a.edge,
  +a.t.toFixed(3),
  +a.v.toFixed(2),
  a.orbit?.phase,
];
function run(exit, link, s0, index, hz, through) {
  const seed = index + exit;
  const tr = new Traffic(net, 0, seed, wet);
  const plans = new Map(),
    stopped = new Set(),
    pending = [];
  result.runs++;
  for (const wave of [0, 1])
    for (const [j, [edge, l]] of arms.entries()) {
      const a = {
        ...l.position(0),
        edge,
        t: 0,
        v: Math.min(3, Math.sqrt(l.hold * 2)),
        slot: (j + index + wave * 4) % 8,
        target: 0.89,
        done: false,
        braking: false,
        next: 0,
        indicator: 0,
        wait: 0,
      };
      const start = net.choices(edge)[0];
      const k = destinations(net, start).findIndex((e) => e.exit === exit);
      assert.ok(k >= 0);
      plans.set(
        a,
        planOrbit(net, start, choices[through && wave ? (k + 1) % 4 : k]),
      );
      (wave ? pending : tr.agents).push(a);
      result.arrivals++;
    }
  const down = net.choices(exit)[0];
  const release = 39;
  let speed = 0,
    s = s0,
    clear = Infinity,
    margin = Infinity;
  let contact = null;
  for (
    let tick = 0;
    tick < 135 * hz && (tr.agents.length || pending.length);
    tick++
  ) {
    const t = tick / hz;
    if (t > release) {
      speed = Math.min(6, speed + 1.6 / hz);
      s += speed / hz;
    }
    let extra = s - link.length;
    let edge = extra < 0 ? exit : down;
    while (extra > net.len(edge) && extra < 38) {
      extra -= net.len(edge);
      edge = net.choices(edge)[0];
      assert.ok(edge);
    }
    const site =
      s > link.length + 37
        ? { x: 0, z: 0, yaw: 0 }
        : extra < 0
          ? link.position(s / link.length)
          : net.point(edge, extra / net.len(edge), true);
    const player = { ...site, index, v: speed };
    const centre = bodyCenter(player, cars[index]);
    if (t >= 8)
      for (const a of pending.slice()) {
        if (tr.agents.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < 9))
          continue;
        tr.agents.push(a);
        pending.splice(pending.indexOf(a), 1);
      }
    for (const a of tr.agents)
      if (ringWays.has(net.way(a.edge)[0]) && !a.orbit) a.orbit = plans.get(a);
    const prior = tr.agents.map((a) => a.v);
    tr.tick(1 / hz, t, player, edge);
    for (const [j, a] of tr.agents.entries()) {
      result.peakBrake = Math.max(result.peakBrake, (prior[j] - a.v) * hz);
      if (t < release && a.v < 0.05 && plans.get(a).exit === exit)
        stopped.add(a);
      if (Math.hypot(a.x - centre.x, a.z - centre.z) < 12) {
        clear = Math.min(clear, hullDistance(centre, cars[index], a, spec(a)));
        if (clear < 0.4 && !contact) contact = { t, a: describe(a), s, clear };
      }
      for (const b of tr.agents.slice(0, j)) {
        if (Math.hypot(a.x - b.x, a.z - b.z) > 12) continue;
        margin = Math.min(margin, hullDistance(a, spec(a), b, spec(b)));
        if (margin < 0.4 && !contact)
          contact = { t, a: describe(a), b: describe(b), margin };
      }
    }
    tr.agents = tr.agents.filter((a) => {
      const l = links.get(a.edge);
      if (l?.entry || ringWays.has(net.way(a.edge)[0])) return true;
      if (plans.get(a).exit !== exit) {
        assert.equal(a.edge, plans.get(a).exit);
        if (a.t < 0.96) return true;
      } else {
        assert.ok(a.edge === exit || a.edge === down);
        const at =
          a.edge === exit
            ? a.t * link.length
            : link.length + a.t * net.len(down);
        if (at < Math.min(s0 + 2.5, link.length + net.len(down) - 1))
          return true;
        if (t < release && !contact) contact = { t, pass: describe(a) };
      }
      result.finished++;
      result.wait = Math.max(result.wait, t - release);
      return false;
    });
  }
  result.stopped += stopped.size;
  result.player = Math.min(result.player, clear);
  result.traffic = Math.min(result.traffic, margin);
  if (contact || tr.agents.length || pending.length || !stopped.size)
    problems.push({
      exit,
      index,
      s0,
      hz,
      through,
      contact,
      clear,
      margin,
      remaining: tr.agents.map(describe),
      pending: pending.length,
      stopped: stopped.size,
    });
}
for (const [exit, link] of exits) {
  for (const index of full ? cars.map((_, j) => j) : [10])
    for (const s0 of [1, 3.8, 6, 9, 12, 16, 19]) {
      run(exit, link, s0, index, 30, false);
      if (full) run(exit, link, s0, index, 30, true);
    }
}
console.log(
  JSON.stringify(result),
  problems.length,
  JSON.stringify(problems.slice(0, 6)),
);
assert.equal(problems.length, 0);
assert.equal(result.arrivals, result.finished);
assert.ok(result.peakBrake <= 5.001);
