import test from "node:test";
import assert from "node:assert/strict";
import { cars, vehicle, advance, yawInertiaPerMass } from "../core/vehicle.ts";
import { withPayload } from "../core/payload.ts";

test("Carga · el reparto estático, la masa y el momento de guiñada conservan las contribuciones de cada asiento", () => {
  for (const ref of cars.slice()) {
    const items = [
      { mass: 150, forward: -0.73, lateral: 0.37, height: 0.79 },
      { mass: 75, forward: -1.64, height: 0.51 },
    ];
    const s = withPayload(ref, items);
    const x = (s.staticFront - 0.5) * s.base;
    const x0 = (ref.staticFront - 0.5) * s.base;
    const near = (a: number, b: number) =>
      assert.ok(Math.abs(a - b) < 1e-8, JSON.stringify({ a, b }));
    near(s.mass, ref.mass + 225);
    near(
      s.staticFront * s.mass,
      ref.staticFront * ref.mass +
        150 * (0.5 - 0.73 / s.base) +
        75 * (0.5 - 1.64 / s.base),
    );
    near(s.mass * s.cg, ref.mass * ref.cg + 150 * 0.79 + 75 * 0.51);
    near(
      s.mass * yawInertiaPerMass(s) + s.mass * x * x,
      ref.mass * (yawInertiaPerMass(ref) + x0 * x0) +
        150 * (0.73 ** 2 + 0.37 ** 2) +
        75 * 1.64 ** 2,
    );
    near(s.mass * s.brake, ref.mass * ref.brake);
    assert.ok(s.staticFront < ref.staticFront);
    const index = cars.push(s) - 1;
    try {
      const car = vehicle(index, { x: 0, z: 0, yaw: 0 });
      advance(
        car,
        { gas: 0, brake: 1, steer: 0, clutch: 1, hand: true },
        0,
        false,
      );
      const [fl, fr, rl, rr] = car.tyres;
      near(fl.load + fr.load, s.mass * 9.81 * s.staticFront);
      near(rl.load + rr.load, s.mass * 9.81 * (1 - s.staticFront));
    } finally {
      assert.equal(cars.pop(), s);
    }
  }
});
test("Carga · rechaza valores incompatibles y evita aplicar dos veces los mismos ocupantes", () => {
  const ref = cars[4],
    item = { mass: 75, forward: 0.4, height: 0.78 };
  assert.equal(withPayload(ref, []), ref);
  for (const invalid of [
    { mass: NaN },
    { mass: -1 },
    { forward: 4 },
    { lateral: 1.75 },
    { height: -0.1 },
    { forward: -1.9, mass: 9000 },
  ])
    assert.throws(
      () => withPayload(ref, [{ ...item, ...invalid }]),
      RangeError,
    );
  assert.throws(
    () => withPayload(withPayload(ref, [item]), [item]),
    RangeError,
  );
});
