import test from "node:test";
import assert from "node:assert/strict";
import { loadedSpec, loadId, practiceLoad } from "../core/payload.ts";
import { bodyCenter, vehicleContact } from "../core/contact.ts";
import { bumperAt } from "../core/parking.ts";
import {
  staticTravel,
  rideRate,
  stopForce,
  wheelMass,
  radialRate,
} from "../core/spring.ts";
import {
  advance,
  vehicle,
  cars,
  restoreVehicle,
  drivingSpec,
  cabinPose,
} from "../core/vehicle.ts";
import type { Pose, RoadPlane } from "../core/network.ts";
const p = { x: 146.34, z: -62.89, yaw: 1.923 };
const idle = { gas: 0, steer: 0, brake: 1, clutch: 1, hand: true };
const close = (x: number, y: number) =>
  assert.ok(Math.abs(x - y) < 1e-8, x + " frente a " + y);
function same(a: Pose, b: Pose) {
  close(a.x, b.x);
  close(a.z, b.z);
  close(a.yaw, b.yaw);
}
test("Carga · las opciones antiguas e inválidas y las lecciones conservan la ficha original", () => {
  for (const bad of [false, null, undefined, "2", NaN, -1, 1.1, 7, Infinity])
    assert.equal(loadId(bad), 0);
  for (let mode = 0; mode < 6; mode++)
    assert.equal(
      practiceLoad({ mode, loadout: 4 }),
      [0, 1, 4].includes(mode) ? 4 : 0,
    );
  const old = vehicle(0, p);
  assert.ok(!("loadout" in old));
  const empty = restoreVehicle(old);
  assert.equal(drivingSpec(empty), cars[0]);
  assert.deepEqual(empty, old);
  assert.equal(drivingSpec({ ...old, loadout: -1 }), cars[0]);
});
test("Carga · cuatro repartos por modelo, misma carrocería, óptica, ruedas y paragolpes en la salida", () => {
  const catalogue = structuredClone(cars);
  for (const [index, s] of cars.entries()) {
    const original = vehicle(index, p),
      body = bodyCenter(original, s);
    const target = {
      ...body,
      x: body.x + 0.8 * s.width * Math.sin(body.yaw),
      z: body.z - 0.8 * s.width * Math.cos(body.yaw),
    };
    const control = vehicleContact(original, target, s)!;
    for (let id = 1; id < 5; id++) {
      const car = vehicle(index, p, id),
        spec = drivingSpec(car);
      assert.equal(spec, loadedSpec(s, id));
      assert.equal(spec.mass, s.mass + [0, 75, 150, 150, 225][id]);
      same(cabinPose(car), p);
      same(bodyCenter(car, spec), body);
      same(bodyCenter(car, s), body);
      same(bumperAt(car, 0), bumperAt(original, 0));
      close(vehicleContact(car, target, s)!.depth, control.depth);
      const initial = car.bodyRise;
      assert.ok(initial < 0 && car.bodyPitch > 0);
      advance(car, idle, 0);
      close(car.bodyRise, initial);
      for (const [j, t] of car.tyres.entries()) {
        const corner =
          spec.mass * (j < 2 ? spec.staticFront : 1 - spec.staticFront) * 0.5;
        const reference =
          s.mass * (j < 2 ? s.staticFront : 1 - s.staticFront) * 0.5;
        close(t.load, corner * 9.81);
        close(t.freeRise * reference * radialRate, t.load);
      }
    }
  }
  assert.deepEqual(cars, catalogue);
});
test("Carga · el apoyo estático conserva la rigidez al entrar en el tope de suspensión", () => {
  for (const front of [true, false]) {
    for (const delta of [-35, 0, 45, 300]) {
      const curb = 265;
      const { spring, drop } = staticTravel(curb, curb + delta, front);
      close(
        (curb - wheelMass(curb)) *
          (spring * rideRate(front) ** 2 + stopForce(spring)),
        delta * 9.81,
      );
      close((drop - spring) * radialRate * curb, delta * 9.81);
      if (delta === 300) assert.ok(spring > 0.084);
    }
  }
});
test("Carga · una repetición desde un resalto conserva la dinámica sin desplazar otra vez el centro de masa", () => {
  const car = vehicle(4, p, 4);
  const plane = (n: number) =>
    ({
      grade: 0,
      bank: 0,
      twist: 0,
      patches: car.tyres.map((_, j) => ({
        rise: n < 12 && j === 3 ? 0.025 : 0,
      })),
    }) as RoadPlane;
  for (let i = 0; i < 8; i++) advance(car, idle, plane(i));
  const saved = structuredClone(car);
  const replay = restoreVehicle(saved);
  assert.equal(drivingSpec(replay).mass, 1765);
  for (let i = 8; i < 600; i++) {
    advance(car, idle, plane(i));
    advance(replay, idle, plane(i));
  }
  assert.deepEqual(replay, car);
  assert.notEqual(saved.tyres[3].sprung, car.tyres[3].sprung);
  assert.ok(Math.abs(car.bodyRise - drivingSpec(car).laden!.heave) < 0.00001);
});

