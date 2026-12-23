// node --import tsx tools/plaza-flow.mjs [--full] [--queue]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { plazaRoute } from "../core/barranco-lanes.ts";
import { plazaCars, plazaWalks, plazaPoint } from "../core/barranco.ts";
import { pilarLocal } from "../core/pilar.ts";
import { reinaCars } from "../core/reina.ts";
import { cars } from "../core/vehicle.ts";
import { bodyCenter, trafficModel, hullDistance } from "../core/contact.ts";
const watch = { ...plazaPoint(-267, 15), index: 10, v: 0 };
const model = (a) => cars[trafficModel(a.slot)];
const route = plazaRoute(),
  trace = process.argv.includes("--trace"),
  full = process.argv.includes("--full");
const parked = [...plazaCars, ...reinaCars];
function driver(edge, next, slot, v, t = 0) {
  return {
    ...net.point(edge, t, true),
    edge,
    t,
    next,
    slot,
    v,
    target: 0.89,
    done: false,
    braking: false,
    indicator: 0,
    wait: 0,
  };
}
if (process.argv.includes("--queue")) {
  // Three cars leave the same aisle, with the player holding the
  // receiving lane until all three have joined the queue.
  for (const wet of [false, true]) {
    const report = {
      wet,
      runs: 0,
      traffic: 100,
      playerGap: 100,
      foot: 100,
      wait: 0,
      stops: 0,
      peak: 0,
      held: 0,
    };
    for (let i = 0; i < (full ? cars.length : 1); i++)
      for (const lag of [9, 13, 16])
        for (const offset of [2, 10, 20]) {
          const tr = new Traffic(net, 0, 527, wet);
          const player = { ...net.point(224671, 0.41, true), index: i, v: 0 };
          const start = route.exit - 19;
          const agents = Array.from({ length: 3 }, (_, j) => {
            const s = start - lag * j;
            const e = route.edges.find((q) => q.base + q.length >= s);
            return driver(e.edge, e.next, i + j, 4, (s - e.base) / e.length);
          });
          tr.agents.push(...agents);
          tr.school.tick(-18 + offset, watch, tr.agents, []);
          let progress = net.len(224671) * 0.41,
            cursor = 224671;
          const release = 30,
            stopped = new Map(),
            held = new Set();
          const state = () =>
            agents.map((q) => [
              q.edge,
              +q.t.toFixed(2),
              +q.v.toFixed(2),
              +q.wait.toFixed(2),
              q.done,
            ]);
          const fail = (why, n, d) => {
            throw Error(
              JSON.stringify({
                wet,
                i,
                lag,
                offset,
                n,
                why,
                d,
                state: state(),
              }),
            );
          };
          for (let n = 0; n < 65 * 30; n++) {
            const t = n / 30;
            // Prescribe a continuous motion through the receiving lane. Keep
            // the car beyond the crossing once it has opened a usable gap.
            if (
              t >= release &&
              !(cursor === 224673 && progress === net.len(cursor))
            ) {
              player.v = Math.min(4.5, player.v + 1.6 / 30);
              progress += player.v / 30;
              if (progress >= net.len(cursor)) {
                if (cursor === 224673) {
                  player.v = 0;
                  progress = net.len(cursor);
                } else {
                  progress -= net.len(cursor);
                  cursor++;
                }
              }
              Object.assign(
                player,
                net.point(cursor, progress / net.len(cursor), true),
              );
            }
            const observer = player;
            tr.school.tick(t, observer, tr.agents, []);
            const vs = agents.map((q) => q.v);
            tr.tick(1 / 30, t, observer, cursor);
            if (trace && n % 30 === 0) console.log(n, JSON.stringify(state()));
            for (const [j, a] of agents.entries()) {
              if (!tr.agents.includes(a)) continue;
              report.peak = Math.max(report.peak, (vs[j] - a.v) * 30);
              if (a.edge === 188738) {
                let e = route.edges.at(-1),
                  d =
                    route.exit - e.base - a.t * e.length - model(a).length / 2;
                if (a.v < 0.07 && d < 1.6)
                  stopped.set(a, 1 + (stopped.get(a) ?? 0));
                if (d < 0.25 && ((stopped.get(a) ?? 0) < 45 || t < release))
                  fail("bar", n, d);
              }
              if (t < release && a.v < 0.07) held.add(a);
              {
                const q = hullDistance(
                  a,
                  model(a),
                  bodyCenter(player, cars[player.index]),
                  cars[player.index],
                );
                report.playerGap = Math.min(report.playerGap, q);
                if (q < 0.5) fail("player", n, q);
              }
              for (const p of tr.school.walkers.filter((p) => p.walking)) {
                const foot = hullDistance(
                  bodyCenter(player, cars[player.index]),
                  cars[player.index],
                  p,
                  { length: 0.58, width: 0.58 },
                );
                if (foot < 0.5) fail("playerFoot", n, foot);
                report.foot = Math.min(report.foot, foot);
                const q = hullDistance(a, model(a), p, {
                  width: 0.58,
                  length: 0.58,
                });
                report.foot = Math.min(report.foot, q);
                if (q < 0.5) fail("foot", n, q);
              }
              for (const b of tr.agents) {
                if (a === b) continue;
                const q = hullDistance(a, model(a), b, model(b));
                report.traffic = Math.min(report.traffic, q);
                if (q < 0.5) fail("car", n, q);
              }
              if (a.edge === 224673) tr.agents.splice(tr.agents.indexOf(a), 1);
            }
            if (!tr.agents.length) {
              report.wait = Math.max(report.wait, t - release);
              break;
            }
            if (n === 65 * 30 - 1) fail("timeout", n);
          }
          report.stops += stopped.size;
          report.held += held.size;
          report.runs++;
        }
    console.log(report);
    assert.equal(report.held, 3 * report.runs);
    assert.equal(report.stops, 3 * report.runs);
    assert.ok(
      report.peak < 5.001 && report.wait <= 30 && Number.isFinite(report.foot),
    );
  }
} else
  for (const wet of [false, true]) {
    let stats = {
      wet,
      runs: 0,
      stops: 0,
      entry: 0,
      exit: 0,
      merge: 0,
      traffic: 100,
      parked: 100,
      foot: 100,
      margin: 100,
      dwell: 100,
      peak: 0,
      time: 0,
    };
    for (let i = 0; i < (full ? 8 : 1); i++)
      for (let lead of full ? [8, 12, 16, 20] : [12])
        for (let phase of full ? [0, 1, 2] : [0]) {
          const tr = new Traffic(net, 0, 527, wet);
          const a = driver(228912, 188731, i, 3);
          tr.agents.push(a);
          tr.school.tick(-13 + phase * 0.75, watch, [], []);
          let arrivals = false,
            departed = false,
            stopped = 0,
            passed = false,
            exitWalk = false,
            merged = false;
          const pose = () =>
            tr.agents.map((q) => [
              q.edge,
              +q.t.toFixed(2),
              ...pilarLocal(q).map((n) => +n.toFixed(2)),
              +q.v.toFixed(2),
              q.done,
              +q.wait.toFixed(2),
            ]);
          for (let n = 0; n < 30 * 90; n++) {
            const piece = route.edges.find((q) => q.edge === a.edge);
            const s = piece ? piece.base + a.t * piece.length : route.length;
            if (!arrivals && route.exit - s < lead) {
              arrivals = true;
              tr.agents.push(
                driver(228912, 228913, i + 1, 5),
                driver(-224673, -224672, i + 2, 5),
              );
            }
            // Shift the first request at the exit across the braking window.
            if (!exitWalk && route.exit - s < 17 - phase * 5) {
              exitWalk = true;
              tr.school.tick(n / 30, { ...watch, x: watch.x + 250 }, [], []);
              tr.school.tick(n / 30 - 18, watch, tr.agents, []);
            }
            tr.school.tick(n / 30, watch, tr.agents, []);
            const old = a.v;
            tr.tick(1 / 30, n / 30, watch, 0);
            if (trace && n % 30 === 0)
              console.log(n, JSON.stringify(pose()), [...tr.school.requested]);
            const fail = (why, d) => {
              throw Error(
                JSON.stringify({
                  wet,
                  i,
                  lead,
                  phase,
                  n,
                  why,
                  d,
                  pose: pose(),
                }),
              );
            };
            stats.peak = Math.max(stats.peak, (old - a.v) * 30);
            const margin = route.exit - s - model(a).length / 2;
            if (margin < 1.6 && !passed && a.v < 0.07) {
              stopped++;
              stats.margin = Math.min(stats.margin, margin);
            }
            if (margin < 0.25 && !passed) {
              if (stopped < 45) fail("stop", stopped);
              stats.dwell = Math.min(stats.dwell, stopped / 30);
              stats.stops++;
              passed = true;
            }
            for (const p of tr.school.walkers) {
              if (
                !p.walking ||
                !plazaWalks.some((w) => w.node === p.crossingNode)
              )
                continue;
              if (
                p.crossingNode === plazaWalks[0].node &&
                !departed &&
                s < route.entry
              ) {
                stats.entry++;
                departed = true;
              }
              if (
                p.crossingNode === plazaWalks[1].node &&
                exitWalk &&
                !merged &&
                s < route.exit
              ) {
                stats.exit++;
                merged = true;
              }
              const gap = hullDistance(a, model(a), p, {
                width: 0.58,
                length: 0.58,
              });
              stats.foot = Math.min(stats.foot, gap);
              if (gap < 0.65) fail("foot", gap);
            }
            for (const b of tr.agents) {
              if (a === b) continue;
              const gap = hullDistance(a, model(a), b, model(b));
              stats.traffic = Math.min(stats.traffic, gap);
              if (gap < 0.65) fail("traffic", gap);
            }
            for (const b of parked) {
              if (Math.abs(b.x - a.x) > 8 || Math.abs(b.z - a.z) > 8) continue;
              const gap = hullDistance(a, model(a), b, cars[b.index]);
              stats.parked = Math.min(stats.parked, gap);
              if (gap < 0.38) fail("parked", gap);
            }
            if (a.edge === 224673) {
              stats.merge++;
              stats.time = Math.max(stats.time, n / 30);
              break;
            }
            if (n === 2699) fail("timeout", s);
          }
          stats.runs++;
        }
    console.log(stats);
    for (const key of ["merge", "entry", "exit", "stops"])
      assert.equal(stats[key], stats.runs, key);
    assert.ok(stats.margin > 0.35 && stats.dwell >= 1.5);
  }
