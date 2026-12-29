import test from "node:test";
import assert from "node:assert/strict";
import { advance, vehicle, cars, yawInertiaPerMass } from "../core/vehicle.ts";
import { surfaces, type Patch } from "../core/surface.ts";

const free = { steer: 0, hand: false, clutch: 1, brake: 0, gas: 0 };
const asphalt: Patch = { material: "asphalt", height: 0 };
function roll(
  index: number,
  speed: number,
  left: Patch,
  right: Patch,
  steer = 0,
  lift = false,
) {
  const c = vehicle(index, { x: 0, z: 0, yaw: 0 });
  c.gear = 0;
  c.v = speed;
  c.wheel = steer;
  for (const t of c.tyres) {
    t.omega = speed / cars[index].wheel;
    if (lift) t.hub = t.sprung = 0.1;
  }
  advance(c, free, {
    grade: 0,
    bank: 0,
    twist: 0,
    patches: [left, right, left, right],
  });
  return c;
}
function close(a: number, b: number) {
  assert.ok(Math.abs(a - b) < 1e-8, a + " ≠ " + b);
}
test("Rodadura libre · la resistencia de un lateral produce el par correspondiente a la carga y al ancho de vía", () => {
  for (const [i, s] of cars.entries())
    for (const speed of [10, -10]) {
      const base = roll(i, speed, asphalt, asphalt);
      close(base.spin, 0);
      for (const material of ["paving", "gravel"] as const)
        for (const share of [0.03, 0.5, 0.89, 1]) {
          const strip = { material, height: 0, [material + "Share"]: share };
          const l = roll(i, speed, strip, asphalt),
            r = roll(i, speed, asphalt, strip);
          const delta =
            (Math.sign(speed) *
              share *
              (surfaces[material].coast - surfaces.asphalt.coast)) /
            2;
          close(r.ax, base.ax - delta);
          close(l.ax, r.ax);
          close(r.spin, (delta * s.track * 0.5) / yawInertiaPerMass(s) / 120);
          close(l.spin, -r.spin);
          close(roll(i, speed, strip, strip).spin, 0);
          assert.ok(Math.abs(l.v) < Math.abs(base.v));
        }
    }
});

test("Rodadura libre · proyección por rueda con dirección girada, sin empuje en el aire ni en reposo", () => {
  const slab: Patch = { material: "paving", height: 0 };
  for (const [i, s] of cars.entries())
    for (const steer of [-0.14, 0.14]) {
      // Keep peak grip constant to isolate rolling work from cornering.
      const paint: Patch = {
        material: "paint",
        height: 0,
        paintBase: "concrete",
      };
      const line = roll(i, 12, paint, paint, steer);
      const ref = roll(
        i,
        12,
        { ...paint, paintBase: "asphalt" },
        { ...paint, paintBase: "asphalt" },
        steer,
      );
      const dy = line.tyres.reduce((a, t) => a - t.load * Math.sin(t.steer), 0);
      close(
        line.ay - ref.ay,
        (dy * (surfaces.concrete.coast - surfaces.asphalt.coast)) /
          (9.81 * s.mass),
      );
      assert.ok((line.ay - ref.ay) * steer < 0);
      assert.ok(line.v < ref.v);
      const air = roll(i, 12, slab, asphalt, steer, true);
      assert.ok(air.tyres.every((t) => t.load === 0));
      close(air.v, roll(i, 12, asphalt, asphalt, steer, true).v);
      close(air.spin, 0);
      const still = roll(i, 0, asphalt, slab, steer);
      assert.equal(still.dist, 0);
      assert.equal(still.spin, 0);
    }
});
