import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  vehicle,
  cars,
  step,
  shift,
  restoreVehicle,
  type Input,
} from "../core/vehicle.ts";
import { hillAssistEnabled } from "../core/hill-assist.ts";

const rest: Input = {
  gas: 0,
  clutch: 1,
  steer: 0,
  brake: 0,
  hand: false,
  hillAssist: true,
};
const pose = { x: 0, z: 0, yaw: 0 };
function stop(index: number, direction: number, slope: number, brake = 0.56) {
  const c = vehicle(index, pose, 6);
  assert.ok(shift(c, direction, 1, true));
  c.pressure = brake;
  for (let i = 0; i < 60; i++)
    advance(c, { ...rest, brake }, slope, true, direction !== 2);
  return c;
}

test("Ayuda de pendiente · elección explícita fuera de la academia y el examen", () => {
  for (const mode of [0, 1, 2, 3, 4, 5]) {
    assert.equal(hillAssistEnabled({ mode }), false);
    assert.equal(hillAssistEnabled({ mode, hillAssist: false }), false);
    assert.equal(
      hillAssistEnabled({ mode, hillAssist: true }),
      [0, 1, 4].includes(mode),
    );
  }
});

test("Ayuda de pendiente · los doce coches conservan la presión y la sueltan al alcanzar par en ambos sentidos", (t) => {
  let earliest = Infinity,
    latest = 0,
    maximum = 0,
    before = 0;
  for (const [index] of cars.entries())
    for (const direction of [1, -1]) {
      const slope = direction * 0.16;
      const c = stop(index, direction, slope);
      const previous = c.pressure,
        start = c.x;
      assert.equal(c.v, 0);
      const control = restoreVehicle(c);
      for (let i = 0; i < 78; i++) {
        advance(c, rest, slope, true, true);
        advance(control, { ...rest, hillAssist: false }, slope, true, true);
        assert.equal(c.v, 0);
        assert.ok(c.hillHolding);
        assert.equal(c.pressure, previous);
        assert.equal(c.brakeStroke, 0);
      }
      before = Math.max(before, (start - control.x) * direction);
      assert.ok(
        (control.x - start) * direction < 0,
        "control " + index + ": " + direction,
      );
      const restored = restoreVehicle(c);
      let at = -1;
      for (let i = 0; i < 100; i++) {
        const u = { ...rest, gas: 0.68 };
        advance(c, u, slope, true, true);
        advance(restored, u, slope, true, true);
        if (!c.hillHolding && at < 0) at = i;
        maximum = Math.max(maximum, (start - c.x) * direction);
      }
      assert.deepEqual(restored, c);
      assert.ok(at >= 0 && at < 70);
      earliest = Math.min(at, earliest);
      latest = Math.max(at, latest);
      assert.ok(c.v * direction > 0.1);
    }
  assert.equal(maximum, 0);
  t.diagnostic(JSON.stringify({ earliest, latest, maximum, before }));
});

test("Ayuda de pendiente · la retención termina al cumplir 1,5 s y no se rearma por presión residual", () => {
  const c = stop(1, 1, 0.12);
  for (let i = 0; i < 1.5 / step; i++) {
    advance(c, rest, 0.12, true, true);
    assert.ok(c.hillHolding);
    assert.equal(c.v, 0);
  }
  assert.equal(c.hillTime, 0);
  for (let i = 0; i < 60; i++) {
    advance(c, rest, 0.12, true, true);
    assert.equal(c.hillHolding, false);
  }
  assert.ok(c.v < 0 && c.pressure < 1e-5);
});

test("Ayuda de pendiente · sin subida, sin pedal o sin primera ni R la válvula queda abierta", () => {
  for (const [direction, slope] of [
    [1, -0.12],
    [-1, 0.12],
    [1, 0.023],
    [-1, -0.022],
    [0, 0.09],
    [2, 0.09],
  ]) {
    const c = stop(1, direction, slope);
    advance(c, rest, slope);
    assert.ok(!c.hillHolding && c.pressure < 0.56);
  }
  const car = vehicle(1, pose);
  car.gear = 1;
  advance(car, rest, 0.12);
  assert.ok(car.v < 0 && !car.hillHolding);
  for (const action of ["neutral", "off", "hand", "disable", "move", "park"]) {
    const c = stop(1, 1, 0.12);
    advance(c, rest, 0.12);
    assert.ok(c.hillHolding);
    if (action === "neutral") c.gear = 0;
    if (action === "off") c.on = false;
    if (action === "move") c.v = 0.01;
    if (action === "park") c.park = true;
    advance(
      c,
      { ...rest, hillAssist: action !== "disable", hand: action === "hand" },
      0.12,
    );
    assert.equal(c.hillTime, 0);
    assert.ok(!c.hillHolding && c.pressure < 0.56);
  }
});

test("Ayuda de pendiente · sin adherencia suficiente el vehículo puede deslizar", () => {
  const c = stop(1, 1, 0.21);
  const patches = c.tyres.map(() => ({ height: 0, material: "mud" as const }));
  advance(
    c,
    rest,
    { grade: 0.21, bank: 0, twist: 0, patches },
    true,
    true,
    true,
  );
  assert.ok(c.hillHolding);
  assert.ok(c.v < 0);
});

test("Ayuda de pendiente · embrague real del manual y pie levantado de forma gradual", () => {
  const c = vehicle(1, pose);
  shift(c, 1, 1);
  c.pressure = 0.54;
  for (let i = 0; i < 60; i++) advance(c, { ...rest, brake: 0.54 }, 0.09);
  for (let i = 0; i < 28; i++)
    advance(c, { ...rest, brake: Math.max(0, 0.54 - (i + 1) * 0.04) }, 0.09);
  assert.ok(c.hillHolding && c.v === 0);
  for (let i = 0; i < 28; i++) advance(c, { ...rest, gas: 0.34 }, 0.09);
  assert.ok(c.hillHolding && c.v === 0);
  const released = restoreVehicle(c);
  for (let i = 0; i < 90; i++) {
    advance(
      c,
      { ...rest, gas: 0.42, clutch: Math.max(0.54, 1 - i / 110) },
      0.09,
    );
    advance(released, { ...rest, gas: 0.42, clutch: 1 - i / 110 }, 0.09);
  }
  assert.ok(!c.hillHolding && c.on && c.v > 0);
  assert.ok(!released.hillHolding && !released.on);
});
