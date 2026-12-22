import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  restoreVehicle,
  cars,
  vehicle,
  shift,
  type Vehicle,
} from "../core/vehicle.ts";
import { ignition } from "../core/starter.ts";

const p = { x: 0, z: 0, yaw: 0 },
  idle = { gas: 0, steer: 0, brake: 0, clutch: 0, hand: false };

test("La salida en D y R gana velocidad al pisar más el acelerador sin perder el empuje del ralentí", () => {
  let runs = 0;
  for (const [i, s] of cars.entries())
    if (s.auto && !s.ev) {
      for (const gear of [-1, 1])
        for (const grade of [0, 0.05])
          for (const wet of [false, true]) {
            let first = -1,
              last = -1;
            for (const gas of [0, 0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4]) {
              const c = vehicle(i, p);
              shift(c, gear, 0);
              const u = { ...idle, brake: 1 };
              for (let n = 0; n < 480; n++) {
                if (n === 120) {
                  u.gas = gas;
                  u.brake = 0;
                }
                advance(c, u, grade * gear, wet);
                assert.ok(c.converterWatts >= 0 && c.on);
                if (n === 239) {
                  assert.ok(
                    c.v * gear > first,
                    JSON.stringify({ i, gear, grade, gas, first, v: c.v }),
                  );
                  first = c.v * gear;
                }
              }
              assert.ok(
                c.v * gear > last && c.converterJoules > 0,
                JSON.stringify({ i, gear, grade, gas, last, v: c.v }),
              );
              last = c.v * gear;
              runs++;
            }
          }
    }
  assert.equal(runs, 320);
});

function hold(c: Vehicle, brake: number, ticks = 120) {
  for (let n = 0; n < ticks; n++)
    advance(c, { ...idle, hand: true, brake }, 0.05);
}
test("Una presión sostenida conserva la ayuda, las sueltas parciales suman y el motor la recupera", () => {
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, p);
    shift(c, 0, 1);
    hold(c, 1);
    ignition(c, s, 1);
    hold(c, 1, 1200);
    assert.equal(c.v, 0);
    assert.equal(c.pressure, 1);
    assert.equal(c.servoReserve, 1);
    hold(c, 0.25);
    hold(c, 1);
    assert.ok(Math.abs(c.servoReserve - (s.ev ? 1 : 0.73)) < 1e-8);
    const copy = restoreVehicle(structuredClone(c));
    for (const brake of [0, 1, 0, 1, 0, 1]) {
      hold(c, brake);
      hold(copy, brake);
      assert.deepEqual(copy, c);
    }
    assert.equal(c.servoReserve, s.ev ? 1 : 0);
    assert.equal(c.pressure, s.ev ? 1 : 0.28);
    ignition(c, s, 1);
    hold(c, 1, 500);
    assert.ok(c.on);
    assert.equal(c.servoReserve, 1);
    assert.equal(c.pressure, 1);
    const { servoReserve, brakeStroke, ...saved } = c;
    assert.equal(restoreVehicle(saved as Vehicle).servoReserve, 1);
  }
});
test("A igual esfuerzo el compacto necesita más recorrido para frenar sin reserva", () => {
  const results = [];
  for (const cycles of [0, 1, 2, 3]) {
    const c = vehicle(0, p);
    shift(c, 0, 0);
    ignition(c, cars[0], 0);
    for (let n = 0; n < cycles; n++) {
      hold(c, 1);
      hold(c, 0);
    }
    c.v = 50 / 3.6;
    for (const wheel of c.tyres) wheel.omega = c.v / cars[0].wheel;
    const u = { ...idle, brake: 0.6 };
    for (let n = 0; n < 12 * 120 && c.v > 0; n++) advance(c, u, 0);
    assert.equal(c.v, 0);
    assert.ok(!results.length || c.dist > results.at(-1)!);
    results.push(c.dist);
  }
  console.log("50 km/h · pedal al 60 % · distancias", results);
});
