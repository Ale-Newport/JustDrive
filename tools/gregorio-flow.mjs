// node --import tsx tools/gregorio-flow.mjs [--full]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { gregorioPosition, gregorioPoint } from "../core/gregorio.ts";
import {
  gregorioRoute,
  gregorioEntries as entries,
  gregorioExits as exits,
  gregorioTravel,
  onGregorio,
} from "../core/gregorio-lanes.ts";
const full = process.argv.includes("--full");
const observer = { ...gregorioPoint(0, 0), yaw: 0, index: 0, v: 0 };
const size = (a) => cars[trafficModel(a.slot)];
function arrival(i, j, slot) {
  const edge = entries[i],
    lane = gregorioRoute(net, edge, exits[j]);
  const t = i === 2 ? 92 / lane.edges[0].length : 0;
  return {
    ...lane.edges[0].position(t),
    t,
    edge,
    lane,
    slot,
    next: 0,
    v: 3.3,
    indicator: 0,
    braking: false,
    target: 0.93,
    wait: 0,
    done: false,
  };
}
function blocked(i, wet) {
  const tr = new Traffic(net, 0, 85, wet);
  const a = arrival(i, i, 5),
    player = { ...gregorioPosition(a.lane.merge + 0.31), index: 0, v: 0 };
  tr.agents.push(a);
  let rest = 0,
    margin = Infinity,
    peak = 0;
  for (let n = 0; n < 4200 && a.lane; n++) {
    const before = a.v;
    tr.tick(1 / 30, n / 30, n < 450 ? player : observer);
    peak = Math.max(peak, (before - a.v) * 30);
    if (a.lane && n < 450) {
      margin = Math.min(
        margin,
        a.lane.bar - gregorioTravel(a.lane, a.t) - size(a).length / 2,
      );
      if (a.v < 0.01 && a.braking) rest++;
    }
  }
  const state = { i, wet, rest, margin, peak, edge: a.edge, t: a.t };
  assert.ok(
    !a.lane && rest > 100 && margin > 0.2 && margin < 1.6,
    JSON.stringify(state),
  );
  console.log(state);
}
function encounter(i, j, k, l, delay, wet, flip) {
  const tr = new Traffic(net, 0, 85, wet);
  const a = arrival(i, j, 5),
    b = arrival(k, l, 6);
  const info = (c) => [c.edge, c.t, c.v, c.x, c.z];
  const fail = () =>
    JSON.stringify({ i, j, k, l, delay, wet, flip, a: info(a), b: info(b) });
  let signal = 0,
    min = Infinity,
    held = false;
  for (let n = 0; n < 4200; n++) {
    if (n === Math.max(0, -delay * 30)) tr.agents.push(a);
    if (n === Math.max(0, delay * 30)) tr.agents.push(b);
    if (tr.agents.length === 2 && tr.agents[0] !== (flip ? a : b))
      tr.agents.reverse();
    tr.tick(1 / 30, n / 30, observer);
    if (tr.agents.length === 2) {
      min = Math.min(min, hullDistance(a, size(a), b, size(b)));
      if (min < 0.1) throw Error("Contacto " + fail());
    }
    for (const car of tr.agents) {
      if (car.indicator === 1) signal |= car === a ? 1 : 2;
      if (car.v < 0.05) held = true;
    }
    tr.agents = tr.agents.filter((c) => onGregorio(c.lane));
    if (!a.lane && !b.lane) {
      if (signal !== 3) throw Error("Intermitente " + fail());
      return { seconds: n / 30, min, held };
    }
  }
  throw Error("Bloqueo " + fail());
}
for (const wet of [false, true])
  for (const i of entries.keys()) blocked(i, wet);
let runs = 0,
  minimum = Infinity,
  stops = 0,
  longest = 0,
  closest;
for (const i of entries.keys()) {
  const k = (i + 1) % 5;
  for (const j of full ? exits.keys() : [i])
    for (const l of full ? exits.keys() : [k])
      for (const wet of [true, false])
        for (const flip of full ? [false, true] : [false])
          for (const delay of [0, 5, 9, 13, 17]) {
            const { seconds, min, held } = encounter(
              i,
              j,
              k,
              l,
              delay,
              wet,
              flip,
            );
            if (min < minimum) {
              minimum = min;
              closest = { i, j, k, l, delay, wet, flip };
            }
            longest = Math.max(seconds, longest);
            stops += Number(held);
            runs++;
          }
  console.log({ runs, minimum, closest, stops, longest });
}
assert.ok(minimum > 0.5 && stops > 0);
