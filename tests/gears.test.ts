import test from "node:test";
import assert from "node:assert/strict";
import {
  cars,
  vehicle,
  advance,
  gearRPM,
  restoreVehicle,
  shift,
  step,
} from "../core/vehicle.ts";
import {
  inputShaft,
  inertia,
  neutral,
  selectRatio,
  synchronize,
  coneLimit,
} from "../core/synchronizer.ts";
import { GearLesson, gearSite, success } from "../core/gear-lesson.ts";
import { centralCurb } from "../core/parking.ts";
import { net } from "./network-fixture.ts";

const site = gearSite(net)!;
const p = net.point(site.edge, site.t, true);
const idle = { gas: 0, brake: 0, clutch: 1, hand: false, steer: 0 };
test("La integral del deslizamiento del cono cierra la energía incluso en el último paso parcial", () => {
  for (const delta of [-1823, -9, 24, 624, 1347, 3650]) {
    const target = 2146,
      shaft = inputShaft();
    shaft.rpm = target - delta;
    selectRatio(shaft, target, true);
    let impulse = 0;
    for (let i = 0; i < 80 && shaft.active; i++) {
      const gap = Math.abs(shaft.rpm - target);
      const reaction = synchronize(shaft, target, step);
      assert.ok(Math.abs(reaction) <= coneLimit + 1e-10);
      assert.ok(delta * reaction < 0 && Math.abs(shaft.rpm - target) < gap);
      impulse += reaction * step;
    }
    const omega = (delta * Math.PI) / 30;
    assert.equal(shaft.rpm, target);
    assert.ok(Math.abs(impulse + inertia * omega) < 1e-9);
    assert.ok(Math.abs(shaft.joules - 0.5 * inertia * omega ** 2) < 1e-8);
    assert.ok(
      Math.abs(shaft.seconds - (Math.abs(omega) * inertia) / coneLimit) < 1e-9,
    );
    const energy = shaft.joules;
    assert.equal(synchronize(shaft, target + 425, step), 0);
    assert.equal(shaft.joules, energy);
  }
});
test("En punto muerto solo el embrague acoplado acelera el eje con el motor", () => {
  const heat = (pressure: number) => {
    const shaft = inputShaft();
    shaft.rpm = 1400;
    for (let j = 0; j < 20; j++) neutral(shaft, 2500, pressure, step);
    if (pressure) assert.ok(shaft.rpm > 2400);
    else assert.ok(shaft.rpm < 1300);
    selectRatio(shaft, 2480, true);
    for (let j = 0; j < 60 && shaft.active; j++) synchronize(shaft, 2480, step);
    return shaft.last;
  };
  assert.ok(heat(1) < heat(0) / 100);
});
test("La reducción rechazada conserva la marcha. El par de sincronización reacciona en la tracción", () => {
  for (const [index, s] of cars.entries()) {
    if (s.auto) continue;
    const c = vehicle(index, p);
    c.v = 21;
    c.gear = 3;
    assert.ok(gearRPM(c, 1) > 6600);
    const before = structuredClone(c);
    assert.ok(!shift(c, 1, 1));
    assert.deepEqual(c, before);
    assert.ok(!shift(c, 2, 0));
    assert.ok(!shift(c, NaN, 1));
    for (const [a, d] of [
      [1, 2],
      [2, 1],
    ]) {
      const c = vehicle(index, p);
      c.v = 6;
      c.gear = a;
      c.rpm = gearRPM(c, a);
      assert.ok(shift(c, d, 1));
      assert.ok(c.shaft.active);
      advance(c, idle, 0);
      const effort = c.tyres.reduce((sum, t) => sum + t.driveTorque, 0);
      assert.ok(effort * (d - a) > 0);
      const release = { ...idle, clutch: 0 };
      advance(c, release, 0);
      assert.equal(Math.abs(c.clutch.torque), 0);
      assert.ok(c.shaft.active);
      const saved = structuredClone(c);
      const replay = restoreVehicle(c);
      for (let i = 0; i < 70; i++) advance(replay, idle, 0);
      assert.deepEqual(c, saved);
      assert.ok(!replay.shaft.active && replay.shaft.joules > 2);
      assert.equal(replay.clutch.joules, 0);
      assert.equal(replay.changeTime, 0);
    }
    const old = vehicle(index, p);
    Reflect.deleteProperty(old, "shaft");
    assert.deepEqual(restoreVehicle(old).shaft, inputShaft());
  }
});
test("La caja automática, la asistencia y el eléctrico omiten el cono manual", () => {
  for (const [index, s] of cars.entries()) {
    const c = vehicle(index, p);
    c.v = 6;
    shift(c, 0, 0, !s.auto);
    shift(c, s.ev ? 1 : 2, 0, !s.auto);
    for (let i = 0; i < 45; i++) advance(c, idle, 0, false, !s.auto);
    assert.deepEqual(c.shaft, inputShaft());
  }
});
test("La demostración sube y reduce con los cinco manuales en la rasante de Hoya", () => {
  assert.equal(site.edge, 20021);
  for (const [index, s] of cars.entries()) {
    if (s.auto) continue;
    for (const wet of [false, true]) {
      const c = vehicle(index, p),
        u = { ...idle, clutch: 0 },
        l = new GearLesson(),
        stages = new Set<string>();
      for (let j = 1; j <= 19 * 120; j++) {
        l.drive(c, u, j * step);
        advance(c, u, net.contactPlane(c, site.edge, s), wet);
        l.check(c, u, !!centralCurb(c));
        stages.add(l.prompt(c, u));
      }
      const a = l.attempt;
      assert.equal(l.prompt(c, u), success);
      assert.ok(stages.has("Sincronizando · mantén el embrague"));
      assert.ok(
        a.first >= 3 &&
          a.up >= 18 &&
          a.up <= 31 &&
          a.cruise >= 4 &&
          a.down >= 10 &&
          a.down <= 20 &&
          a.final >= 3,
      );
      assert.ok(
        a.joules > 105 &&
          a.joules < 230 &&
          a.seconds > 0.16 &&
          a.seconds < 0.36,
      );
      assert.ok(a.distance < 80 && a.distance > 30);
      assert.ok(c.on && Math.abs(c.v) < 0.03);
    }
  }
});
test("En Marchas no se puede saltar la salida, el tramo en segunda o el límite del ejercicio", () => {
  for (const reason of [
    "skip",
    "contact",
    "stall",
    "lane",
    "speed",
    "short",
    "fast",
    "low",
  ]) {
    const c = vehicle(1, p),
      l = new GearLesson();
    l.check(c, idle, false);
    if (reason === "skip") shift(c, 2, 1);
    if (reason === "stall") c.on = false;
    if (reason === "lane") c.x += 1.3;
    if (reason === "speed") c.v = 10.4;
    if (reason === "short" || reason === "fast" || reason === "low") {
      l.attempt.up = 22;
      l.attempt.cruise = reason === "short" ? 1 : 5;
      c.v = reason === "fast" ? 6 : reason === "low" ? 2 : 5;
      shift(c, 1, 1);
    }
    l.check(c, idle, reason === "contact");
    assert.ok(l.attempt.error && !l.attempt.done, reason);
    const frozen = structuredClone(l.attempt);
    l.drive(c, { ...idle }, 2);
    l.check(c, idle, false);
    assert.deepEqual(l.attempt, frozen);
  }
});
