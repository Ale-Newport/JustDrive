// node --import tsx tools/valeriano-spillback.mjs [--rain] [--full] [--walk | --multi | --irregular]
// A stationary driver blocks one outbound branch while all four arms feed
// it. Release along the same curve and check that all followers restart.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic, applies } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel, hullDistance, bodyCenter } from "../core/contact.ts";
import { ringWays } from "../core/valeriano.ts";
import { valerianoLinks } from "../core/valeriano-lanes.ts";
import { planOrbit, destinations } from "../core/valeriano-orbit.ts";

const links = valerianoLinks(net);
const arms = Array.from(links).filter(([, l]) => l.entry);
const exits = Array.from(links).filter(([, l]) => l.limit && !l.entry);
const outgoing = exits.map(
  ([i]) => applies(net, i)?.[1] ?? applies(net, net.choices(i)[0])[1],
);
const spec = (a) => cars[trafficModel(a.slot)];
const wet = process.argv.includes("--rain"),
  full = process.argv.includes("--full");
// --walk keeps the driver just beyond the same zebra through two actual
// requests, including the return walk. Never reset a trip or respawn a car.
// --multi admits another four drivers after the return crossing.
const irregular = process.argv.includes("--irregular");
const multi = irregular || process.argv.includes("--multi");
const walk = multi || process.argv.includes("--walk");
const pedestrian = { length: 0.58, width: 0.58 };
const choices = [0.125, 0.5, 0.75, 0.9375];
const result = {
  wet,
  walk,
  multi,
  irregular,
  latestAdmission: 0,
  braked: 0,
  late: 0,
  concurrent: 0,
  missed: 0,
  maxMissed: 0,
  returns: 0,
  walks: 0,
  foot: Infinity,
  latest: 0,
  held: 0,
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
  for (const wave of multi ? [0, 1, 2] : [0, 1])
    for (const [j, [edge, l]] of arms.entries()) {
      const a = {
        ...l.position(0),
        edge,
        t: 0,
        v: Math.min(3, Math.sqrt(l.hold * 2)),
        wave,
        // A reproducible phase for each arm, vehicle and destination.
        lag: irregular
          ? [0.4, 1.9, 4.6, 7.25][(seed + j + Number(through) + wave) % 4]
          : 0,
        slot: ((j + index + wave * 4) % 8) + 8 * Math.floor(wave / 2),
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
  const zebra = applies(net, exit) ? exit : down,
    clearEdge = net.choices(zebra)[0],
    node = applies(net, zebra)[1];
  const station = link.length + (zebra === exit ? 0 : net.len(zebra));
  let release = walk ? Infinity : 39,
    previous = false,
    requests = 0,
    passed = 0,
    returning = false,
    braked = false,
    concurrent = false;
  const retained = new Set();
  let firstWalker;
  if (walk) s0 += station;
  let speed = 0,
    s = s0,
    clear = Infinity,
    margin = Infinity;
  let contact = null;
  for (
    let tick = 0;
    tick < (multi ? 340 : walk ? 200 : 135) * hz &&
    (tr.agents.length || pending.length);
    tick++
  ) {
    const t = tick / hz;
    if (t > release) {
      if (multi && t - release > 2.65 && t - release < 9) {
        speed = Math.max(0, speed - 3.6 / hz);
        if (!speed && !braked) {
          braked = true;
          result.braked++;
        }
      } else speed = Math.min(6, speed + 1.6 / hz);
      s += speed / hz;
    }
    let extra = s - link.length;
    let edge = extra < 0 ? exit : down;
    const reach = walk ? station + 36 : link.length + 37;
    while (extra > net.len(edge) && s <= reach) {
      extra -= net.len(edge);
      edge = net.choices(edge)[0];
      assert.ok(edge);
    }
    const site =
      s > reach
        ? { x: 0, z: 0, yaw: 0 }
        : extra < 0
          ? link.position(s / link.length)
          : net.point(edge, extra / net.len(edge), true);
    const player = { ...site, index, v: speed };
    const centre = bodyCenter(player, cars[index]);
    if (t >= 8)
      for (const a of pending.slice()) {
        if (a.wave === 2 && passed < 2) continue;
        const origin = a.wave === 2 ? release : 8;
        if (t < origin + a.lag) continue;
        // The injection station is on the crossing at the beginning
        // of the entry arm. Wait upstream until its entire zebra clears.
        if (
          multi &&
          (tr.avenue.requested.has(net.controls.get(net.from(a.edge))?.[1]) ||
            tr.avenue.walkers.some(
              (w) => w.walking && Math.hypot(w.x - a.x, w.z - a.z) < 9,
            ))
        )
          continue;
        if (tr.agents.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < 9))
          continue;
        if (a.wave === 2) result.late++;
        result.latestAdmission = Math.max(result.latestAdmission, t - origin);
        tr.agents.push(a);
        pending.splice(pending.indexOf(a), 1);
      }
    for (const a of tr.agents)
      if (ringWays.has(net.way(a.edge)[0]) && !a.orbit) a.orbit = plans.get(a);
    if (walk && passed < 2) {
      tr.avenue.tick(t, player, tr.agents, []);
      const on = tr.avenue.requested.has(node);
      if (on && !previous) requests++;
      if (!on && previous) passed++;
      previous = on;
      const w = tr.avenue.walkers.find((p) => p.crossingNode === node);
      if (w?.walking) {
        if (!firstWalker) firstWalker = w;
        if (requests === 2 && !returning) {
          assert.ok(
            firstWalker.style === w.style &&
              Math.cos(w.yaw - firstWalker.yaw) < -0.99,
          );
          result.returns++;
          result.latest = Math.max(result.latest, t);
          release = t + 1.5;
          returning = true;
        }
        let foot = hullDistance(centre, cars[index], w, pedestrian);
        for (const a of tr.agents)
          foot = Math.min(foot, hullDistance(a, spec(a), w, pedestrian));
        result.foot = Math.min(result.foot, foot);
        if (foot < 0.4 && !contact) contact = { t, foot };
      }
      if (passed === 1 && !on)
        for (const a of tr.agents)
          if (a.v < 0.07 && plans.get(a).exit === exit) retained.add(a);
    } else if (walk) tr.avenue.tick(t, player, tr.agents, []);
    if (multi) {
      if (
        tr.avenue.requested.has(node) &&
        outgoing.some((id) => id !== node && tr.avenue.requested.has(id)) &&
        !concurrent
      ) {
        concurrent = true;
        result.concurrent++;
      }
      for (const w of tr.avenue.walkers) {
        if (!w.walking) continue;
        let foot = hullDistance(centre, cars[index], w, pedestrian);
        for (const a of tr.agents)
          foot = Math.min(foot, hullDistance(a, spec(a), w, pedestrian));
        result.foot = Math.min(result.foot, foot);
        if (foot < 0.4 && !contact) contact = { t, node: w.crossingNode, foot };
      }
    }
    const prior = tr.agents.map((a) => a.v);
    tr.tick(1 / hz, t, player, edge);
    for (const [j, a] of tr.agents.entries()) {
      result.peakBrake = Math.max(result.peakBrake, (prior[j] - a.v) * hz);
      if (t < release && a.v < 0.05 && plans.get(a).exit === exit)
        stopped.add(a);
      if (Math.hypot(a.x - centre.x, a.z - centre.z) < (walk ? 60 : 12)) {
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
        assert.ok(
          a.edge === exit || a.edge === down || (walk && a.edge === clearEdge),
        );
        if (walk) {
          if (
            a.edge !== clearEdge ||
            a.t * net.len(clearEdge) <
              (multi ? 28 : s0 - station + spec(a).length / 2 + 3)
          )
            return true;
          if (passed < 2 && !contact) contact = { t, early: describe(a) };
        } else {
          const at =
            a.edge === exit
              ? a.t * link.length
              : link.length + a.t * net.len(down);
          if (at < Math.min(s0 + 2.5, link.length + net.len(down) - 1))
            return true;
        }
        if (t < release && !contact) contact = { t, pass: describe(a) };
      }
      result.missed += plans.get(a).missed;
      result.maxMissed = Math.max(result.maxMissed, plans.get(a).missed);
      result.finished++;
      result.wait = Math.max(result.wait, t - release);
      return false;
    });
  }
  if (walk) {
    result.held += retained.size;
    result.walks += passed;
    if ((!returning || !retained.size || passed !== 2) && !contact)
      contact = { requests, passed, held: retained.size, returning };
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
    for (const s0 of walk ? [6.25, 8, 10] : [1, 3.8, 6, 9, 12, 16, 19]) {
      run(exit, link, s0, index, 30, false);
      if (full || walk) run(exit, link, s0, index, 30, true);
    }
}
console.log(
  JSON.stringify(result),
  problems.length,
  JSON.stringify(problems.slice(0, 6)),
);
assert.equal(problems.length, 0);
if (walk) {
  assert.ok(result.foot > 0.4 && Number.isFinite(result.foot));
  assert.ok(result.player > 0.4 && Number.isFinite(result.player));
  assert.equal(result.returns, result.runs);
  assert.equal(result.walks, result.runs * 2);
}
if (irregular) assert.ok(result.latestAdmission >= 7.25);
if (multi) {
  assert.equal(result.concurrent, result.runs);
  assert.equal(result.braked, result.runs);
  assert.equal(result.late, result.runs * 4);
  // A queue used to force up to eight extra laps in this scenario.
  assert.ok(result.maxMissed <= (irregular ? 3 : 2) && result.wait < 90);
}
assert.equal(result.arrivals, result.finished);
assert.ok(result.peakBrake <= 5.001);
