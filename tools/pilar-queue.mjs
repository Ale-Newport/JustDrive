// node --import tsx tools/pilar-queue.mjs [--full]
import assert from "node:assert/strict";
import { extend } from "./pilar-path.mjs";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { pilarRoute, pilarTurns } from "../core/pilar-lanes.ts";
import { pilarCars, pilarLocal } from "../core/pilar.ts";
import { cars } from "../core/vehicle.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { distance } from "../core/network.ts";
const full = process.argv.includes("--full");
const failure = [];
function run(turn, wet, seed) {
  const tr = new Traffic(net, 0, seed, wet);
  const plan = pilarRoute(turn),
    dest = turn[1],
    idx = seed % 2 ? 6 : 10;
  const ahead = extend(
    plan,
    [],
    { W: [-224666, -224665, -224664], E: [76364], S: [-56608, -56607] }[dest],
  );
  const waiting = pilarTurns.filter((k) => k[1] === dest);
  const through = pilarTurns.filter((k) => k[0] === dest)[seed % 2];
  const flow = [...waiting, through].map((k) => ({ key: k, n: 0, due: 0 }));
  const spec = (a) => cars[trafficModel(a.slot)];
  let brake = 0,
    stops = new Set(),
    passed = 0,
    added = 0,
    addedDuring = 0,
    parked = Infinity,
    margin = Infinity,
    player = Infinity;
  const desc = (a) => [
    a.edge,
    a.lane?.pilar,
    +a.t.toFixed(2),
    ...pilarLocal(a).map((v) => +v.toFixed(2)),
    +a.v.toFixed(2),
  ];
  for (let n = 0; n < 150 * 30; n++) {
    const t = n / 30;
    // Brake after the turn. Keep the queue live for 14s after stopping.
    const start = plan.release + 0.25;
    const u = Math.min(2, t),
      v = Math.max(0, t - 16);
    const s =
      start +
      3.4 * u -
      0.85 * u * u +
      (v < 3 ? 0.69 * v * v : 4.14 * (v - 1.5));
    const pose = ahead.position(s);
    const c = {
      ...pose,
      index: idx,
      v: s >= ahead.length ? 0 : 3.4 - 1.7 * u + Math.min(4.14, 1.38 * v),
    };
    const pos = bodyCenter(c, cars[idx]);
    const near = net.nearest(c, 14);
    for (const f of flow) {
      if (f.n >= 3 || t < f.due) continue;
      const lane = pilarRoute(f.key),
        e = lane.edges[0],
        p = e.position(0);
      if (distance(p, pos) < 8.6 || tr.agents.some((a) => distance(p, a) < 9.3))
        continue;
      tr.agents.push({
        ...p,
        edge: e.edge,
        slot: (seed + added) % 8,
        t: 0,
        v: 2.35,
        next: e.next,
        lane,
        indicator: 0,
        target: 0.89,
        done: false,
        braking: false,
        wait: 0,
      });
      f.n++;
      f.due = t + 5.1;
      added++;
      if (t >= 2 && t < 16) addedDuring++;
    }
    const old = tr.agents.map((a) => a.v);
    tr.tick(1 / 30, t, c, near.edge);
    for (const [j, a] of tr.agents.entries()) {
      if (a.v < 0.05) stops.add(a);
      brake = Math.max(brake, (old[j] - a.v) * 30);
      const gap = hullDistance(pos, cars[idx], a, spec(a));
      player = Math.min(player, gap);
      if (gap < 0.15)
        return [
          "player",
          turn,
          wet,
          seed,
          t,
          desc(a),
          desc({ ...c, t: s, edge: near.edge }),
          gap,
        ];
      for (const b of tr.agents.slice(0, j)) {
        const d = hullDistance(a, spec(a), b, spec(b));
        margin = Math.min(margin, d);
        if (d < 0.15) return ["pair", turn, wet, seed, t, desc(a), desc(b), d];
      }
      for (const b of pilarCars)
        if (distance(a, b) < 8)
          parked = Math.min(parked, hullDistance(a, spec(a), b, cars[b.index]));
    }
    tr.agents = tr.agents.filter((a) => {
      if (a.lane) return true;
      passed++;
      return false;
    });
    if (passed === 9)
      return {
        brake,
        player,
        margin,
        parked,
        added,
        addedDuring,
        passed,
        stops: stops.size,
        time: t,
      };
  }
  return ["timeout", turn, wet, seed, passed, tr.agents.map(desc)];
}
for (const wet of [false, true]) {
  let results = [];
  for (const turn of pilarTurns)
    for (let seed = 0; seed < (full ? 8 : 1); seed++) {
      const r = run(turn, wet, seed);
      if (Array.isArray(r)) failure.push(r);
      else results.push(r);
    }
  const summary = { wet, scenarios: results.length };
  for (const k of [
    "brake",
    "player",
    "margin",
    "parked",
    "added",
    "addedDuring",
    "passed",
    "stops",
    "time",
  ]) {
    const values = results.map((r) => r[k]);
    summary[k] = ["brake", "time"].includes(k)
      ? Math.max(...values)
      : ["added", "addedDuring", "passed", "stops"].includes(k)
        ? values.reduce((a, b) => a + b, 0)
        : Math.min(...values);
  }
  console.log(JSON.stringify(summary));
  if (results.length)
    assert.ok(
      summary.brake < 5.001 &&
        summary.margin > 0.5 &&
        summary.player > 0.5 &&
        summary.parked > 1 &&
        summary.passed === summary.added &&
        summary.addedDuring >= results.length,
    );
}
console.log(failure.length, JSON.stringify(failure.slice(0, 6)));
assert.equal(failure.length, 0);
