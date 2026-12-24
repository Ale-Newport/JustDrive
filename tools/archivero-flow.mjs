// node --import tsx tools/archivero-flow.mjs [--full]
// Keep the moving driver, waiting walker and 35 on the production guides.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { Bus, busBody, busPaths } from "../core/transit.ts";
import { hullDistance, trafficModel, bodyCenter } from "../core/contact.ts";
import { archIn, archOut, archAxis } from "../core/archivero.ts";
import { at, frame } from "../core/light-frame.ts";
import { profesorRoute } from "../core/profesor-lanes.ts";
import { profesorPoint } from "../core/profesor-road.ts";
import { cars } from "../core/vehicle.ts";
const paths = busPaths(net);
const full = process.argv.includes("--full");
const foot = { length: 0.58, width: 0.58 };
function car(incoming, slot, v) {
  const edge = 20884;
  const lane = profesorRoute(net, 30841, 20887);
  const s = lane.end - 31;
  lane.index = lane.starts.findLastIndex((d) => d <= s);
  const e = lane.edges[lane.index];
  const t = incoming
    ? 1 - 31 / net.len(edge)
    : (s - lane.starts[lane.index]) / e.length;
  return {
    ...(incoming ? net.point(edge, t, true) : e.position(t)),
    t,
    edge: incoming ? edge : e.edge,
    lane: incoming ? undefined : lane,
    next: incoming ? 0 : e.next,
    slot,
    v,
    indicator: 0,
    braking: false,
    target: 0.93,
    wait: 0,
    done: false,
  };
}
function run(incoming, wet, slot, speed, delay, block) {
  const tr = new Traffic(net, 0, 85, wet);
  const path = paths[Number(incoming)];
  const edge = incoming ? 20884 : 20888;
  const w = incoming ? archIn : archOut;
  const s = path.crossings.find((c) => c.edge === edge).station;
  const bus = slot === -1 ? new Bus(path, s - 36, speed) : null;
  const a = bus?.actor ?? car(incoming, slot, speed);
  if (bus) tr.service.runs.push(bus);
  else tr.agents.push(a);
  const spec = bus ? busBody : cars[trafficModel(slot)];
  const observer = { ...at(-42, w.mid, archAxis), v: 0, index: 0 };
  const parked = { ...path.at(s + block), v: 0, index: 3 };
  let min = Infinity,
    margin = Infinity,
    peak = 0,
    stopped = false,
    past = false,
    finished = false,
    hold = 0;
  let j = 0;
  const state = () => ({
    incoming,
    wet,
    slot,
    speed,
    delay,
    block,
    min,
    margin,
    peak,
    stopped,
    past,
    finished,
    hold,
    j,
    edge: a.edge,
    v: a.v,
    position: frame(a, w.axis),
  });
  tr.school.tick(delay - 3.4, observer, [], []);
  for (; j < 50 * 30; j++) {
    const player = block && j < 510 ? parked : observer;
    const time = j / 30;
    tr.school.tick(time, player, tr.agents, tr.service.actors);
    const walker = tr.school.walkers.find((p) => p.crossingNode === w.node);
    if (walker) {
      min = Math.min(min, hullDistance(a, spec, walker, foot));
      if (walker.progress === 1) finished = true;
    }
    const before = a.v;
    tr.tick(1 / 30, time, player, player.edge ?? 0);
    peak = Math.max(peak, (before - a.v) * 30);
    const u = w.direction * frame(a, w.axis).u;
    if (player === parked) {
      min = Math.min(
        min,
        hullDistance(a, spec, bodyCenter(player, cars[3]), cars[3]),
      );
      if (a.v < 0.02) hold++;
      if (u > 0) throw Error("Cola " + JSON.stringify(state()));
    }
    if (u < 0 && a.v < 0.04 && a.braking) {
      const yaw = a.yaw - w.axis.yaw;
      const front =
        (spec.length * Math.abs(Math.cos(yaw)) +
          spec.width * Math.abs(Math.sin(yaw))) /
        2;
      const bar =
        frame(profesorPoint(...w.bars[0].a), w.axis).u * w.direction -
        w.bars[0].width / 2;
      margin = Math.min(margin, bar - u - front);
      stopped = true;
    }
    if (u > 10) past = true;
    if (finished && past) break;
  }
  assert.ok(
    past &&
      finished &&
      min > 0.18 &&
      (!block || hold > 80) &&
      peak < (bus ? 4.8 : 5.1) &&
      margin > 0.15,
    JSON.stringify(state()),
  );
  return state();
}
const runs = [];
for (const incoming of [false, true])
  for (const wet of [false, true])
    for (const slot of full ? [-1, 0, 1, 2, 3, 4, 5, 6, 7] : [-1, 5]) {
      for (const speed of incoming ? [3.5, 6.5] : [3.5]) {
        for (const delay of [0, 2, 4, 6, 8, 10])
          runs.push(run(incoming, wet, slot, speed, delay, 0));
        for (const block of slot === -1 ? [6, 9, 12, 15, 18] : [6, 8, 10, 12])
          runs.push(run(incoming, wet, slot, speed, 2, block));
      }
    }
for (const bus of [false, true])
  for (const waiting of [false, true]) {
    const set = runs.filter(
      (r) => (r.slot === -1) === bus && !!r.block === waiting,
    );
    const worst = (key) => set.reduce((a, b) => (a[key] < b[key] ? a : b));
    console.log({
      bus,
      waiting,
      n: set.length,
      stopped: set.filter((r) => r.stopped).length,
      min: worst("min").min,
      margin: worst("margin").margin,
      peak: Math.max(...set.map((r) => r.peak)),
      time: Math.max(...set.map((r) => r.j)) / 30,
    });
  }
