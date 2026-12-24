import assert from "node:assert/strict";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";

import { windSite, WindLesson } from "../core/wind-lesson.ts";
import { net, loadShelter } from "./load-network.mjs";

const neutral = { gas: 0, brake: 0, clutch: 1, hand: false, steer: 0 };
// Straight level road, coasting in neutral. Report after 2 seconds
// at a starting 16 m/s, without driver correction.
function test(index, x, z) {
  const c = vehicle(index, { x: 0, z: 0, yaw: 0 });
  c.gear = 0;
  c.v = 16;
  for (let i = 0; i < 240; i++)
    advance(c, neutral, 0, false, false, false, { x, z });
  const [a, b, d, e] = c.tyres.map((w) => w.load);
  return {
    speed: c.v * 3.6,
    z: c.z,
    heading: (c.yaw * 180) / Math.PI,
    shift: b + e - a - d,
  };
}
const rows = cars.map(({ name }, index) => {
  const front = test(index, -12, 0),
    calm = test(index, 0, 0),
    tail = test(index, 12, 0),
    lateral = test(index, 0, 16);
  assert.ok(
    front.speed < calm.speed &&
      calm.speed < tail.speed &&
      lateral.z > 0.05 &&
      lateral.shift > 0,
  );
  return {
    name,
    head: front.speed,
    calm: calm.speed,
    tail: tail.speed,
    drift: lateral.z,
    heading: lateral.heading,
    shift: lateral.shift,
  };
});
console.table(
  rows.map((r) =>
    Object.fromEntries(
      Object.entries(r).map(([k, v]) => [
        k,
        typeof v === "number" ? +v.toFixed(3) : v,
      ]),
    ),
  ),
);
const start = windSite(net),
  shelter = loadShelter();
assert.ok(start);
for (const mode of [3, 4])
  for (const wet of [false, true])
    for (const correct of [false, true]) {
      const c = vehicle(0, net.point(start.edge, start.t, true)),
        u = { ...neutral, clutch: 0 },
        l = new WindLesson();
      for (let i = 1; i <= 26 / step; i++) {
        const t = i * step;
        l.drive(c, u, t);
        if (!correct) u.steer = 0;
        const w = shelter.bodyWind(
          mode,
          42,
          t,
          c,
          start.edge,
          cars[c.index].length,
        );
        advance(
          c,
          u,
          net.contactPlane(c, start.edge, cars[0]),
          wet,
          false,
          false,
          w,
        );
        l.check(c, w, false);
        if (l.attempt.error || l.attempt.done) {
          console.log(mode, wet, correct, t, l.attempt);
          break;
        }
      }
      assert.equal(l.attempt.done, correct);
      if (!correct) assert.match(l.attempt.error, /carril/);
    }
