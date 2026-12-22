import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  vehicle,
  cars,
  pitchTransfer,
  restoreVehicle,
} from "../core/vehicle.ts";

const rest = { steer: 0, clutch: 0, gas: 0, brake: 1, hand: true };
const pose = { x: 0, z: 0, yaw: 0 };
test("La reacción de cabeceo sigue al freno y conserva la carga de ambos ejes", () => {
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, pose);
    assert.equal(pitchTransfer(c, 0), 0);
    c.dist = 35;
    const first = pitchTransfer(c, -6);
    assert.ok(first > -3 && first < -1.92);
    for (let n = 0; n < 230; n++) pitchTransfer(c, -6);
    assert.ok(Math.abs(c.longitudinalTransfer + 6) < 1e-5);
    assert.ok(pitchTransfer(c, 3) < 0);
    const copy = restoreVehicle(structuredClone(c));
    for (let n = 0; n < 300; n++)
      assert.equal(pitchTransfer(c, 0), pitchTransfer(copy, 0));
    assert.ok(Math.abs(c.longitudinalTransfer) < 1e-6);
    for (const grade of [-0.14, 0, 0.14]) {
      const h = vehicle(i, pose);
      const total = (s.mass * 9.81) / Math.sqrt(1 + grade * grade);
      advance(h, rest, grade);
      assert.ok(
        Math.abs(
          (h.tyres[0].load * 2) / total -
            (s.staticFront - (grade * s.cg) / s.base),
        ) < 1e-8,
      );
      h.dist = 5;
      h.ax = -6;
      advance(h, rest, grade);
      const front = h.tyres[0].load + h.tyres[1].load;
      assert.ok(
        Math.abs(front + h.tyres[2].load + h.tyres[3].load - total) < 1e-6,
      );
      assert.ok(front / total > s.staticFront - (grade * s.cg) / s.base);
    }
  }
});
