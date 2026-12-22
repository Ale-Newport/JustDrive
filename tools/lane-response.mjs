import { vehicle, advance, step, cars } from "../core/vehicle.ts";
import assert from "node:assert/strict";
// Smooth reversal in a level, empty virtual test area. No target lane or
// trajectory constraint. Start with rolling wheels and disengaged driveline.
function reversal(index, wet, side) {
  const m = cars[index],
    c = vehicle(index, { x: 0, z: 0, yaw: 0 });
  c.v = 50 / 3.6;
  c.gear = 0;
  for (const tyre of c.tyres) tyre.omega = c.v / m.wheel;
  let min = Infinity,
    peak = 0,
    transient = 0,
    roll = 0,
    delay = 0,
    zero;
  let returnAt = 0;
  for (let n = 0; n < 6 / step; n++) {
    const t = n * step;
    const steer =
      side *
      (t > 0.5 && t < 2.9
        ? 0.245 * Math.sin((2 * Math.PI * (t - 0.5)) / 2.4)
        : 0);
    advance(
      c,
      { gas: 0, brake: 0, hand: false, clutch: 1, steer },
      0,
      wet,
      false,
    );
    const loads = c.tyres.map((w) => w.load);
    const normal = loads.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(normal - m.mass * 9.81) < 1e-5);
    min = Math.min(min, ...loads);
    peak = Math.max(peak, Math.abs(c.ay));
    transient = Math.max(transient, Math.abs(c.transferredAcceleration));
    roll = Math.max(roll, Math.abs(c.roll));
    if (t > 1.7 && t < 2.9 && c.ay * side < 0) {
      zero ??= t;
      if (c.transferredAcceleration * side < 0 && !returnAt) {
        returnAt = t;
        delay = 1000 * (t - zero);
      }
    }
  }
  assert.ok(min > 0 && returnAt > 1.7 && Number.isFinite(c.z));
  assert.ok(Math.abs(c.transferredAcceleration) < 0.015);
  return {
    peak,
    transient,
    roll: (roll * 180) / Math.PI,
    min,
    delay,
    z: side * c.z,
  };
}
const rows = [];
for (let i = 0; i < cars.length; i++)
  for (const wet of [false, true]) {
    const a = reversal(i, wet, 1),
      b = reversal(i, wet, -1);
    const result = { index: i, wet };
    for (const k in a) {
      assert.ok(
        Math.abs(a[k] - b[k]) < 0.00001,
        k + " " + a[k] + " vs " + b[k],
      );
      result[k] = +a[k].toFixed(3);
    }
    rows.push(result);
  }
console.table(rows);
for (const k of ["peak", "transient", "roll", "min", "delay", "z"]) {
  const v = rows.map((r) => r[k]);
  console.log(k, Math.min(...v), Math.max(...v));
}
