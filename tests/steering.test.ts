import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, vehicle, cars } from "../core/vehicle.ts";
import { wheelDegrees, steeringTorque } from "../core/steering.ts";
import {
  WheelLink,
  readControl,
  validStops,
  type Binding,
} from "../core/hardware.ts";
const pose = { x: 0, z: 0, yaw: 0 };
const b: Binding = {
  device: "sim",
  axis: true,
  input: 1,
  rest: 0.12,
  left: 0.93,
  end: -0.57,
  direct: true,
  dead: 0,
  curve: 1,
};
const pad = (x: number) => ({ id: "sim", axes: [0, x], buttons: [], index: 1 });
function close(a: number, b: number, tolerance = 1e-8) {
  assert.ok(Math.abs(a - b) < tolerance, a + " ≠ " + b);
}
test("Volante · topes asimétricos, eje invertido y curva independiente de los pedales", () => {
  assert.equal(validStops(b), true);
  assert.equal(validStops({ ...b, left: -0.3 }), false);
  assert.equal(validStops({ ...b, axis: false }), false);
  assert.equal(validStops({ ...b, left: 0.13 }), false);
  const pedal = { ...b, rest: 1, end: -1, left: undefined, direct: false };
  for (let i = -100; i <= 100; i++) {
    const v = i / 100,
      x = b.rest + (v < 0 ? b.rest - b.left! : b.end - b.rest) * v;
    close(readControl(b, [pad(x)], true), v);
    close(readControl({ ...b, curve: 2 }, [pad(x)], true), v * Math.abs(v));
    close(readControl(pedal, [pad(-v)]), 0.5 * (1 + v));
  }
  close(readControl({ ...b, dead: 0.03 }, [pad(0.1)], true), 0);
});
test("Volante · reconectar con el aro girado, usar las teclas o cambiar de ranura requiere pasar por el centro", () => {
  const link = new WheelLink();
  const drive = (p: ReturnType<typeof pad>[], key = 0) => link.read(b, p, key);
  assert.equal(drive([pad(0.93)]), undefined);
  assert.equal(link.mode, "center");
  close(drive([pad(0.12)])!, 0);
  close(drive([pad(-0.57)])!, 1);
  assert.equal(drive([]), undefined);
  assert.equal(link.mode, "disconnected");
  assert.equal(drive([pad(-0.57)]), undefined);
  close(drive([pad(0.12)])!, 0);
  close(drive([pad(0.93)])!, -1);
  assert.equal(drive([pad(0.93)], 1), undefined);
  assert.equal(drive([pad(0.93)]), undefined);
  close(drive([pad(0.12)])!, 0);
  assert.equal(drive([{ ...pad(0.93), index: 3 }]), undefined);
  assert.equal(drive([pad(NaN)]), undefined);
  assert.equal(link.read({ ...b, direct: false }, [pad(0.12)], 0), undefined);
  assert.equal(link.mode, "assisted");
});
function steer(
  index: number,
  speed: number,
  delta: number,
  direct: boolean,
  range = 900,
) {
  const c = vehicle(index, pose);
  c.v = speed;
  c.gear = 0;
  c.on = false;
  for (let n = 0; n < 120; n++) {
    const steer = (Math.min(1, (n + 1) / 24) * delta * 2) / range;
    advance(
      c,
      { brake: 0, gas: 0, hand: false, clutch: 1, steer, direct },
      0,
      false,
      false,
    );
    if (direct) close(wheelDegrees(c, range), (steer * range) / 2);
    assert.ok(Number.isFinite(steeringTorque(c, range)));
  }
  return c;
}
test("Volante · el ángulo directo se mantiene al variar la velocidad con doce vehículos y cuatro recorridos físicos", () => {
  for (const [index, s] of cars.entries()) {
    for (const range of [180, 540, 900, 1440])
      for (const speed of [2, 8, 16, 24]) {
        const a = steer(index, speed, range / 30, true, range);
        const c = steer(index, speed, -range / 30, true, range);
        const [left, right] = a.tyres;
        close(
          1 / Math.tan(left.steer) - 1 / Math.tan(right.steer),
          s.track / s.base,
        );
        close(a.spin, -c.spin);
        close(a.ay, -c.ay);
        close(steeringTorque(a, range), -steeringTorque(c, range));
        assert.ok(steeringTorque(a, range) < 0);
      }
  }
  const compact = steer(0, 16, 30, true);
  close(wheelDegrees(compact, 900), 30);
  close(wheelDegrees(steer(0, 16, 30, false), 900), 7.497, 0.001);
});
test("Volante · fuerzas de sentido opuesto, pérdida de apoyo y descarga de la dirección en el límite del agarre", () => {
  const c = vehicle(0, pose);
  c.v = 10;
  for (const t of c.tyres) {
    t.load = 5000;
    t.grip = 0.8;
    t.force = -1000;
  }
  close(steeringTorque(c, 900), 0);
  c.tyres[1].load = 0;
  const split = steeringTorque(c, 900);
  assert.ok(split < 0);
  c.tyres[0].load = 0;
  close(steeringTorque(c, 900), 0);
  const t = c.tyres[0];
  t.load = 5000;
  t.force = 0;
  t.lateral = 2400;
  const middle = steeringTorque(c, 900);
  t.lateral = 4000;
  assert.ok(steeringTorque(c, 900) > middle && steeringTorque(c, 900) < 0);
  close(steeringTorque(c, 900), 2 * steeringTorque(c, 1800));
  c.v = 0;
  close(steeringTorque(c, 900), 0);
});

