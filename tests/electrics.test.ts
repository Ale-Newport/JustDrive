import { test } from "node:test";
import assert from "node:assert/strict";
import { accessories, type Switches } from "../core/electrics.ts";
import { capacity, ignition } from "../core/starter.ts";
import {
  advance,
  vehicle,
  cars,
  restoreVehicle,
  step,
} from "../core/vehicle.ts";
import {
  ControlsLesson,
  controlsSite,
  tourEnd,
  actions,
  success,
} from "../core/controls-lesson.ts";
import { hoyaBay } from "../core/parking.ts";
import { controlLabels } from "../core/controls-lesson.ts";
import { net } from "./network-fixture.ts";

const bay = hoyaBay(net)!;
const here = bay.center;
const idle = { gas: 0, brake: 0, clutch: 1, hand: true, steer: 0 };
const lights: Switches = {
  lights: true,
  high: false,
  fog: false,
  blink: 0,
  wiper: false,
  horn: false,
};
const all = {
  ...lights,
  high: true,
  fog: true,
  blink: 2,
  wiper: true,
  horn: true,
};
const close = (a: number, b: number, tolerance = 1e-8) =>
  assert.ok(Math.abs(a - b) < tolerance, a + " ≠ " + b);

test("Balance de carga y potencia en reposo, cortacorriente y arranque con batería auxiliar agotada", () => {
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, here);
    ignition(c, s, 1);
    let charge = 0,
      energy = 0;
    for (let n = 0; n < 1200; n++) {
      const state = { ...all, blink: n % 120 < 62 ? 2 : 0 };
      accessories(c, s.ev, step, true, state);
      const a = c.starter,
        b = c.electrical;
      assert.ok(b.amperes > 0 && b.supply === 0 && b.input === 0);
      close(b.amperes * a.volts, b.watts);
      charge += b.amperes * step;
      energy += b.watts * step;
    }
    close(c.starter.charge, 1 - charge / capacity);
    close(c.electrical.joules, energy);
    assert.ok(c.electrical.peak > 400 && c.starter.volts < 12.6);
    c.starter.charge = 0.0000001;
    for (let j = 0; j < 4; j++) accessories(c, s.ev, step, true, all);
    assert.ok(!c.electrical.available && c.electrical.intensity === 0);
    assert.equal(c.electrical.watts, 0);
    assert.equal(c.starter.charge, 0);
    const issue = ignition(c, s, 1);
    if (s.ev) assert.match(issue!, /auxiliar/);
    else {
      for (let j = 0; j < 30; j++) advance(c, idle, 0);
      assert.match(c.starter.fault, /insuficiente/);
    }
    assert.equal(c.on, false);
  }
});
test("Par resistente, regulador del ralentí, potencia del convertidor eléctrico y energía en las doce variantes", () => {
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, here),
      b = c.electrical;
    c.gear = 0;
    for (let n = 0; n < 120; n++) advance(c, idle, 0);
    const rest = c.rpm;
    const before = c.energy;
    let input = 0;
    for (let n = 0; n < 1200; n++) {
      advance(c, idle, 0, false, false, false, undefined, 0, lights);
      input += b.input * step;
      close(b.supply * c.starter.volts, b.watts);
      close(b.input * (s.ev ? 0.92 : 0.62), b.watts);
      if (n === 12 && !s.ev) assert.ok(b.loadTorque > 0 && c.rpm < rest - 0.7);
      assert.equal(c.v, 0);
    }
    close(c.rpm, rest, 0.2);
    if (s.ev) assert.equal(b.loadTorque, 0);
    close(before - c.energy, input / (s.ev ? 3.3e6 : 9e6) + (s.ev ? 0 : 0.002));
    const saved = structuredClone(c);
    const copy = restoreVehicle(saved);
    assert.deepEqual(copy.electrical, b);
    advance(copy, idle, 0, false, false, false, undefined, 0, all);
    assert.deepEqual(saved.electrical, b);
    assert.ok(
      restoreVehicle({ ...saved, electrical: undefined! }).electrical.available,
    );
  }
});
test("La batería completa la alimentación a bajo régimen, el alternador recupera la carga y al arrancar corta el cruce", () => {
  const c = vehicle(1, here),
    s = cars[1];
  c.rpm = 500;
  c.starter.charge = 0.87;
  accessories(c, false, step, true, all);
  const low = c.starter.charge;
  assert.ok(
    c.electrical.amperes > 20 && c.electrical.supply === 7.5 && low < 0.87,
  );
  c.rpm = 1600;
  accessories(c, false, step, true, all);
  assert.ok(c.electrical.amperes < 0 && c.starter.charge > low);
  close(
    c.electrical.supply + c.electrical.amperes,
    c.electrical.watts / c.starter.volts,
  );
  ignition(c, s, 1);
  ignition(c, s, 1);
  for (let n = 0; n < 25; n++)
    advance(c, idle, 0, false, false, false, undefined, 0, lights);
  assert.ok(c.starter.active && c.starter.amps > 0);
  assert.equal(c.electrical.watts, 0);
  assert.equal(c.electrical.intensity, 0);
});

test("Catorce mandos en Hoya a 120 Hz, con carga en las cuatro ruedas, motor parado y sin cambiar de plaza", () => {
  const lesson = new ControlsLesson(bay),
    c = lesson.car;
  const site = controlsSite(net)!;
  assert.equal(site.edge, bay.edge);
  const initial = { x: c.x, z: c.z };
  for (let i = 1; i <= tourEnd / step; i++) {
    const t = i * step,
      state = lesson.demo(t);
    advance(
      c,
      { ...idle, brake: +state.brake },
      net.contactPlane(c, site.edge, cars[0]),
      false,
      false,
      false,
      undefined,
      0,
      { ...state, horn: false, blink: t % 1 < 0.52 ? state.turn : 0 },
    );
    lesson.check(state);
    assert.ok(!c.on && c.park && c.v === 0);
  }
  assert.equal(lesson.attempt.done, true);
  assert.equal(lesson.attempt.count, actions.length);
  close(c.x, initial.x);
  close(c.z, initial.z);
  assert.ok(c.tyres.every((w) => w.load > 500));
  assert.ok(c.electrical.joules > 1800 && c.starter.charge < 1);
  assert.equal(lesson.prompt(lesson.demo(tourEnd), controlLabels), success);
});

test("Un toque no vale como comprobación, y un mando equivocado o sin tensión no avanza el ejercicio", () => {
  const job = new ControlsLesson(bay);
  const correct = actions[0][2],
    wrong = actions[3][2];
  for (let k = 0; k < 69; k++) job.check(correct);
  job.check(wrong);
  assert.equal(job.next(wrong), "fog");
  assert.equal(job.attempt.seconds[0], 0);
  job.car.electrical.available = false;
  for (let k = 0; k < 160; k++) job.check(correct);
  assert.equal(job.attempt.count, 0);
  job.car.electrical.available = true;
  for (let k = 0; k < 160; k++) job.check(correct);
  assert.equal(job.attempt.count, 1);
  assert.equal(job.next(correct), "high");
});
