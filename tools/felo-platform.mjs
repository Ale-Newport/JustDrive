// node --import tsx tools/felo-platform.mjs [--full] [--736] [--mixed]
// Controlled arrivals on the southbound carriageway. The bay guide,
// timetable and bicycle track are test inputs, not an imported route.
import assert from "node:assert/strict";
import { cars } from "../core/vehicle.ts";
import { net } from "./load-network.mjs";
import { boulevards, kerbWidth } from "../core/mall.ts";
import { Traffic, signalPhase, pedestrianPhase } from "../core/traffic.ts";
import { Bus, busBody } from "../core/transit.ts";
import { at, frame } from "../core/light-frame.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";
import { riderSize } from "../core/cycling.ts";
import { shoppingParking } from "../core/parking.ts";
import { ease } from "../core/profile.ts";
import { readFileSync } from "node:fs";
const road = boulevards[2],
  row = road.crossings[0],
  edge = 230984;
const far = process.argv.includes("--736");
const mixed = process.argv.includes("--mixed");
const stops = JSON.parse(readFileSync("core/commercial.json", "utf8")).find(
  (r) => r.way === road.way,
).stops;
const firstRef = far ? 736 : 704;
const refs = [firstRef, mixed ? (far ? 704 : 736) : firstRef];
const watch = at(24, -9, road),
  foot = { length: 0.58, width: 0.58 };
const parked = shoppingParking(net).filter(
  (p) => Math.abs(frame(p, road).q) < 6 && frame(p, road).u > 0,
);

