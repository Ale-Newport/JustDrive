import test from "node:test";
import assert from "node:assert/strict";
import { PhysicsClock } from "../apps/web/physics-clock.ts";
import { step } from "../core/vehicle.ts";

test("Reloj de conducción · la cuantización de décimas de milisegundo conserva la cadencia y cada paso completo", () => {
  for (const hz of [30, 60, 120]) {
    for (const phase of [0, 0.001, 0.031, 0.067, 0.099]) {
      const clock = new PhysicsClock(step);
      let last = 0,
        count = 0;
      for (let j = 1; j <= hz * 60; j++) {
        const ms = Math.floor(((j * 1000) / hz + phase) * 10) / 10;
        const n = clock.take((ms - last) / 1000);
        if (j > 2) assert.equal(n, 120 / hz);
        count += n;
        assert.ok(count * step <= ms / 1000 + 1e-10);
        assert.equal(clock.take(0), 0);
        last = ms;
      }
      assert.ok(count === 7199 || count === 7200);
      assert.equal(count + clock.take(0.0255), 7203);
    }
  }
});

test("Reloj de conducción · a distintas frecuencias y con pausas no adelanta el vehículo ni acumula deriva", () => {
  for (const hz of [
    24, 30, 50, 59.94, 60, 75, 90, 100, 119.88, 120, 144, 165, 240,
  ]) {
    const clock = new PhysicsClock(step);
    let elapsed = 0,
      steps = 0;
    for (let i = 0; i < 32000; i++) {
      const dt =
        i % 375 === 0
          ? 0.18
          : i % 121 === 0
            ? 0.033
            : 1 / hz + 0.00036 * Math.sin(i * 0.281);
      elapsed += dt;
      const n = clock.take(dt);
      assert.ok(Number.isInteger(n) && n >= 0);
      steps += n;
      const lag = elapsed - steps * step;
      assert.ok(lag >= -1e-8 && lag < step + 0.002251);
      if (i % 71 === 0) assert.equal(clock.take(-0.01), 0);
    }
  }
});

test("Reloj de conducción · amortigua las parejas largas y cortas de 120 Hz sin recortar el tiempo", () => {
  const clock = new PhysicsClock(step);
  let count = 0;
  // Summed over the triple, these are exactly 25 ms.
  for (let i = 0; i < 2000; i++) {
    for (const dt of [0.0063, 0.0104, 0.0083]) {
      const ticks = clock.take(dt);
      assert.equal(ticks, count === 0 && i === 0 && dt === 0.0063 ? 0 : 1);
      count += ticks;
    }
  }
  assert.equal(count, 5999);
  assert.equal(count + clock.take(0.0255), 6003);
});

test("Reloj de conducción · recupera el paso pendiente tras una parada larga sin cambiar la física", () => {
  const clock = new PhysicsClock(step);
  assert.equal(clock.take(0.0083), 0);
  assert.equal(clock.take(0.0084), 1);
  assert.equal(clock.take(0.0083), 1);
  assert.equal(clock.take(0), 0);
  assert.equal(clock.take(0.18), 22);
  assert.equal(clock.take(0.005), 1);
});
