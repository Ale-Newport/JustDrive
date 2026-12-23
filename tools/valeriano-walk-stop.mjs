// node --import tsx tools/valeriano-walk-stop.mjs [--full] [--clear] [--return]
// A real pedestrian request retains the two cars at the exit while our driver
// brakes during a lane change. The two followers see both the driver and queue.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars } from "../core/vehicle.ts";
import { hullDistance } from "../core/contact.ts";
import { applies, Traffic } from "../core/traffic.ts";
import { laneRadius, valeriano } from "../core/valeriano.ts";
import { innerLane, destinations } from "../core/valeriano-orbit.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { theta, spec, lead, follower, links } from "./valeriano-trajectory.mjs";

const full = process.argv.includes("--full");
const returningPass = process.argv.includes("--return");
const clear = returningPass || process.argv.includes("--clear");
const exits = [...links].filter(([, l]) => l.limit && !l.entry);
assert.equal(exits.length, 4);
const failures = [];
const step = 1 / 30;
const ped = { length: 0.58, width: 0.58 };
function request(node) {
  const people = new AvenueCrossings();
  let first,
    prior = false;
  for (let n = 0; n < (returningPass ? 150 : 40) * 30; n++) {
    people.tick(n * step, valeriano, [], []);
    const pending = people.requested.has(node);
    if (pending && !prior) {
      if (!returningPass) return n;
      const w = people.walkers.find((p) => p.crossingNode === node);
      assert.ok(w);
      if (first) {
        assert.ok(
          first.style === w.style && Math.cos(w.yaw - first.yaw) < -0.99,
        );
        return n;
      }
      first = w;
    }
    prior = pending;
  }
  throw Error("No se pidió el paso " + node);
}
function stopped(edge, link, s, slot) {
  const after = s - link.length;
  const next = net.choices(edge)[0];
  const t = after > 0 ? after / net.len(next) : s / link.length;
  assert.ok(t >= 0 && t <= 1);
  return {
    edge: after > 0 ? next : edge,
    t,
    ...(after > 0 ? net.point(next, t, true) : link.position(t)),
    v: 0,
    slot,
    target: 0.94,
    done: false,
    braking: true,
    next: 0,
    indicator: 0,
    wait: 0,
  };
}
function run(
  seq,
  edge,
  link,
  node,
  start,
  station,
  i,
  phase,
  film,
  at,
  r,
  dist,
  result,
) {
  const tr = new Traffic(net, 0, 538, !!film);
  const { frames, release } = seq;
  assert.ok(seq.stopped < release && release < frames.length);
  const t0 = theta(frames[0].body);
  const first = follower(t0 + dist / r, r, i % 8, film ? 4.7 : 5.5);
  const next = follower(t0 + (dist + 11) / r, r, (i + 2) % 8, film ? 4.7 : 5.5);
  for (const a of [first, next])
    if (r === laneRadius) {
      const target = destinations(net, a.edge).find(
        (dest) => dest.exit === edge,
      );
      assert.ok(target);
      Object.assign(a.orbit, target);
    }
  const one = stopped(edge, link, station - 7.9, (i + 3) % 8);
  const two = stopped(edge, link, station - 15.15, (i + 4) % 8);
  tr.agents.push(one, two, first, next);
  // Only the two followers on the outer lane have this assigned exit.
  // Wait for each rear bumper to clear the area 3 m past the node.
  const expected = r === laneRadius ? [one, two, first, next] : [one, two];
  const crossing = applies(net, edge) ? edge : net.choices(edge)[0];
  const down = net.choices(crossing)[0];
  const done = new Set(),
    stoppedOnce = new Set(),
    lateFirst = new Set(),
    rolling = new Set(),
    slow = new Set(),
    halted = new Set();
  let firstFree,
    drained,
    returning = false,
    at64 = false;
  if (clear) result.expected += expected.length;
  // Initialise paired crossings at the same clock as the live street.
  for (let n = 0; n < start; n++) tr.avenue.tick(n * step, valeriano, [], []);
  let prior = false,
    left = false,
    both = false,
    crossingFrames = 0,
    after = false,
    wait = 0,
    together = 0,
    longest = 0;
  let player = Infinity,
    traffic = Infinity,
    foot = Infinity,
    contact;
  for (const [j, f] of frames.entries()) {
    const t = (start + j) * step;
    tr.avenue.tick(t, f.player, tr.agents, []);
    const pending = tr.avenue.requested.has(node);
    if (prior && !pending) {
      left = true;
      firstFree ??= j;
    }
    if (left && pending && drained === undefined) returning = true;
    prior = pending;
    const before = tr.agents.map((a) => a.v);
    tr.tick(step, t, f.player, f.edge);
    if (!at64 && f.s >= 64) {
      at64 = true;
      if (tr.agents.some((a) => a.v <= 1)) result.slowEnd++;
    }
    // A follower on the orbit can still be braking to its *first*
    // stop when the pedestrian leaves. Require a real stop and restart
    // before counting another halt, including in the approach to the exit.
    if (clear && !left)
      for (const a of expected) if (a.v < 0.07) stoppedOnce.add(a);
    if (left && clear && drained === undefined) {
      for (const a of expected) {
        if (done.has(a)) continue;
        if (a.edge === down && a.t * net.len(down) > spec(a).length / 2 + 3) {
          done.add(a);
          continue;
        }
        if (a.v > 1 && stoppedOnce.has(a)) rolling.add(a);
        if (a.v < 0.07 && !stoppedOnce.has(a)) {
          lateFirst.add(a);
          stoppedOnce.add(a);
        }
        if (rolling.has(a) && a.v < 0.07) {
          halted.add(a);
          if (a.edge === crossing && !pending) slow.add(a);
        }
      }
      if (done.size === expected.length) drained = (j - firstFree) * step;
    }
    const queueStopped =
      j >= seq.stopped &&
      j < release &&
      pending &&
      one.v < 0.07 &&
      two.v < 0.07;
    if (queueStopped) both = true;
    if (pending && j >= release) after = true;
    if (left && two.v < 1) wait += step;
    // A follower can stop a second time at the keep-clear area behind
    // a slow leader. Check a sustained restart, not a single final frame.
    if (
      left &&
      j >= release &&
      tr.agents.length === 4 &&
      tr.agents.every((a) => a.v > 1)
    )
      together++;
    else together = 0;
    longest = Math.max(longest, together);
    for (const [k, a] of tr.agents.entries()) {
      result.peak = Math.max(result.peak, (before[k] - a.v) / step);
      const d = hullDistance(f.body, cars[i], a, spec(a));
      player = Math.min(player, d);
      if (d < 0.4) contact ??= { j, player: k, d };
      for (let m = 0; m < k; m++) {
        const b = tr.agents[m];
        const gap = hullDistance(a, spec(a), b, spec(b));
        traffic = Math.min(traffic, gap);
        if (gap < 0.4) contact ??= { j, k, m, gap };
      }
    }
    for (const w of tr.avenue.walkers) {
      if (!w.walking || w.crossingNode !== node) continue;
      if (queueStopped) crossingFrames++;
      foot = Math.min(foot, hullDistance(f.body, cars[i], w, ped));
      for (const a of tr.agents)
        foot = Math.min(foot, hullDistance(a, spec(a), w, ped));
      if (foot < 0.4) contact ??= { j, foot };
    }
    if (clear && at64 && drained !== undefined) break;
  }
  if (clear) {
    result.cleared += done.size;
    result.lateFirst += lateFirst.size;
    result.secondStop += halted.size;
    result.noRequest += slow.size;
    result.returns += Number(returning);
    result.drain = Math.max(result.drain, drained ?? 0);
  }
  const walk = crossingFrames >= 15;
  result.simultaneous = Math.min(result.simultaneous, crossingFrames * step);
  const moving = longest >= 15;
  result.together = Math.min(result.together, longest * step);
  if (
    (clear && (drained === undefined || !at64)) ||
    contact ||
    !left ||
    !both ||
    !moving ||
    !walk ||
    !Number.isFinite(foot)
  )
    failures.push({
      edge,
      i,
      phase,
      film,
      at,
      r,
      dist,
      contact,
      left,
      both,
      walk,
      after,
      moving,
      longest,
      drained,
      needed: expected.length,
      passed: done.size,
      player,
      traffic,
      foot,
      final: tr.agents.map((a) => [a.edge, +a.v.toFixed(2)]),
    });
  result.runs++;
  result.pair += Number(both);
  result.walk += Number(walk);
  result.after += Number(after);
  result.resumed += Number(moving);
  result.player = Math.min(result.player, player);
  result.traffic = Math.min(result.traffic, traffic);
  result.foot = Math.min(result.foot, foot);
  result.wait = Math.max(result.wait, wait);
}
for (const film of [0, 3]) {
  const result = {
    film,
    runs: 0,
    pair: 0,
    walk: 0,
    after: 0,
    resumed: 0,
    player: Infinity,
    traffic: Infinity,
    foot: Infinity,
    wait: 0,
    peak: 0,
    simultaneous: Infinity,
    together: Infinity,
    slowEnd: 0,
    returningPass,
    expected: 0,
    cleared: 0,
    lateFirst: 0,
    secondStop: 0,
    noRequest: 0,
    returns: 0,
    drain: 0,
  };
  for (const [edge, link] of exits) {
    const crossing = applies(net, edge) ? edge : net.choices(edge)[0];
    const station = link.length + (crossing === edge ? 0 : net.len(crossing));
    const node = applies(net, crossing)[1],
      // Offset the drive from the start of this particular pedestrian phase.
      // Late wet stops must still overlap with the actual crossing.
      start = request(node) + 64;
    const merge = theta(link.position(0)) + 17 / laneRadius;
    for (const i of full ? cars.keys() : [0, 10])
      for (const phase of ["in", "out"])
        for (const at of [9, 15, 22]) {
          // Follow the tail of the queue for another 10 m beyond the
          // ordinary two-follower scenario, including at the short exit.
          const seq = lead(i, merge, phase, film, at, clear ? 144 : 64);
          for (const r of [innerLane, laneRadius])
            for (const dist of [9, 16])
              run(
                seq,
                edge,
                link,
                node,
                start,
                station,
                i,
                phase,
                film,
                at,
                r,
                dist,
                result,
              );
        }
  }
  console.log(JSON.stringify(result));
  if (clear) {
    assert.equal(result.expected, 3 * result.runs);
    assert.equal(result.noRequest, 0);
    assert.equal(result.secondStop, 0);
    assert.equal(
      result.cleared,
      result.expected,
      JSON.stringify(failures.slice(0, 2)),
    );
  }
  assert.ok(result.peak < 5.001);
  assert.equal(
    result.runs,
    (full ? cars.length : 2) * exits.length * 2 * 3 * 2 * 2,
  );
  assert.ok(result.after > 0 && result.after < result.runs);
}
console.log(failures.length, JSON.stringify(failures.slice(0, 5)));
assert.equal(failures.length, 0);