const pad = 15;
assert.equal(net.controls.get(net.to(edge))[1], row.node);
// The next berth has less lateral space. Return to the through lane
// ahead of the parked vehicle at station 112, including the front swing.
function guide(direction, ref) {
  const stop = stops.find((r) => r.ref === ref);
  const far = ref === 736;
  // At 736 the front doorway lines up with the mapped pole.
  const station = stop.u - (far ? 3.5 : 0);
  const profile = (u) =>
    far
      ? 1.15 +
        1.81 * ease(u, 58, 86) * ease(u, 111, station) -
        0.11 * ease(u, station, 111)
      : 1.15 + 1.91 * ease(u, 32, 51) * ease(u, 78, 59);
  return {
    direction,
    terminus: pad + (far || mixed ? 134 : 122),
    junctions: new Map(),
    entries: [],
    curves: [{ station: pad + (far ? 94 : 58), speed: 5 }],
    stops: [{ ...stop, station: pad + station }],
    crossings: [{ station: pad, edge }],
    at(s) {
      const u = s - pad;
      const p = at(u, profile(u), road);
      p.yaw += Math.atan((profile(u + 0.05) - profile(u - 0.05)) / 0.1);
      return { ...p, edge: u < 0 ? edge : edge + 1 };
    },
  };
}
function run(hz, wet, flip, delay, speed, trace) {
  const sim = new Traffic(net, 3, 571, wet);
  const front = delay === 0;
  const pair = [
    new Bus(guide(-1, refs[0]), pad - (front ? 14.18 : 10.4)),
    // Admit the second coach at the upstream end of the tangent.
    new Bus(guide(-2, refs[1]), pad - 14.18),
  ];
  const start = front ? -6.34 : -10.4;
  const rider = {
    ...at(start, 0.74, road),
    u: start,
    dir: 1,
    v: 0,
    crank: 0,
    id: 1,
    lean: 0,
    travel: 0,
  };
  const dwell = [0, 0],
    depart = [0, 0],
    legs = [0, 0],
    people = [0, 0];
  let bicycles = Infinity,
    buses = Infinity,
    pedestrians = Infinity,
    line = Infinity,
    maxBrake = 0,
    parkedGap = Infinity,
    inner = Infinity,
    driverU = -10,
    driverV = 0,
    minKerb = Infinity;
  const first = 87 + delay,
    second = first + 7;
  const state = (t) => ({
    hz,
    wet,
    flip,
    delay,
    speed,
    t,
    bicycles,
    buses,
    pedestrians,
    minKerb,
    parkedGap,
    inner,
    driverU,
    refs,
    dwell,
    depart,
    legs,
    people,
    line,
    maxBrake,
    bike: rider.u,
    actors: sim.service.actors.map((p) => [p.travel - pad, p.v]),
  });
  for (let j = 0; j < hz * 165; j++) {
    const t = j / hz;
    if (j === 57 * hz) sim.service.runs.push(pair[0]);
    if (j === first * hz || j === second * hz)
      assert.equal(signalPhase(net, edge, t), "green");
    if (j === (front ? 57 : first) * hz) sim.cycles.riders.push(rider);
    if (j === second * hz) {
      sim.service.runs.push(pair[1]);
      if (flip) sim.service.runs.reverse();
    }
    if (rider.u >= 113) sim.cycles.riders.length = 0;
    if (j >= first * hz && rider.u < 113) {
      const old = rider.v;
      // Brake for the back of a queue in the bicycle's own line,
      // including the end of the guide. The bicycle can keep moving past
      // a bus which has already pulled completely into the bay.
      let target = speed;
      for (const bus of sim.service.actors) {
        const { u, q } = frame(bus, rider);
        const yaw = bus.yaw - rider.yaw;
        const extent =
          0.5 *
          (busBody.width * Math.abs(Math.cos(yaw)) +
            busBody.length * Math.abs(Math.sin(yaw)));
        if (u <= 0 || Math.abs(q) > extent + riderSize.width / 2 + 0.24)
          continue;
        const space = Math.max(
          0,
          u - (busBody.length + riderSize.length) / 2 - 1.6,
        );
        target = Math.min(target, Math.sqrt(bus.v ** 2 + 3.1 * space));
      }
      rider.v = Math.max(old - 3.1 / hz, Math.min(target, old + 1.08 / hz));
      const ds = ((old + rider.v) * 0.5) / hz;
      rider.u += ds;
      rider.travel += ds;
      rider.crank += ds * 1.44;
      Object.assign(rider, at(rider.u, 0.74, road));
    }
    const before = pair.map((b) => b.actor.v);
    // A compact on the inner lane waits behind the signal then passes
    // both bays. Feed its footprint to the normal bus and pedestrian logic.
    const spec = cars[0];
    if (mixed && t >= first) {
      const target = Math.min(
        6.25,
        Math.sqrt(Math.max(0, 3.8 * (121 - driverU))),
      );
      const v = Math.max(
        driverV - 2.2 / hz,
        Math.min(target, driverV + 1.66 / hz),
      );
      driverU += ((driverV + v) * 0.5) / hz;
      driverV = v;
    }
    const driver = { ...at(driverU, -1.85, road), v: driverV, index: 0 };
    const body = bodyCenter(driver, spec);
    if (mixed) {
      if (sim.cycles.riders.length)
        inner = Math.min(inner, hullDistance(body, spec, rider, riderSize));
      const { u, q } = frame(body, road);
      if (Math.abs(u) < spec.length / 2 + 2.6)
        assert.equal(signalPhase(net, edge, t), "green");
      for (const sign of [-1, 1]) {
        const end = u + (sign * spec.length) / 2;
        if (end > 0)
          assert.ok(kerbWidth(road, end, -1) + q - spec.width / 2 > 0.4);
      }
      sim.tick(1 / hz, t, driver, driverU < 0 ? edge : edge + 1);
    } else sim.tick(1 / hz, t, watch);
    const actors = sim.service.actors;
    for (let k = 0; k < 2; k++) {
      const a = pair[k].actor;
      if (!actors.includes(a)) continue;
      if ((before[k] - a.v) * hz > 5) {
        console.log("brake", before[k], k, frame(rider, a));
        throw Error(JSON.stringify(state(t)));
      }
      maxBrake = Math.max(maxBrake, (before[k] - a.v) * hz);
      if (t < 87)
        for (const d of [row.bar.a, row.bar.b])
          line = Math.min(
            line,
            frame({ x: d[0], z: d[1] }, a).u -
              row.bar.width / 2 -
              busBody.length / 2,
          );
      if (a.platform === refs[k]) dwell[k] = Math.max(dwell[k], a.dwell);
      if (!depart[k] && a.travel > pair[k].path.stops[0].station + 0.06)
        depart[k] = t;
      if (mixed) inner = Math.min(inner, hullDistance(a, busBody, body, spec));
      if (sim.cycles.riders.length)
        bicycles = Math.min(
          bicycles,
          hullDistance(a, busBody, rider, riderSize),
        );
      for (const d of [-1, 1]) {
        const { u, q } = frame(
          at((d * busBody.length) / 2, busBody.width / 2, a),
          road,
        );
        if (u > 0) minKerb = Math.min(minKerb, kerbWidth(road, u, 1) - q);
      }
      for (const p of parked)
        if (Math.abs(frame(p, a).u) < 9) {
          parkedGap = Math.min(
            parkedGap,
            hullDistance(a, busBody, p, cars[p.index]),
          );
          assert.ok(parkedGap > 0.18, JSON.stringify(state(t)));
        }
    }
    if (actors.length === 2)
      buses = Math.min(
        buses,
        hullDistance(actors[0], busBody, actors[1], busBody),
      );
    for (const [k, id] of [4, 8].entries()) {
      const p = sim.commercial.walkers.find((p) => p.style === id);
      if (!p) continue;
      if (mixed) inner = Math.min(inner, hullDistance(body, spec, p, foot));
      if (legs[k] === 2) {
        if (p.walking && !people[k]) {
          assert.equal(pedestrianPhase(net, edge, t), "green");
          people[k] = t;
        }
        for (const a of actors)
          pedestrians = Math.min(
            pedestrians,
            hullDistance(a, busBody, p, foot),
          );
        if (sim.cycles.riders.length)
          pedestrians = Math.min(
            pedestrians,
            hullDistance(rider, riderSize, p, foot),
          );
      }
      if (p.progress === 1) legs[k]++;
    }
    if (trace && t >= 84 && j % hz === 0)
      console.log(
        t,
        Math.round(rider.u),
        actors.map((p) => [+(p.travel - pad).toFixed(2), +p.v.toFixed(2)]),
        bicycles.toFixed(2),
      );
    if (!bicycles || !buses || !pedestrians)
      throw Error(JSON.stringify(state(t)));
    if (
      actors.length === 2 &&
      actors.every((a) => a.travel > pad + (far || mixed ? 120 : 87)) &&
      (!mixed || driverU > 119) &&
      rider.u > 89 &&
      legs.every((l) => l >= 3)
    )
      return state(t);
  }
  throw Error("Espera " + JSON.stringify(state(165)));
}
const full = process.argv.includes("--full"),
  trace = process.argv.includes("--trace");
