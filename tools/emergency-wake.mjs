// node --import tsx tools/emergency-wake.mjs
// Same map and contact model as the game. Compare the 10 Hz incident
// to the actual 30 Hz strips and an independent 120 Hz reference.
import assert from "node:assert/strict";
import { net } from "../tests/network-fixture.ts";
import { cars, advance, step, vehicle } from "../core/vehicle.ts";
import { bodyCenter } from "../core/contact.ts";
import { at } from "../core/light-frame.ts";
import { WheelWake } from "../core/wheel-wake.ts";
import { ReplayWake } from "../apps/web/replay-wake.ts";
const round = (x) => Number(x.toFixed(5));
function stats(v) {
  assert.ok(v.length);
  v.sort((a, b) => a - b);
  return {
    samples: v.length,
    mean: round(v.reduce((a, b) => a + b) / v.length),
    p95: round(v[Math.ceil(0.95 * v.length) - 1]),
    max: round(v.at(-1)),
  };
}
function pass(start, t, index, mm, diffs) {
  const spec = cars[index],
    c = vehicle(index, net.point(start, t, true));
  c.v = 50 / 3.6;
  c.gear = 0;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  const live = new WheelWake(),
    full = new WheelWake();
  const incident = {
    edge: start,
    time: 3.2,
    kind: "belt",
    note: "",
    grade: "L",
    frames: [],
  };
  const replay = new ReplayWake(net, incident);
  let edge = start,
    atBrake,
    initial,
    abs = 0,
    stop,
    frames = 0;
  const roadName = net.way(edge)[1],
    touched = new Set();
  for (let i = 0; i < 1200; i++) {
    const time = i * step;
    const input = {
      steer: 0,
      clutch: 1,
      brake: i >= 384 ? 1 : 0,
      gas: 0,
      hand: false,
    };
    if (i === 384) {
      atBrake = c.dist;
      initial = c.v * 3.6;
    }
    if (i % 4 === 0) {
      const near = net.nearest(c, 14, false, edge);
      assert.ok(near.edge && near.d < 3.0);
      assert.equal(net.way(near.edge)[1], roadName);
      edge = near.edge;
      touched.add(edge);
    }
    const road = net.contactPlane(c, edge, spec);
    if (mm) {
      live.step(net, c, edge, road, time, i % 4 ? undefined : []);
      full.step(net, c, edge, road, time, []);
      if (!(i % 12)) {
        incident.frames.push({
          time,
          car: structuredClone(c),
          actors: [],
          controls: {
            input,
            edge,
            turn: 0,
            lights: true,
            high: false,
            fog: false,
            wiper: true,
            belt: true,
          },
        });
        replay.show(frames++);
        const origin = bodyCenter(c, spec);
        if (i >= 384)
          for (const side of [-0.5, 0.5])
            for (let j = 0; j <= 16; j++)
              for (const band of [-0.6, -0.3, 0, 0.3, 0.6]) {
                const p = at(
                  -spec.base * 0.5 - 0.3 - j * 0.25,
                  spec.track * side + spec.tread * band,
                  origin,
                );
                const h = net.roadHeight(p, edge);
                const a = replay.film.sample(p.x, p.z, h),
                  b = live.sample(p.x, p.z, h),
                  d = full.sample(p.x, p.z, h);
                if (!Math.max(a, b, d)) continue;
                diffs[0].push(Math.abs(a - b) * 100);
                diffs[1].push(Math.abs(a - d) * 100);
              }
      }
    }
    advance(
      c,
      input,
      road,
      !!mm,
      true,
      false,
      undefined,
      mm,
      undefined,
      mm ? live : undefined,
    );
    if (c.abs && i >= 384) abs++;
    if (i >= 384 && Math.abs(c.v) < 0.02 && Math.abs(c.side) < 0.02) {
      stop ??= i;
      if (i - stop >= 24) break;
    } else stop = undefined;
  }
  assert.ok(stop !== undefined && c.dist > atBrake && Math.abs(c.v) < 0.02);
  return {
    index,
    car: spec.name,
    mm,
    edges: [...touched],
    kmhAtBrake: round(initial),
    distanceM: round(c.dist - atBrake),
    seconds: round((stop - 383) * step),
    absSteps: abs,
    totalM: round(c.dist),
  };
}
const result = [];
for (const [start, t] of [
  [20018, 0.19],
  [19417, 0.65],
]) {
  const diffs = [[], []],
    trials = [];
  for (const index of cars.keys())
    for (const mm of [0, 3]) trials.push(pass(start, t, index, mm, diffs));
  for (let i = 0; i < trials.length; i += 2) {
    assert.ok(trials[i].distanceM < trials[i + 1].distanceM);
    assert.ok(trials[i + 1].absSteps > 0);
  }
  for (const diff of diffs) {
    const { samples, mean, p95, max } = stats(diff);
    assert.ok(
      samples > 45000 && mean < 0.08 && p95 < 0.3 && max < 1,
      JSON.stringify({ start, samples, mean, p95, max }),
    );
  }
  result.push({
    start,
    t,
    street: net.way(start)[1],
    trials,
    replay10vsLive30pp: stats(diffs[0]),
    replay10vsFull120pp: stats(diffs[1]),
  });
}
console.log(JSON.stringify(result, null, 2));
