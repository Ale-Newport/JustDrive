// node --import tsx tools/profesor-bus.mjs [--full] [--timing]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { Bus, busBody, busPaths } from "../core/transit.ts";
import {
  profesorEntries,
  profesorExits,
  profesorRoute,
  onProfesor,
} from "../core/profesor-lanes.ts";
import { profesorPoint } from "../core/profesor-road.ts";
const full = process.argv.includes("--full");
const observer = { ...profesorPoint(55, 40), yaw: 0, v: 0, index: 0 };
const paths = busPaths(net);
// Keep the encounter at Profesor Reina when the upstream line changes.
const approach = paths[1].entries.find((e) => e.archivero).station - 20.895;
function run(dir, i, j, delay, wet) {
  const tr = new Traffic(net, 0, 85, wet);
  const edge = profesorEntries[i];
  const lane = profesorRoute(net, edge, profesorExits[j]);
  const car = {
    ...lane.edges[0].position(0),
    edge,
    t: 0,
    next: 0,
    lane,
    slot: 5,
    v: 3.3,
    indicator: 0,
    braking: false,
    target: 0.93,
    wait: 0,
    done: false,
  };
  const bus = new Bus(paths[dir], dir ? approach : 701, 3.8);
  const state = () => ({
    dir,
    i,
    j,
    delay,
    wet,
    car: [car.edge, car.t, car.v],
    bus: [bus.actor.edge, bus.actor.travel, bus.actor.v],
  });
  let gap = Infinity,
    brake = 0,
    closest;
  for (let n = 0; n < 30 * 90; n++) {
    if (n === Math.max(0, Math.round(delay * 30))) tr.agents.push(car);
    if (n === Math.max(0, -Math.round(delay * 30))) tr.service.runs.push(bus);
    const before = bus.actor.v;
    tr.tick(1 / 30, n / 30, observer);
    brake = Math.max(brake, (before - bus.actor.v) * 30);
    if (tr.agents.length && tr.service.runs.length) {
      const d = hullDistance(
        car,
        cars[trafficModel(car.slot)],
        bus.actor,
        busBody,
      );
      if (d < gap) {
        gap = d;
        closest = state();
      }
      if (!d) throw Error("Contacto " + JSON.stringify(state()));
    }
    if (!onProfesor(car.lane)) tr.agents.length = 0;
    if (!car.lane && bus.actor.travel > (dir ? approach + 100 : 826))
      return { gap, brake, closest, time: n / 30 };
  }
  throw Error("No se despeja " + JSON.stringify(state()));
}
if (process.argv.includes("--timing")) {
  // Vary the arrival by one simulation tick around the last possible
  // stop. A delay in seconds can round to a non-integer tick.
  let n = 0,
    peak = 0,
    minimum = Infinity,
    latest = 0;
  for (const wet of [false, true])
    for (const exit of [0, 1, 2])
      for (let ticks = 60; ticks <= 180; ticks++) {
        const r = run(1, 0, exit, -ticks / 30, wet);
        peak = Math.max(peak, r.brake);
        minimum = Math.min(minimum, r.gap);
        latest = Math.max(latest, r.time);
        n++;
      }
  console.log({ n, peak, minimum, latest });
  assert.ok(peak < 4.8 && minimum > 0.4 && n === 726);
}
let runs = 0,
  minimum = Infinity,
  point,
  latest = 0;
for (let dir of [0, 1])
  for (let i of [0, 1, 2]) {
    if (i === (dir ? 1 : 2)) continue;
    for (let j of [0, 1, 2])
      for (let wet of [false, true])
        for (const delay of full
          ? Array.from({ length: 41 }, (_, k) => k - 20)
          : [-9, 0, 9]) {
          const { gap, closest, time } = run(dir, i, j, delay, wet);
          if (gap < minimum) {
            minimum = gap;
            point = closest;
          }
          latest = Math.max(latest, time);
          runs++;
        }
    console.log({ runs, minimum, point, latest });
  }
assert.ok(minimum > 0.4);
let pairs = 0,
  closest = Infinity,
  longest = 0;
for (const wet of [false, true])
  for (const delay of full
    ? Array.from({ length: 41 }, (_, k) => k - 20)
    : [-9, 0, 9]) {
    const tr = new Traffic(net, 0, 85, wet);
    const a = new Bus(paths[0], 701, 3.8),
      b = new Bus(paths[1], approach, 3.8);
    let j = 0;
    for (; j < 75 * 30; j++) {
      if (j === Math.max(0, delay * 30)) tr.service.runs.push(a);
      if (j === Math.max(0, -delay * 30)) tr.service.runs.push(b);
      tr.tick(1 / 30, j / 30, observer);
      if (tr.service.runs.length === 2) {
        const gap = hullDistance(a.actor, busBody, b.actor, busBody);
        closest = Math.min(closest, gap);
        assert.ok(
          gap > 0.12,
          JSON.stringify({
            j,
            delay,
            wet,
            gap,
            a: a.actor.travel,
            b: b.actor.travel,
          }),
        );
      }
      if (a.actor.travel > 826 && b.actor.travel > approach + 100) break;
    }
    assert.ok(
      j < 75 * 30,
      JSON.stringify({ j, delay, wet, a: a.actor.travel, b: b.actor.travel }),
    );
    longest = Math.max(longest, j / 30);
    pairs++;
  }
console.log({ pairs, longest, closest });