const runs = [];
for (const hz of full ? [30, 60] : [30])
  for (const wet of [false, true])
    for (const flip of [false, true])
      for (const delay of full ? [0, 6, 8, 10, 12] : [0, 8])
        for (const v of full ? [3.4, 4.1, 4.7, 5.3] : [4.1]) {
          const r = run(hz, wet, flip, delay, v, trace);
          if (trace) {
            console.log(r);
            process.exit(0);
          }
          assert.ok(
            r.depart[0] > 0 &&
              (mixed
                ? r.depart[1] > 0 && r.inner > 0.4 && Number.isFinite(r.inner)
                : r.depart[1] > r.depart[0] + 9) &&
              r.dwell.every((d) => d > 8.9) &&
              r.people.every((t) => t >= 58 && t < 85) &&
              r.line > 0.34 &&
              r.minKerb > 0.15 &&
              r.bicycles > 0.4 &&
              r.buses > 1.3 &&
              r.pedestrians > 0.4,
            JSON.stringify(r),
          );
          runs.push(r);
        }
const min = (key) => Math.min(...runs.map((r) => r[key]));
console.log({
  refs,
  ...(mixed ? { inner: min("inner") } : {}),
  n: runs.length,
  bicycles: min("bicycles"),
  buses: min("buses"),
  pedestrians: min("pedestrians"),
  line: min("line"),
  minKerb: min("minKerb"),
  ...(far || mixed ? { parkedGap: min("parkedGap") } : {}),
  maxBrake: Math.max(...runs.map((r) => r.maxBrake)),
  longest: Math.max(...runs.map((r) => r.t)),
});
