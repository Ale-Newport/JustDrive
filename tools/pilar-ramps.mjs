// Closed front-axle test. No pedestrians or traffic. Roll onto the
// lowered section at an angle and compare with the same road without
// the kerb. End with the front axle on the upper part of the ramp.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars, advance, vehicle, step } from "../core/vehicle.ts";
import { at, frame } from "../core/light-frame.ts";
import { pilarRamps, pilarWay } from "../core/pilar.ts";
import { offset, sackCurb } from "../core/parking.ts";
import { patchGrip } from "../core/surface.ts";

function roll(r, index, angle, film, control, speed, target) {
  const spec = cars[index],
    edge = net.nearest(r.centre, 12).edge,
    way = net.way(edge)[0];
  assert.ok(pilarWay(way));
  const yaw = r.centre.yaw + (r.side * Math.PI) / 2 + angle;
  const front = (1 - spec.staticFront) * spec.base;
  const start = { ...at(0, r.side * r.lip(0), r.centre), yaw };
  const car = vehicle(index, at(-front - 0.64, 0, start));
  car.gear = 0;
  car.selected = true;
  car.v = speed;
  for (const t of car.tyres) t.omega = car.v / spec.wheel;
  const input = { gas: 0, brake: 0, hand: false, clutch: 1, steer: 0 };
  let roll = 0,
    pitch = 0,
    rise = 0,
    split = 0,
    slope = 0,
    maxDelta = 0,
    minLoad = Infinity;
  const mixed = [0, 0],
    on = [0, 0];
  let last = [0, 0],
    n = 0;
  for (; n < 2 / step; n++) {
    const plane = net.contactPlane(car, edge, spec);
    const patches = plane.patches;
    const distance = frame(offset(car, front, 0), start).u;
    for (let j = 0; j < 2; j++) {
      const p = patches[j],
        share = p.pavingShare ?? 0,
        z = p.rise ?? 0;
      if (share > 0 && share < 1) mixed[j]++;
      if (share === 1) {
        on[j]++;
        assert.ok(Math.abs(patchGrip(p, !!film) - (film ? 0.49 : 0.82)) < 1e-6);
      }
      rise = Math.max(rise, z);
      slope = Math.max(slope, Math.abs(p.grade ?? 0));
      maxDelta = Math.max(maxDelta, Math.abs(z - last[j]));
      last[j] = z;
    }
    split = Math.max(
      split,
      Math.abs((patches[0].pavingShare ?? 0) - (patches[1].pavingShare ?? 0)),
    );
    if (control)
      for (const p of patches)
        if (p.rise) {
          p.height -= p.rise;
          delete p.rise;
          delete p.pavingShare;
          delete p.grade;
          delete p.bank;
          p.material = (p.paintShare ?? 0) >= 0.5 ? "paint" : "asphalt";
        }
    if (!control && sackCurb(car, way))
      throw Error(
        JSON.stringify({
          index,
          angle,
          film,
          node: r.walk.node,
          side: r.side,
          distance,
          hit: sackCurb(car, way),
        }),
      );
    advance(car, input, plane, !!film, false, false, undefined, film);
    for (const t of car.tyres) minLoad = Math.min(minLoad, t.load);
    pitch = Math.max(pitch, Math.abs(car.bodyPitch));
    roll = Math.max(roll, Math.abs(car.bodyRoll));
    if (distance >= target) break;
  }
  return {
    n,
    mixed,
    on,
    v: car.v,
    roll,
    pitch,
    split,
    rise,
    slope,
    minLoad,
    maxDelta,
  };
}
// In neutral, one west approach is steep enough to roll back before
// reaching 1.5 m. The asphalt-only run at the same speed gets there.
const west = pilarRamps.find(
  (r) => r.walk.node === 12047756771 && r.side === 1,
);
const coast = roll(west, 0, -0.16, 0, false, 2.3, 1.5);
const flatCoast = roll(west, 0, -0.16, 0, true, 2.3, 1.5);
assert.ok(
  coast.n === 2 / step &&
    coast.v < 0 &&
    flatCoast.n < 2 / step &&
    flatCoast.v > 0,
);
console.log({ rollback: coast.v, control: flatCoast.v });
for (const [speed, target] of [
  [2.3, 0.88],
  [2.86, 1.5],
])
  for (const film of [0, 3]) {
    const stats = {
      film,
      speed,
      target,
      runs: 0,
      n: 0,
      roll: 0,
      pitch: 0,
      rise: 0,
      slope: 0,
      maxDelta: 0,
      minLoad: Infinity,
      minMixed: Infinity,
      minSplit: 1,
      loss: [Infinity, -Infinity],
    };
    for (const r of pilarRamps)
      for (const angle of [-0.16, 0.16])
        for (let i = 0; i < cars.length; i++) {
          const a = roll(r, i, angle, film, false, speed, target),
            flat = roll(r, i, angle, film, true, speed, target);
          const loss = flat.v - a.v;
          assert.ok(
            a.n < 2 / step &&
              a.v > 0 &&
              a.mixed.every((n) => n > 1) &&
              a.on.every((n) => n > 1) &&
              a.rise > (target > 1 ? 0.128 : 0.09) &&
              a.maxDelta < speed * step * 0.2 &&
              a.slope < 0.18 &&
              a.minLoad > 0 &&
              a.split > 0.85 &&
              a.roll > 0.0001 &&
              a.pitch > 0.001 &&
              loss > 0,
            JSON.stringify({
              node: r.walk.node,
              side: r.side,
              angle,
              i,
              a,
              flat,
            }),
          );
          stats.runs++;
          stats.n += a.n + 1;
          for (const k of ["roll", "pitch", "rise", "slope", "maxDelta"])
            stats[k] = Math.max(stats[k], a[k]);
          stats.minLoad = Math.min(stats.minLoad, a.minLoad);
          stats.minMixed = Math.min(stats.minMixed, ...a.mixed);
          stats.minSplit = Math.min(stats.minSplit, a.split);
          stats.loss = [
            Math.min(stats.loss[0], loss),
            Math.max(stats.loss[1], loss),
          ];
        }
    console.log(stats);
  }
