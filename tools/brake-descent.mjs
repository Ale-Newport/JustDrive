import { cars, vehicle, advance, step } from "../core/vehicle.ts";
import assert from "node:assert/strict";
const results = [];
for (let index = 0; index < cars.length; index++) {
  let peak = 20,
    press = 0,
    applied = 0;
  let c = vehicle(index, { x: 0, z: 0, yaw: 0 });
  c.v = 60 / 3.6;
  c.gear = 0;
  for (let n = 0; n < 600 * 120; n++) {
    const pedal = Math.min(1, Math.max(0, 0.14 + 0.65 * (c.v - 60 / 3.6)));
    advance(
      c,
      { brake: pedal, clutch: 1, gas: 0, steer: 0, hand: false },
      -0.22,
      false,
      false,
      false,
    );
    peak = Math.max(peak, ...c.tyres.map((x) => x.brakeTemp));
    press = Math.max(press, c.pressure);
    applied += step * c.pressure;
    assert.ok(Number.isFinite(c.v) && Math.abs(c.v - 60 / 3.6) < 1);
  }
  const end = c.tyres.map((w) => +w.brakeTemp.toFixed(1));
  assert.ok(peak > 210 && peak < 600);
  for (let i = 0; i < 120 * 180; i++)
    advance(c, { brake: 0, clutch: 1, gas: 0, steer: 0, hand: false }, 0);
  assert.ok(c.tyres.every((t, i) => t.brakeTemp < end[i]));
  results.push([
    index,
    end.join(","),
    +peak.toFixed(2),
    +press.toFixed(4),
    +(applied / 600).toFixed(4),
    +c.tyres[0].brakeTemp.toFixed(1),
  ]);
}
console.log(results);
