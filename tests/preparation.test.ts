import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { cars, advance, shift, step } from "../core/vehicle.ts";
import { Preparation, dwell, success } from "../core/preparation.ts";
import { reverseSite } from "../core/reverse-bay.ts";
import { padCars, padPavement } from "../core/forecourt.ts";
import { padCurb } from "../core/parking.ts";
import { vehicleContact } from "../core/contact.ts";

const site = reverseSite(net)!;
const pedals = () => ({ gas: 0, brake: 0, clutch: 0, steer: 0, hand: true });
const view = { driver: true, tilt: 0, look: 0 };
const labels = {
  up: "E",
  brake: "S",
  hand: "Espacio",
  belt: "B",
  start: "I",
  camera: "C",
};

test("Preparación en Siete Palmas con distintos ritmos de cámara, esperas, asfalto mojado y seco", () => {
  for (const wet of [false, true])
    for (const interval of [1, 4, 12, 21]) {
      const lesson = new Preparation(),
        c = lesson.car,
        u = pedals();
      const seen = new Set<string>();
      const delay = interval === 12 ? 30 : 0;
      let eye: Parameters<Preparation["check"]>[2] = view;
      let t = 0,
        belt = false;
      for (let i = 1; i <= (23 + delay) * 120; i++) {
        t = i * step - delay;
        const hint = lesson.demo(u, t);
        belt = hint.belt;
        if (i % interval === 0)
          eye = { ...view, look: hint.look, mirror: hint.mirror };
        advance(
          c,
          u,
          net.contactPlane(c, site.edge, cars[0]),
          wet,
          false,
          false,
          undefined,
          wet ? 3 : 0,
        );
        const hit =
          !!padCurb(c) ||
          padCars.some((g) => !!vehicleContact(c, g, cars[g.index]));
        lesson.check(u, belt, eye, hit);
        seen.add(lesson.prompt(u, belt, true, labels));
        assert.ok(!hit && padPavement(c));
        assert.equal(lesson.attempt.error, "");
        if (t < 0) assert.equal(c.dist, 0);
        if (lesson.attempt.done) break;
      }
      const a = lesson.attempt;
      assert.ok(a.done && c.park && c.v === 0 && t < 20 && seen.has(success));
      assert.ok(a.peak < 1.6 && a.distance > 1.92 && a.distance < 2.17);
      assert.ok(a.minSide > 0.34 && a.seconds.every((x) => x >= dwell));
      assert.ok(a.stopped >= 0.5 && c.on);
      if (interval === 12) console.log("Preparación", wet, t, a);
    }
});
test("La observación exige una vista sostenida desde el asiento del conductor", () => {
  const lesson = new Preparation(),
    u = pedals();
  for (let n = 0; n < 200; n++) {
    lesson.check(u, true, { ...view, mirror: -1, driver: false }, false);
    lesson.check(u, false, { ...view, mirror: 0 }, false);
    lesson.check(u, true, { ...view, look: -1 }, false);
  }
  assert.deepEqual(lesson.attempt.seconds, [0, 0, 0, 0, 0]);
  for (let i = 0; i < 5; i++) {
    for (let n = 0; n < 30; n++)
      lesson.check(u, true, { ...view, mirror: 1 }, false);
    lesson.check(u, true, view, false);
  }
  assert.ok(lesson.attempt.seconds[2] < dwell);
  lesson.key(u, true);
  assert.match(lesson.attempt.error, /tres espejos/);
  assert.ok(!lesson.car.starter.active);
});
test("Fallos de preparación, salida y parada mantienen el primer motivo", () => {
  for (const [at, reason] of [
    [0.2, /cinturón/],
    [1, /ralentí/],
    [3.6, /pisado el freno/],
    [5.3, /observación/],
    [7.8, /ralentí/],
    [8.8, /contacto/],
    [10, /ambos frenos/],
    [11, /cinturón/],
  ] as const) {
    const l = new Preparation(),
      u = pedals(),
      c = l.car;
    for (let i = 1; i <= at * 120 + 2; i++) {
      const v = l.demo(u, i * step);
      let hit = false;
      if (i === Math.round(at * 120)) {
        if (at === 0.2) l.key(u, false);
        if (at === 1) shift(c, 1, 0);
        if (at === 3.6) u.brake = 0;
        if (at === 5.3) u.hand = false;
        if (at === 7.8) u.gas = 0.13;
        if (at === 8.8) hit = true;
        if (at === 10) {
          shift(c, 0, 0);
          c.park = true;
        }
        if (at === 11) v.belt = false;
      }
      advance(c, u, net.contactPlane(c, site.edge, cars[0]));
      l.check(u, v.belt, { ...v, ...view, look: v.look }, hit);
    }
    l.check(u, false, view, true);
    assert.match(l.attempt.error, reason, String(at));
    assert.ok(!l.attempt.done);
  }
});
