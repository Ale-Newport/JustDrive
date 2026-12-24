import { albahacaWalk, albahacaSetback } from "../core/albahaca-norte.ts";
import { frame } from "../core/light-frame.ts";
// node --import tsx tools/profesor-flow.mjs [--full]
// Only the choice of exit and the arrival time are prescribed.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import {
  profesorEntries,
  profesorExits,
  profesorRoute,
  profesorTravel,
  onProfesor,
} from "../core/profesor-lanes.ts";
import { profesorPoint, profesorPosition } from "../core/profesor-road.ts";
const full = process.argv.includes("--full");
const observer = { ...profesorPoint(55, 40), yaw: 0, v: 0, index: 0 };
const size = (a) => cars[trafficModel(a.slot)];
function arrival(i, j, slot) {
  const edge = profesorEntries[i];
  const lane = profesorRoute(net, edge, profesorExits[j]);
  return {
    ...lane.edges[0].position(0),
    edge,
    t: 0,
    next: 0,
    lane,
    slot,
    v: 3.3,
    indicator: 0,
    braking: false,
    target: 0.93,
    wait: 0,
    done: false,
  };
}
function run(i, j, k, l, delay, wet, flip) {
  const tr = new Traffic(net, 0, 85, wet);
  const a = arrival(i, j, 5),
    b = arrival(k, l, 6);
  const state = () => ({ i, j, k, l, delay, wet, flip });
  let min = Infinity,
    signal = 0,
    stopped = false;
  for (let n = 0; n < 30 * 90; n++) {
    if (n === Math.max(0, -delay * 30)) tr.agents.push(a);
    if (n === Math.max(0, delay * 30)) tr.agents.push(b);
    if (tr.agents.length === 2 && tr.agents[0] !== (flip ? a : b))
      tr.agents.reverse();
    tr.tick(1 / 30, n / 30, observer);
    if (tr.agents.length === 2) {
      const gap = hullDistance(a, size(a), b, size(b));
      min = Math.min(min, gap);
      if (!gap)
        throw Error(
          JSON.stringify({
            ...state(),
            n,
            a: [a.edge, a.t, a.v],
            b: [b.edge, b.t, b.v],
          }),
        );
    }
    for (const driver of tr.agents) {
      if (driver.indicator === 1) signal |= driver === a ? 1 : 2;
      if (driver.v < 0.05) stopped = true;
    }
    tr.agents = tr.agents.filter((d) => onProfesor(d.lane));
    if (!a.lane && !b.lane) {
      assert.equal(signal, 3);
      return { min, seconds: n / 30, stopped };
    }
  }
  throw Error(
    "Espera sin resolver " +
      JSON.stringify({
        ...state(),
        a: [a.edge, a.t, a.v, a.x, a.z],
        b: [b.edge, b.t, b.v, b.x, b.z],
      }),
  );
}
function priority(i, wet) {
  const tr = new Traffic(net, 0, 85, wet);
  const car = arrival(i, i, 5);
  const blocker = {
    ...profesorPosition(car.lane.merge + 0.31),
    v: 0,
    index: 0,
  };
  tr.agents.push(car);
  let rest = 0,
    margin = Infinity,
    peak = 0;
  for (let n = 0; n < 80 * 30; n++) {
    const before = car.v;
    tr.tick(1 / 30, n / 30, n < 450 ? blocker : observer);
    peak = Math.max(peak, (before - car.v) * 30);
    if (!onProfesor(car.lane)) break;
    if (n < 450) {
      margin = Math.min(
        margin,
        car.lane.bar - profesorTravel(car.lane, car.t) - size(car).length * 0.5,
      );
      if (car.v < 0.01 && car.braking) rest++;
    }
  }
  assert.ok(
    rest > 100 && margin > 0.2 && margin < 1.6 && !car.lane,
    JSON.stringify({ i, wet, rest, margin, peak }),
  );
  return { i, wet, rest, margin, peak };
}
for (const wet of [false, true])
  for (const i of [0, 1, 2]) console.log(priority(i, wet));
let runs = 0,
  stopped = 0,
  seconds = 0,
  minimum = Infinity,
  closest;
for (const i of [0, 1, 2])
  for (const k of [0, 1, 2]) {
    if (k <= i) continue;
    for (const j of [0, 1, 2])
      for (const l of [0, 1, 2])
        for (const wet of [false, true])
          for (const flip of full ? [false, true] : [false])
            for (const delay of full
              ? [-18, -15, -12, -9, -6, -3, 0, 3, 6, 9, 12, 15, 18]
              : [-5, 0, 5]) {
              const r = run(i, j, k, l, delay, wet, flip);
              if (r.min < minimum) {
                minimum = r.min;
                closest = { i, j, k, l, delay, wet, flip };
              }
              seconds = Math.max(seconds, r.seconds);
              stopped += Number(r.stopped);
              runs++;
            }
    console.log({ runs, stopped, minimum, closest, seconds });
  }
assert.ok(minimum > 0.6);

function crossing(inbound, wet, speed, delay, slot) {
  const tr = new Traffic(net, 0, 85, wet);
  const a = inbound
    ? {
        ...arrival(2, 0, slot),
        ...net.point(30839, 0, true),
        lane: undefined,
        edge: 30839,
        v: speed,
      }
    : arrival(0, 2, slot);
  tr.agents.push(a);
  const edge = inbound ? 30840 : -30841;
  let clear = Infinity,
    margin = Infinity,
    finished = false,
    stopped = false,
    past = false,
    request = false;
  const foot = { length: 0.58, width: 0.58 };
  for (let j = 0; j < 68 * 30; j++) {
    const t = j / 30;
    if (!j) tr.school.tick(delay - 5, observer, [], []);
    tr.school.tick(t, observer, tr.agents, []);
    const person = tr.school.walkers.find(
      (p) => p.crossingNode === albahacaWalk.node,
    );
    if (person) {
      request = true;
      clear = Math.min(clear, hullDistance(a, size(a), person, foot));
      if (person.progress === 1) finished = true;
      if (a.edge === edge && a.v < 0.05 && a.braking) {
        const { u } = frame(a, albahacaWalk.axis);
        margin = Math.min(
          margin,
          (inbound ? -1 : 1) * (u + 0.24) -
            size(a).length / 2 -
            albahacaSetback(edge),
        );
        stopped = true;
      }
    }
    tr.tick(1 / 30, t, observer);
    if (inbound ? a.edge === 30841 : a.edge === -30840) past = true;
    if (finished && past) break;
  }
  assert.ok(
    request && finished && past && clear > 0.22 && (!stopped || margin > 0.15),
    JSON.stringify({
      inbound,
      wet,
      speed,
      delay,
      slot,
      finished,
      past,
      request,
      clear,
      margin,
      stopped,
      edge: a.edge,
      v: a.v,
    }),
  );
  return { stopped, clear, margin };
}
const walks = [];
for (const inbound of [true, false])
  for (const wet of [true, false])
    for (const v of inbound ? [3.5, 6.5] : [3.3])
      for (const slot of full ? [0, 1, 2, 3, 4, 5, 6, 7] : [5])
        for (const delay of inbound ? [0, 2, 5, 7] : [23, 26, 28, 30, 32, 34]) {
          walks.push(crossing(inbound, wet, v, delay, slot));
        }
console.log({
  walks: walks.length,
  stopped: walks.filter((w) => w.stopped).length,
  margin: Math.min(...walks.map((w) => w.margin)),
  clear: Math.min(...walks.map((w) => w.clear)),
});
assert.ok(walks.some((w) => w.stopped));
