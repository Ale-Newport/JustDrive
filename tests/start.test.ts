import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  cars,
  advance,
  restoreVehicle,
  shift,
  step,
  vehicle,
} from "../core/vehicle.ts";
import { ignition } from "../core/starter.ts";
import { StartLesson, success } from "../core/start-lesson.ts";
import { clutchSite } from "../core/clutch-lesson.ts";

const site = clutchSite(net)!;
const here = net.point(site.edge, site.t, true);
const brake = { clutch: 1, gas: 0, brake: 1, steer: 0, hand: true };
test("Curva de arranque de los diez térmicos y conexión de los dos eléctricos", () => {
  let count = 0;
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, here);
    assert.equal(ignition(c, s, 1), undefined);
    assert.ok(!c.on && c.rpm === 0);
    assert.equal(ignition(c, s, 1), undefined);
    const a = c.starter;
    if (s.ev) {
      assert.ok(c.on && !a.active);
      assert.equal(a.joules, 0);
      continue;
    }
    count++;
    assert.ok(!c.on && a.active);
    let charge = 0,
      power = 0,
      previous = 0,
      countFiring = 0;
    for (let n = 0; n < 200 && !c.on; n++) {
      advance(c, brake, 0);
      if (a.firing) {
        assert.ok(a.turns >= 1.68);
        countFiring++;
      }
      charge += a.amps * step;
      power += a.volts * a.amps * step;
      assert.ok(Math.abs(c.rpm - previous) < 80);
      previous = c.rpm;
      assert.equal(c.v, 0);
    }
    assert.ok(countFiring >= 12);
    assert.ok(c.on && !a.active && !a.firing);
    assert.ok(a.elapsed > 0.6 && a.elapsed < 1.1);
    assert.ok(a.minVolts > 9 && a.minVolts < 11);
    assert.ok(a.joules > 500 && a.joules < 1200);
    assert.ok(Math.abs(a.joules - power) < 1e-6);
    assert.ok(Math.abs(a.charge - (1 - charge / (55 * 3600))) < 0.00001);
    const low = a.charge;
    for (let n = 0; n < 120; n++) advance(c, brake, 0);
    assert.ok(a.charge > low && a.charge <= 1);
    assert.ok(Math.abs(c.rpm - 850) < 4);
    assert.ok(a.amps === 0 && a.volts > 13);
  }
  assert.equal(count, 10);
});

test("Bloqueos, corte del contacto, falta de combustible y caída de tensión", () => {
  const c = vehicle(1, here),
    s = cars[1];
  c.v = 3;
  assert.match(ignition(c, s, 0)!, /Detén/);
  assert.equal(c.on, true);
  c.v = 0;
  ignition(c, s, 0);
  shift(c, 1, 1);
  assert.match(ignition(c, s, 0.3)!, /embrague/);
  ignition(c, s, 1);
  for (let k = 0; k < 32; k++) advance(c, brake, 0);
  assert.ok(c.starter.active && c.rpm > 160);
  advance(c, { ...brake, clutch: 0.5 }, 0);
  assert.ok(!c.on && !c.starter.active && c.rpm === 0);
  assert.match(c.starter.fault, /embrague/);
  ignition(c, s, 1);
  advance(c, brake, 0);
  ignition(c, s, 1);
  assert.match(c.starter.fault, /interrumpido/);
  c.energy = 0;
  assert.match(ignition(c, s, 1)!, /combustible/);
  c.energy = 20;
  c.starter.charge = 0.05;
  ignition(c, s, 1);
  for (let k = 0; k < 140; k++) advance(c, brake, 0);
  assert.match(c.starter.fault, /Tensión/);
  assert.ok(!c.on && c.starter.amps === 0 && c.rpm === 0);
  const d = vehicle(0, here);
  shift(d, -1, 1);
  ignition(d, cars[0], 0);
  assert.match(ignition(d, cars[0], 0)!, /N o P/);
  shift(d, 0, 0);
  ignition(d, cars[0], 0);
  assert.ok(d.starter.active);
});
test("Reanudar a mitad del giro conserva la compresión y el balance eléctrico", () => {
  const c = vehicle(1, here);
  ignition(c, cars[1], 1);
  ignition(c, cars[1], 1);
  for (let k = 0; k < 36; k++) advance(c, brake, 0);
  const saved = structuredClone(c),
    replay = restoreVehicle(saved);
  assert.notEqual(saved.starter, replay.starter);
  for (let k = 0; k < 140; k++) {
    advance(c, brake, 0);
    advance(replay, brake, 0);
    assert.equal(c.rpm, replay.rpm);
  }
  assert.deepEqual(c.starter, replay.starter);
  assert.ok(saved.starter.active);
  assert.equal(
    restoreVehicle({ ...saved, starter: undefined! }).starter.active,
    false,
  );
});
test("Arranque en Hoya y salida sin acelerar con las cinco cajas manuales en seco y mojado", () => {
  let count = 0;
  for (const [i, s] of cars.entries()) {
    if (s.auto) continue;
    for (const wet of [false, true]) {
      const c = vehicle(i, here),
        u = { ...brake, clutch: 0, brake: 0 },
        job = new StartLesson(c);
      assert.ok(!c.on && c.gear === 1);
      for (let k = 1; k <= 16 / step; k++) {
        job.drive(c, u, k * step);
        advance(c, u, net.contactPlane(c, site.edge, s), wet);
        job.check(c, u, false);
        assert.equal(job.attempt.error, "");
        if (!c.on) assert.equal(c.v, 0);
        if (job.attempt.done) break;
      }
      assert.equal(job.prompt(c, u), success);
      assert.ok(job.attempt.idle >= 0.6 && job.attempt.distance >= 4);
      count++;
    }
  }
  assert.equal(count, 10);
});
test("La práctica rechaza contacto con primera, pérdida del freno y aceleración anticipada", () => {
  for (const why of ["gear", "brake", "gas", "hold", "contact", "repeat"]) {
    const c = vehicle(1, here),
      u = { ...brake },
      job = new StartLesson(c);
    if (why !== "gear") shift(c, 0, 1);
    job.key(c, u);
    if (why === "brake") u.brake = 0;
    if (why === "gas") u.gas = 0.5;
    if (why === "hold") u.hand = false;
    if (why === "repeat") job.key(c, u);
    advance(c, u, 0);
    job.check(c, u, why === "contact");
    assert.ok(job.attempt.error, why);
    assert.ok(!job.attempt.done);
  }
});
