// node --import tsx tools/gregorio-bus.mjs [--full]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { Bus, busBody, busPaths } from "../core/transit.ts";
import { gregorioPoint } from "../core/gregorio.ts";
import {
  gregorioRoute,
  gregorioEntries,
  gregorioExits,
  onGregorio,
} from "../core/gregorio-lanes.ts";
const full = process.argv.includes("--full");
const observer = { ...gregorioPoint(0, 0), yaw: 0, index: 0, v: 0 };
const paths = busPaths(net);
function service(dir) {
  const path = paths[dir];
  const walk = path.crossings.find((c) => c.edge === path.gregorio.inlet);
  return new Bus(path, walk.station - 34, 5);
}
function encounter(dir, i, j, delay, wet) {
  const tr = new Traffic(net, 0, 85, wet);
  const a = service(dir);
  const lane =
    i < 0
      ? undefined
      : gregorioRoute(net, gregorioEntries[i], gregorioExits[j]);
  const t = i === 2 ? 92 / lane.edges[0].length : 0;
  const b = lane
    ? {
        ...lane.edges[0].position(t),
        t,
        edge: lane.gregorio,
        lane,
        slot: 5,
        next: 0,
        v: 3.3,
        indicator: 0,
        braking: false,
        target: 0.93,
        wait: 0,
        done: false,
      }
    : service(1 - dir);
  // For a following car, start upstream of the crossing. Spawning on
  // the guide would put the car inside the bus on a shared approach.
  const behind = lane && delay > 0 && i === (dir ? 0 : 4);
  if (behind) {
    const edge = a.path.gregorio.inlet,
      t = 1 - 34 / net.len(edge);
    Object.assign(b, net.point(edge, t, true), { edge, t, lane: undefined });
  }
  let entered = false;
  const info = (p) => [p.edge, p.travel ?? p.t, p.v, p.x, p.z];
  const other = lane ? b : b.actor;
  const state = () => ({
    dir,
    i,
    j,
    delay,
    wet,
    bus: info(a.actor),
    other: info(other),
  });
  let min = Infinity,
    peak = 0,
    stopped = false,
    closest;
  for (let n = 0; n < 30 * 145; n++) {
    if (n === Math.max(0, -delay * 30)) tr.service.runs.push(a);
    if (n === Math.max(0, delay * 30))
      (lane ? tr.agents : tr.service.runs).push(b);
    const prev = a.actor.v;
    tr.tick(1 / 30, n / 30, observer);
    peak = Math.max(peak, (prev - a.actor.v) * 30);
    if (a.actor.v < 0.02) stopped = true;
    if (lane && onGregorio(b.lane)) {
      if (behind && !entered) b.lane = lane;
      entered = true;
    }
    if (
      n >= Math.abs(delay * 30) &&
      (!lane || !entered || onGregorio(b.lane))
    ) {
      const gap = hullDistance(
        a.actor,
        busBody,
        other,
        lane ? cars[trafficModel(b.slot)] : busBody,
      );
      if (gap < min) {
        min = gap;
        closest = state();
      }
      if (!gap) throw Error("Contacto " + JSON.stringify(state()));
    }
    if (entered && !b.lane) tr.agents.length = 0;
    if (
      a.actor.travel > a.path.gregorio.exit + 15 &&
      (lane ? entered && !b.lane : other.travel > b.path.gregorio.exit + 15)
    )
      return { min, peak, closest, stopped, time: n / 30 };
  }
  throw Error("Bloqueo " + JSON.stringify(state()));
}
let runs = 0,
  minimum = Infinity,
  peak = 0,
  point,
  longest = 0,
  stops = 0;
function run(...args) {
  const r = encounter(...args);
  if (r.min < minimum) {
    minimum = r.min;
    point = r.closest;
  }
  peak = Math.max(peak, r.peak);
  longest = Math.max(longest, r.time);
  if (r.stopped) stops++;
  runs++;
}
for (const wet of [false, true]) {
  for (const delay of full
    ? Array.from({ length: 41 }, (_, k) => k - 20)
    : [-9, 0, 9])
    run(0, -1, -1, delay, wet);
  for (const dir of [0, 1]) {
    for (const i of gregorioEntries.keys())
      for (const j of gregorioExits.keys())
        for (const delay of full
          ? [-18, -14, -10, -6, -3, 0, 2, 4, 6, 8, 10]
          : [-6, 0, 4])
          run(dir, i, j, delay, wet);
    console.log({ runs, minimum, peak, point, longest, stops });
  }
}
assert.ok(minimum > 0.1 && peak < 4.8);
