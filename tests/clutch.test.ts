import test from "node:test";
import assert from "node:assert/strict";
import {
  cars,
  vehicle,
  advance,
  step,
  shift,
  restoreVehicle,
} from "../core/vehicle.ts";
import { ClutchLesson, clutchSite, success } from "../core/clutch-lesson.ts";
import { coldClutch, dryClutch, digitalClutch } from "../core/clutch.ts";
import { centralCurb } from "../core/parking.ts";
import { net } from "./network-fixture.ts";

const site = clutchSite(net)!;
const p = net.point(site.edge, site.t, true);
const idle = { gas: 0, brake: 0, steer: 0, hand: false, clutch: 0 };
test("La salida junto al parque funciona en las cinco cajas manuales sin gas ni asistencia", () => {
  assert.equal(site.edge, 20021);
  for (const [index, s] of cars.entries()) {
    if (s.auto) continue;
    for (const wet of [false, true]) {
      const c = vehicle(index, p),
        u = { ...idle },
        l = new ClutchLesson();
      let peak = 0,
        stuck = false;
      for (let j = 1; j <= 13 * 120; j++) {
        l.drive(c, u, j * step);
        assert.equal(u.gas, 0);
        advance(c, u, net.contactPlane(c, site.edge, s), wet);
        peak = Math.max(peak, c.clutch.lining);
        if (
          u.clutch === 0 &&
          c.v > 1 &&
          c.gear === 1 &&
          c.clutch.rpm === 0 &&
          c.clutch.watts === 0
        )
          stuck = true;
        l.check(c, u, !!centralCurb(c));
      }
      assert.equal(l.prompt(c, u), success);
      assert.ok(stuck && peak > 20.5 && c.clutch.lining < peak);
      assert.ok(c.on && c.gear === 0 && c.v === 0);
      const a = l.attempt;
      assert.ok(
        a.slipTime > 0.7 &&
          a.slipTime < 1.6 &&
          a.joules > 800 &&
          a.joules < 4200,
      );
      assert.ok(
        a.engaged > 4 && a.distance > 6 && a.distance < 8 && a.minRPM > 490,
      );
    }
  }
});
test("El par queda limitado, el cubo se descarga y el disco disipa solo al deslizar", () => {
  const c = coldClutch();
  assert.ok(dryClutch(c, 11, 330, 200, 0, step) > 0);
  assert.equal(c.joules, 0);
  assert.equal(c.rpm, 0);
  assert.equal(dryClutch(c, -900, 70, 200, 0, step), -70);
  assert.ok(c.rpm < 0 && c.watts > 0);
  const loss = c.joules;
  assert.ok(Math.abs(loss - c.watts * step) < 1e-8);
  for (let j = 0; j < 120; j++)
    assert.equal(dryClutch(c, 700, 0, 200, 0, step), 0);
  assert.ok(Math.abs(c.reaction) < 1e-4);
  assert.equal(c.joules, loss);
});
test("El deslizamiento prolongado reduce el par, el desembrague enfría y recupera capacidad", () => {
  const c = coldClutch();
  for (let j = 0; j < 1800; j++) dryClutch(c, 2250, 120, 200, 0, step);
  assert.ok(c.lining > 260 && c.plate > 20 && c.torque > 0 && c.torque < 100);
  const hot = c.lining;
  for (let j = 0; j < 120 * 90; j++) dryClutch(c, 0, 0, 200, 25, step);
  assert.ok(c.lining < hot * 0.5);
  assert.equal(dryClutch(c, 2250, 120, 200, 0, step), 120);
});
test("Soltar de golpe cala el compacto, el teclado dosifica y las instantáneas son independientes", () => {
  const c = vehicle(1, p),
    copy = restoreVehicle(c);
  assert.notEqual(c.clutch, copy.clutch);
  for (const d of [c, copy]) {
    const u = { ...idle, clutch: 1 };
    shift(d, 1, 1);
    for (let j = 1; j < 600; j++) {
      u.clutch = d === c ? 0 : digitalClutch(u.clutch, false, 1, d.v, 0, step);
      advance(d, u, 0);
    }
  }
  assert.ok(!c.on && copy.on && copy.dist > 4);
  assert.notEqual(c.clutch.joules, copy.clutch.joules);
});
test("El ejercicio no acredita pedal de gas, marcha equivocada, contacto, calado o parada temprana", () => {
  for (const why of ["gas", "gear", "contact", "stall", "early"]) {
    const c = vehicle(1, p),
      l = new ClutchLesson();
    if (why === "gear") shift(c, 2, 1);
    if (why === "stall") c.on = false;
    for (let j = 0; j < 240; j++)
      l.check(
        c,
        { ...idle, gas: why === "gas" ? 1 : 0, clutch: 1, brake: 1 },
        why === "contact",
      );
    assert.ok(!l.attempt.done);
    assert.equal(!!l.attempt.error, why !== "early");
  }
});
test("El cambio pasa por el centro de la H y el selector automático permanece en D", async () => {
  const { leverPose } = await import("../apps/web/gearbox.ts");
  const c = vehicle(1, p);
  shift(c, 2, 1);
  c.changeTime = 0;
  const second = leverPose(c);
  assert.ok(second.side > 0 && second.fore > 0);
  shift(c, 3, 1);
  assert.deepEqual(leverPose(c), second);
  c.changeTime = 0.075;
  assert.equal(leverPose(c).fore, 0);
  c.changeTime = 0;
  assert.ok(leverPose(c).fore < 0 && leverPose(c).side === 0);
  shift(c, -1, 1);
  c.changeTime = 0;
  assert.ok(leverPose(c).side < -0.4);
  const automatic = vehicle(0, p);
  const drive = leverPose(automatic);
  automatic.gear = 5;
  assert.deepEqual(leverPose(automatic), drive);
  automatic.park = true;
  assert.ok(leverPose(automatic).fore < 0);
});
test("El mando de la demostración de estacionamiento sigue la curva de presión del disco", async () => {
  const { pedalAtPressure, clutchPressure } = await import("../core/clutch.ts");
  for (let j = 0; j <= 100; j++) {
    const target = j / 100;
    assert.ok(
      Math.abs(clutchPressure(pedalAtPressure(target)) - target) < 1e-10,
    );
  }
});
