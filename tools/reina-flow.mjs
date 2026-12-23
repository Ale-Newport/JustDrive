// node --import tsx tools/reina-flow.mjs [--full]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { pilarLocal, pilarPoint, pilarCars } from "../core/pilar.ts";
import { reinaCars, gardenWalk, reinaWalk } from "../core/reina.ts";
import { radaCars } from "../core/pablo-rada.ts";
import { reinaLane, reinaStop } from "../core/reina-lanes.ts";
import { cars } from "../core/vehicle.ts";
import { bodyCenter, trafficModel, hullDistance } from "../core/contact.ts";
const watch = { ...pilarPoint(-209, 27), index: 10, v: 0 };
const model = (a) => cars[trafficModel(a.slot)];
const parked = [...pilarCars, ...radaCars, ...reinaCars];
const full = process.argv.includes("--full");
function driver(edge, d, next, v, slot) {
  const lane = reinaLane(edge);
  const length = lane?.edges[lane.index].length ?? net.len(edge);
  const t = 1 - d / length;
  assert.ok(t >= 0 && t < 1);
  return {
    ...net.point(edge, t, true),
    edge,
    t,
    next,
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
  const failures = [];
  const stats = {
    wet,
    runs: 0,
    depart: 0,
    stop: 0,
    expected: 0,
    garden: 0,
    reina: 0,
    traffic: 100,
    parked: 100,
    foot: 100,
    dwell: 100,
    margin: 100,
    peak: 0,
    time: 0,
  };
  function run(slip, left, walk, i, d) {
    const tr = new Traffic(net, 0, 527, wet);
    const a = slip
      ? driver(224673, 13, 224653, 5, i)
      : driver(224658, 24, 224659, 7, i);
    const b = driver(224669, d, 224670, 5, i + 1);
    const c = driver(-224660, 29, left ? -224670 : -224659, 6, i + 2);
    const drivers = [a, b, c];
    stats.runs++;
    stats.expected += 1 + Number(slip);
    tr.agents.push(...drivers);
    if (walk) tr.school.tick(-3, watch, [], []);
    const stopped = new Map();
    const passed = new Set(),
      walked = new Set();
    const pose = () =>
      drivers.map((q) => [
        q.edge,
        ...pilarLocal(q).map((x) => +x.toFixed(2)),
        +q.v.toFixed(3),
        q.done,
        +q.wait.toFixed(2),
      ]);
    const fail = (n, why) =>
      failures.push({ slip, left, walk, i, d, n, why, pose: pose() });
    for (let n = 0; n < 45 * 30; n++) {
      if (walk) tr.school.tick(n / 30, watch, tr.agents, []);
      const vs = drivers.map((q) => q.v);
      tr.tick(1 / 30, n / 30, watch, 0);
      if (
        process.argv.includes("--trace") &&
        stats.runs === +process.argv.at(-1) &&
        n % 12 === 0
      )
        console.log(n, JSON.stringify(pose()));
      const people = tr.school.walkers.filter((p) => p.walking);
      for (const p of people) walked.add(p.crossingNode);
      for (const [j, l] of drivers.entries()) {
        if (!tr.agents.includes(l)) continue;
        stats.peak = Math.max(stats.peak, (vs[j] - l.v) * 30);
        if (reinaStop(l.edge) && !passed.has(l)) {
          const margin =
            (1 - l.t) * l.lane.edges[l.lane.index].length - model(l).length / 2;
          if (margin < 1.6 && l.v < 0.07) {
            stopped.set(l, (stopped.get(l) ?? 0) + 1);
            stats.margin = Math.min(stats.margin, margin);
          }
          if (margin < 0.25) {
            if ((stopped.get(l) ?? 0) < 45)
              return fail(n, ["stop", l.edge, stopped.get(l), margin]);
            stats.dwell = Math.min(stats.dwell, stopped.get(l) / 30);
            passed.add(l);
            stats.stop++;
          }
        }
        for (const q of tr.agents) {
          if (q === l) continue;
          const gap = hullDistance(l, model(l), q, model(q));
          stats.traffic = Math.min(stats.traffic, gap);
          if (gap < 0.65) return fail(n, ["traffic", j, gap]);
        }
        for (const q of parked) {
          if (Math.abs(q.x - l.x) > 8 || Math.abs(q.z - l.z) > 8) continue;
          const gap = hullDistance(l, model(l), q, cars[q.index]);
          stats.parked = Math.min(stats.parked, gap);
          if (gap < 0.65) return fail(n, ["parked", j, gap]);
        }
        for (const p of people) {
          const gap = hullDistance(l, model(l), p, {
            width: 0.58,
            length: 0.58,
          });
          stats.foot = Math.min(stats.foot, gap);
          if (gap < 0.45) return fail(n, ["pedestrian", j, gap]);
        }
        const [x] = pilarLocal(l);
        if (
          (x > -145 && l.edge === 224660) ||
          (x < -235 && (l.edge === -25542 || l.edge === -224671))
        ) {
          const expected =
            (j === 0 && slip) || (j === 2 && left)
              ? -25542
              : j === 2
                ? -224671
                : 224660;
          if (l.edge !== expected) return fail(n, ["destino", j]);
          tr.agents.splice(tr.agents.indexOf(l), 1);
          stats.depart++;
        }
      }
      if (tr.agents.length === 0) {
        if (walked.has(gardenWalk.node)) stats.garden++;
        if (walked.has(reinaWalk.node)) stats.reina++;
        stats.time = Math.max(stats.time, n / 30);
        return;
      }
    }
    return fail(1350, "timeout");
  }
  for (const i of full ? [0, 1, 2, 3, 4, 5, 6, 7] : [1])
    for (const slip of [false, true])
      for (const left of [false, true])
        for (const walk of [false, true])
          for (const d of [14, 23, 34]) run(slip, left, walk, i, d);
  console.log(
    JSON.stringify(stats),
    failures.length,
    JSON.stringify(failures.slice(0, 5)),
  );
  assert.equal(failures.length, 0);
  assert.ok(stats.peak <= 5.001 && stats.margin > 0.8 && stats.dwell >= 1.5);
  assert.equal(stats.stop, stats.expected);
  assert.equal(stats.garden, stats.runs / 2);
  assert.equal(stats.reina, stats.runs / 2);
  assert.equal(stats.depart, stats.runs * 3);
}
// Advance the player's actual hull at a prescribed road speed. Test the
// opposite approaches as well as a southwest-bound driver passing the slip.
if (full) {
  const main = (s) => {
    const edge = s < 0 ? 224659 : 224660;
    return {
      ...net.point(edge, (s < 0 ? 1 : 0) + s / net.len(edge), true),
      edge,
    };
  };
  const skew = (s) => {
    const lane = reinaLane(-224669);
    const edge = s < 0 ? -224669 : -25543;
    const p =
      s < 0
        ? lane.position(lane.length + s)
        : net.point(edge, s / net.len(edge), true);
    return { ...p, edge };
  };
  const result = { cases: 0, traffic: 100, complete: 0, held: 0 };
  for (const wet of [false, true])
    for (const index of cars.keys())
      for (let slot = 0; slot < 8; slot++)
        for (const turn of ["WS", "SE", "ES"]) {
          const tr = new Traffic(net, 0, 527, wet);
          const a =
            turn === "WS"
              ? driver(224655, 4, 224656, 2.4, slot)
              : turn === "SE"
                ? driver(224669, 10, 224670, 3, slot)
                : driver(-224660, 15, -224670, 4, slot);
          tr.agents.push(a);
          result.cases++;
          let waited = false;
          for (let n = 0; n < 900; n++) {
            const s = Math.min(18, -16 + (n * 2.7) / 30);
            const p = {
              ...(turn === "WS" ? skew(s) : main(s)),
              index,
              v: s < 18 ? 2.7 : 0,
            };
            tr.tick(1 / 30, n / 30, p, p.edge);
            const gap = hullDistance(
              a,
              model(a),
              bodyCenter(p, cars[index]),
              cars[index],
            );
            result.traffic = Math.min(result.traffic, gap);
            if (gap < 0.65)
              throw Error(
                JSON.stringify({
                  turn,
                  wet,
                  index,
                  slot,
                  n,
                  s,
                  gap,
                  car: [a.edge, a.v, ...pilarLocal(a)],
                  player: pilarLocal(p),
                }),
              );
            if (a.v < 0.07 && s <= 0) waited = true;
            const [x] = pilarLocal(a);
            if (turn === "SE" ? x > -159 : x < -209) {
              result.complete++;
              if (waited) result.held++;
              break;
            }
          }
        }
  console.log(result);
  assert.equal(result.held, result.cases);
  assert.equal(result.complete, result.cases);
}