test("Volante · el par depende del avance de la rueda incluso con el centro de masa desplazado", () => {
  for (const [index] of cars.entries()) {
    for (const id of [5, 6]) {
      const loaded = vehicle(index, pose, id);
      const original = vehicle(index, pose);
      const offset =
        ((id === 5 ? -1 : 1) * 0.37 * 75) / (cars[index].mass + 75);
      for (const car of [loaded, original]) {
        car.spin = 0.45;
        car.wheel = 0.3;
        const t = car.tyres[1];
        t.load = 3200;
        t.grip = 0.75;
        t.lateral = -1400;
        t.windup = 0.04;
      }
      for (const v of [-1, 0, 0.8]) {
        original.v = v;
        loaded.v = v - loaded.spin * offset;
        close(steeringTorque(loaded, 900), steeringTorque(original, 900));
      }
    }
  }
});

test("Volante · torsión a vehículo parado, memoria al invertir el giro y relajación con el avance", () => {
  const turn = (index: number, angle: number, wet = false) => {
    const c = vehicle(index, pose);
    const u = {
      brake: 1,
      hand: true,
      steer: angle,
      direct: true,
      gas: 0,
      clutch: 1,
    };
    advance(c, u, 0, wet);
    return { c, u };
  };
  for (const [i, s] of cars.entries()) {
    const { c, u } = turn(i, 0.3);
    const dry = steeringTorque(c, 900),
      rain = steeringTorque(turn(i, 0.3, true).c, 900);
    assert.ok(dry < rain && rain < 0);
    close(dry, -steeringTorque(turn(i, -0.3).c, 900));
    const limit =
      (s.tread * 0.3 * c.tyres[0].load * c.tyres[0].grip * 2 * s.steer) /
      (Math.PI * 2.5);
    assert.ok(Math.abs(dry) < limit * 1.1);
    for (let j = 0; j < 120; j++) advance(c, u, 0);
    close(c.dist, 0);
    close(c.v, 0);
    close(c.tyres[0].windup, 0.09 * Math.exp(-0.35), 1e-6);
    close(c.tyres[2].windup, 0);
    assert.ok(steeringTorque(c, 900) > dry && steeringTorque(c, 900) < 0);
    advance(c, { ...u, steer: 0 }, 0);
    assert.ok(steeringTorque(c, 900) > 0);
    const peak = c.tyres[0].windup;
    c.v = 2;
    c.gear = 0;
    for (let j = 0; j < 24; j++)
      advance(c, { ...u, steer: 0, brake: 0, hand: false }, 0);
    assert.ok(Math.abs(c.tyres[0].windup) < 0.1 * Math.abs(peak));
    c.v = 0;
    c.spin = 0;
    for (const t of c.tyres) {
      t.lateral = 0;
      t.force = t.load * t.grip;
    }
    close(steeringTorque(c, 900), 0);
  }
  console.log(
    "Compacto · giro al 30 % en parado, seco y mojado en N m",
    ...[false, true].map((w) => steeringTorque(turn(0, 0.3, w).c, 900)),
  );
});