test("Carga lateral · el momento, los muelles y las cuatro huellas conservan la simetría en los doce modelos", () => {
  for (const [index, base] of cars.entries()) {
    const empty = vehicle(index, p),
      centre = bodyCenter(empty, base);
    const pair = [5, 6].map((id) => vehicle(index, p, id));
    for (const [j, car] of pair.entries()) {
      const spec = drivingSpec(car),
        side = j ? 0.37 : -0.37,
        bias = spec.laden!.balance!;
      same(cabinPose(car), p);
      same(bodyCenter(car, base), centre);
      same(bumperAt(car, 2.1), bumperAt(empty, 2.1));
      close(spec.mass, base.mass + 75);
      close(bias.offset * spec.mass, 75 * side);
      assert.ok(bias.roll * side < 0);
      const x0 = base.base * (base.staticFront - 0.5),
        x = spec.base * (spec.staticFront - 0.5);
      const inertia =
        base.mass *
          (0.225 * base.base ** 2 + (x - x0) ** 2 + bias.offset ** 2) +
        75 *
          (((-0.73 * base.base) / 2.85 - x) ** 2 + (side - bias.offset) ** 2);
      close(spec.laden!.yawRadius2 * spec.mass, inertia);
      for (const front of [true, false]) {
        const ref =
          base.mass * (front ? base.staticFront : 1 - base.staticFront) * 0.5;
        const split = front ? bias.front : bias.rear;
        const nominal = front
          ? spec.laden!.frontSpring
          : spec.laden!.rearSpring;
        const drop = split.spring + (split.mass * 9.81) / (ref * radialRate);
        close((-2 * drop) / spec.track, bias.roll);
        assert.equal(stopForce(Math.abs(nominal) + Math.abs(split.spring)), 0);
      }
      advance(car, idle, 0);
      const [a, b, c, d] = car.tyres.map((t) => t.load);
      close(a + b, spec.mass * 9.81 * spec.staticFront);
      close(c + d, spec.mass * 9.81 * (1 - spec.staticFront));
      close((b + d - a - c) * spec.track * 0.5, 75 * 9.81 * side);
      close(car.bodyRoll, bias.roll);
    }
    for (let j = 0; j < 4; j++)
      close(pair[0].tyres[j].load, pair[1].tyres[j ^ 1].load);
    const left = pair[0],
      right = pair[1];
    const spec = drivingSpec(left);
    for (const c of pair) {
      c.v = 10;
      c.gear = 1;
      for (const t of c.tyres) t.omega = c.v / spec.wheel;
    }
    for (let k = 0; k < 110; k++) {
      for (const [j, c] of pair.entries()) {
        const sign = j ? 1 : -1;
        const bumps = [0, 0, 0, 0].map((_, i) => ({
          material: "asphalt" as const,
          height: 0,
          rise: k >= 20 && k < 32 && i === j ? 0.026 : 0,
        }));
        advance(
          c,
          { ...idle, hand: false, brake: k > 54 ? 0.4 : 0, steer: sign * 0.24 },
          { grade: 0, bank: 0, twist: 0, patches: bumps },
          false,
        );
      }
      close(left.v, right.v);
      close(left.spin, -right.spin);
      close(left.side, -right.side);
      close(left.bodyRoll, -right.bodyRoll);
      for (let j = 0; j < 4; j++)
        close(left.tyres[j].load, right.tyres[j ^ 1].load);
    }
    assert.ok(Math.abs(left.spin) > 0.01);
  }
});
