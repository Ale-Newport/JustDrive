import test from "node:test";
import assert from "node:assert/strict";
import { TrafficMotion, firstMotion } from "../core/traffic-motion.ts";
import { cars } from "../core/vehicle.ts";
import type { Participant } from "../core/traffic.ts";
import { hullContact } from "../core/contact.ts";
import type { Coach } from "../core/transit.ts";

function car() {
  return {
    x: 10,
    z: 15,
    yaw: 0,
    v: 12,
    slot: 1,
    edge: 11,
    braking: false,
    indicator: 1,
    wheel: 0.015,
    chassis: {
      pitch: 0.01,
      roll: 0.02,
      rise: -0.003,
      rotation: [6.1, 6.1, 6.1, 6.1],
    },
  };
}
const close = (x: number, y: number) =>
  assert.ok(Math.abs(x - y) < 1e-8, x + " frente a " + y);

test("Circulación · la primera decisión ya mueve las cuatro ruedas del coche recién incorporado", () => {
  const m = new TrafficMotion();
  const a = { ...car(), leg: 0 };
  const step = a.v / 30;
  firstMotion(cars[0], { ...a, x: a.x - step / 3 }, a, 1 / 3);
  const copy = { ...a };
  m.record([copy, a], 24);
  assert.equal(m.at(copy, 25), copy);
  for (const i of [1, 2, 3]) {
    const b = m.at(a, 24 + i);
    const d = step * (5 / 9) * (i / 4);
    close(b.x, a.x + d);
    close(b.z, a.z);
    for (const roll of b.chassis!.rotation)
      close(roll, 6.1 + d / cars[0].wheel);
    assert.deepEqual(a.chassis.rotation, [6.1, 6.1, 6.1, 6.1]);
  }
  const other = new TrafficMotion();
  other.record([a], 28);
  assert.equal(other.at(a, 29), a);
});

test("Circulación · un salto, un giro discontinuo o un primer retroceso descartan el avance inicial", () => {
  for (const prev of [{ x: 2 }, { yaw: 1.55 }, { x: 10.1 }, { x: 10 }]) {
    const a = { ...car(), leg: 0 };
    const m = new TrafficMotion();
    firstMotion(cars[0], { ...a, ...prev }, a, 1 / 3);
    m.record([a], 0);
    assert.equal(m.at(a, 3), a);
  }
});

test("Circulación · a 12 m/s el coche recorre diez centímetros por paso sin alterar el estado de la IA", () => {
  const m = new TrafficMotion(),
    a = car();
  m.record([a], 4);
  assert.equal(m.at(a, 7), a);
  a.x += 0.4;
  a.chassis.rotation.fill(1.1);
  a.braking = true;
  m.record([a], 8);
  const original = structuredClone(a);
  for (const tick of [8, 9, 10, 11, 11]) {
    const b = m.frame([a], tick)[0];
    assert.ok(b.bus === undefined);
    close(b.x, 10.4 + (tick - 8) * 0.1);
    assert.equal(m.at(a, tick), b);
    assert.equal(b.braking, true);
    assert.equal(b.indicator, 1);
    close(b.chassis!.rotation[0], 1.1 + ((tick - 8) * (2 * Math.PI - 5)) / 4);
    assert.deepEqual(a, original);
  }
  assert.equal(m.at(a, 12), a);
});

test("Circulación · sin continuidad, con un relevo de identidad o al detenerse se conserva la posición simulada", () => {
  const m = new TrafficMotion(),
    a = car();
  m.record([a], 4);
  a.z += 4;
  m.record([a], 8);
  assert.equal(m.at(a, 9), a);
  a.z += 0.3;
  m.record([a], 16);
  assert.equal(m.at(a, 17), a);
  a.z += 0.3;
  m.record([a], 20);
  assert.notEqual(m.at(a, 21), a);
  const b = { ...a };
  assert.equal(m.at(b, 21), b);
  a.v = 0;
  m.record([a], 24);
  assert.equal(m.at(a, 25), a);
  a.yaw += Math.PI;
  m.record([a], 28);
  assert.equal(m.at(a, 30), a);
});

test("Circulación · atravesar el límite de rumbo y dar marcha atrás conserva el sentido de giro", () => {
  const m = new TrafficMotion(),
    a = car();
  a.v = -1.5;
  a.yaw = Math.PI - 0.01;
  a.chassis.rotation.fill(-6.19);
  m.record([a], 4);
  a.x += 0.05;
  a.yaw = -Math.PI + 0.01;
  a.chassis.rotation.fill(-0.05);
  m.record([a], 8);
  const b = m.at(a, 10);
  close(b.yaw, -Math.PI + 0.02);
  close(b.chassis!.rotation[2], -0.05 + (6.14 - 2 * Math.PI) / 2);
});

test("Circulación · a velocidad de autovía la rueda puede girar más de media vuelta sin invertir su avance", () => {
  const m = new TrafficMotion(),
    a = car();
  a.v = 33;
  a.chassis.rotation.fill(4.5);
  m.record([a], 4);
  a.x += 1.1;
  a.chassis.rotation.fill(1.7);
  m.record([a], 8);
  close(m.at(a, 11).chassis!.rotation[3], 1.7 + 0.75 * (2 * Math.PI - 2.8));
});

test("Circulación · el contacto y el fotograma coinciden cuando la parte trasera de otro coche deja libre el hueco", () => {
  const m = new TrafficMotion(),
    a = car();
  const s = { length: 4, width: 1.75 };
  const player = { ...a, x: 6.5 };
  m.record([a], 4);
  a.x += 0.4;
  m.record([a], 8);
  assert.ok(hullContact(player, s, a, s));
  const shown = m.frame([a], 11)[0];
  assert.equal(shown, m.at(a, 11));
  assert.ok(!hullContact(player, s, shown, s));
});

test("Circulación · la guagua conserva la distancia de rodadura, su línea y sus puertas sin acumular adelantos", () => {
  const p: Coach = {
    x: 1,
    z: 2,
    yaw: 0,
    v: 6,
    edge: 55,
    travel: 10,
    bus: 24,
    steer: 0.1,
    indicator: 1,
    doors: 0,
    kneel: 0,
    braking: false,
    roll: 0,
    pitch: 0,
    dwell: 0,
  };
  const m = new TrafficMotion();
  m.record([p], 4);
  for (const tick of [8, 12, 16]) {
    p.x += 0.2;
    p.travel += 0.2;
    m.record([p], tick);
    const a: Participant = m.at(p, tick + 3);
    assert.equal(a.bus, 24);
    close(a.travel, p.travel + 0.15);
    assert.equal(a.doors, 0);
    assert.equal(a.indicator, 1);
  }
});
