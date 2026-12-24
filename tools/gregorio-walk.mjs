// node --import tsx tools/gregorio-walk.mjs [--full]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { frame } from "../core/light-frame.ts";
import { gregorioWalks, gregorioPoint } from "../core/gregorio.ts";
import {
  gregorioRoute,
  gregorioEntries as entries,
  gregorioExits as exits,
} from "../core/gregorio-lanes.ts";
const full = process.argv.includes("--full");
const observer = { ...gregorioPoint(0, 0), yaw: 0, index: 0, v: 0 };
function run(id, slot, delay, wet) {
  const tr = new Traffic(net, 0, 85, wet);
  const row = gregorioWalks[Math.min(id, 6)],
    out = id % 2;
  const spec = cars[trafficModel(slot)];
  const approach = [19390, 0, 56872, 0, 56575, 0, -228273][id];
  const dest = [0, 0, 0, 1, 0, 3, 0, 2][id];
  const lane = out
    ? gregorioRoute(net, entries[(dest + 4) % 5], exits[dest])
    : undefined;
  if (lane) {
    lane.index = lane.starts.findLastIndex((d) => d <= lane.leave);
  }
  const edge = lane ? lane.edges[lane.index].edge : approach;
  const t = lane
    ? (lane.leave - lane.starts[lane.index]) / lane.edges[lane.index].length
    : id === 6
      ? 67 / net.len(edge)
      : 1 - 28 / net.len(edge);
  const a = {
    ...(lane ? lane.edges[lane.index].position(t) : net.point(edge, t, true)),
    t,
    edge,
    lane,
    slot,
    next: 0,
    v: out ? 3.9 : 6.5,
    indicator: 0,
    braking: false,
    target: 0.93,
    wait: 0,
    done: false,
  };
  tr.agents.push(a);
  let clear = Infinity,
    margin = Infinity,
    stopped = false,
    past = false,
    finished = false;
  tr.school.tick(delay - [3, 10, 7, 4, 4, 11, 6, 6][id], observer, [], []);
  for (let n = 0; n < 45 * 30; n++) {
    const time = n / 30;
    tr.school.tick(time, observer, tr.agents, []);
    const person = tr.school.walkers.find((p) => p.crossingNode === row.node);
    const u = frame(a, row.axis).u * (id === 7 ? -1 : 1);
    if (person) {
      clear = Math.min(
        clear,
        hullDistance(a, spec, person, { length: 0.58, width: 0.58 }),
      );
      if (person.progress === 1) finished = true;
      if (u < 0 && a.v < 0.05 && a.braking) {
        margin = Math.min(margin, -u - spec.length / 2 - row.setback);
        stopped = true;
      }
    }
    if (u > 6) {
      past = true;
      tr.agents = [];
    }
    if (past && finished) break;
    tr.tick(1 / 30, time, observer);
  }
  assert.ok(
    past && finished && clear > 0.5 && margin > 0.05,
    JSON.stringify({
      id,
      slot,
      delay,
      wet,
      past,
      finished,
      stopped,
      clear,
      margin,
      x: a.x,
      z: a.z,
      edge: a.edge,
    }),
  );
  return { margin, clear, stopped };
}
for (let id = 0; id < 8; id++) {
  const tests = [];
  for (const slot of full ? [0, 1, 2, 3, 4, 5, 6, 7] : [5])
    for (const delay of [0, 1, 2, 3, 4, 5, 6])
      for (const wet of [false, true]) tests.push(run(id, slot, delay, wet));
  const count = tests.length,
    stopped = tests.filter((t) => t.stopped).length,
    margin = Math.min(...tests.map((t) => t.margin)),
    clear = Math.min(...tests.map((t) => t.clear));
  console.log({ id, count, stopped, margin, clear });
  assert.ok(stopped > 0);
}
