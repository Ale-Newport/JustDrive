import { net } from "./network-fixture.ts";
import { WindLesson, windSite } from "../core/wind-lesson.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { prevailing, windAt, relativeAir, winds } from "../core/wind.ts";

const p = { x: 45839, z: 11260, yaw: 0 },
  idle = { gas: 0, brake: 0, clutch: 1, steer: 0, hand: false };
function coast(
  index: number,
  wind?: { x: number; z: number },
  speed = 16,
  duration = 240,
) {
  const c = vehicle(index, p);
  c.gear = 0;
  c.v = speed;
  for (let i = 0; i < duration; i++)
    advance(c, { ...idle, hand: !speed }, 0, false, false, false, wind);
  return c;
}

test("Viento de cuadrícula y rachas reproducibles al volver a un instante", () => {
  assert.ok(
    prevailing(1).x < 0 &&
      prevailing(1).z > 0 &&
      prevailing(3).x > 0 &&
      prevailing(4).x < 0,
  );
  for (const [i, w] of winds.entries()) {
    const sample = (t: number) => windAt(i, 42, t, p);
    const a = sample(51.5);
    const v = Array.from({ length: 1401 }, (_, n) => {
      const u = sample(n * 0.03);
      return Math.hypot(u.x, u.z);
    });
    assert.deepEqual(sample(51.5), a);
    assert.deepEqual(windAt(i, 42, 51.5, p, true), { x: 0, z: 0 });
    if (i === 0) continue;
    assert.notDeepEqual(windAt(i, 43, 51.5, p), a);
    assert.ok(Math.max(...v) - Math.min(...v) > w.gust * 0.8);
    assert.ok(Math.max(...v) < w.speed + w.gust + 0.1);
    assert.ok(Math.max(...v.slice(1).map((u, n) => Math.abs(u - v[n]))) < 1);
  }
  const flow = relativeAir(
    { yaw: Math.PI / 2, v: 10, side: 1 },
    { x: 12, z: 5 },
  );
  assert.ok(
    Math.abs(flow.along + 5) < 1e-10 && Math.abs(flow.across + 13) < 1e-10,
  );
});
test("La calma conserva el modelo previo y el viento distingue avance y retroceso en los doce vehículos", () => {
  for (const index of cars.keys())
    for (const speed of [16, -12]) {
      const front = coast(index, { x: -10, z: 0 }, speed),
        neutral = coast(index, undefined, speed),
        tail = coast(index, { x: 10, z: 0 }, speed);
      assert.deepEqual(neutral, coast(index, { x: 0, z: 0 }, speed));
      assert.ok(front.v < neutral.v && neutral.v < tail.v);
      assert.equal(front.z, p.z);
    }
});
test("Rachas opuestas producen deriva y guiñada simétricas y cargan las ruedas a sotavento", () => {
  for (const [i, s] of cars.entries()) {
    const pos = coast(i, { x: 0, z: 16 }),
      neg = coast(i, { x: 0, z: -16 });
    assert.ok(
      pos.z > p.z + 0.05 && pos.yaw > 0.001,
      s.name + " " + (pos.z - p.z) + " " + pos.yaw,
    );
    assert.ok(
      Math.abs(pos.z + neg.z - 2 * p.z) < 1e-7 &&
        Math.abs(pos.yaw + neg.yaw) < 1e-7,
    );
    const [fl, fr, rl, rr] = pos.tyres.map((t) => t.load);
    assert.ok(
      fr + rr > fl + rl && Math.abs(fl + fr + rl + rr - s.mass * 9.81) < 1e-5,
    );
  }
});
test("El viento en parado inclina la suspensión sin deslizar el coche con el freno puesto", () => {
  for (const i of cars.keys()) {
    const c = coast(i, { x: 16, z: -14 }, 0);
    assert.equal(c.dist, 0);
    assert.equal(c.spin, 0);
    assert.equal(c.yaw, 0);
    assert.ok(c.tyres[0].load > c.tyres[1].load);
  }
});

test("Dirección en Hoya cubre los 110 m con viento del este y del oeste, en seco y mojado", () => {
  const start = windSite(net)!;
  assert.equal(start.edge, 20021);
  for (const wet of [false, true])
    for (const mode of [3, 4]) {
      const c = vehicle(0, net.point(start.edge, start.t, true)),
        u = { ...idle, clutch: 0 },
        lesson = new WindLesson();
      for (let n = 1; n < 26 * 120; n++) {
        const t = n * step,
          wind = windAt(mode, 42, t, c);
        lesson.drive(c, u, t);
        advance(
          c,
          u,
          net.contactPlane(c, start.edge, cars[0]),
          wet,
          false,
          false,
          wind,
        );
        lesson.check(c, wind, false);
      }
      const a = lesson.attempt;
      assert.ok(a.done && !a.error && a.progress === 110);
      assert.ok(
        a.peak > 60 && a.peak < 73 && a.stable > 95 && a.deviation < 0.27,
      );
      assert.ok(c.v < 0.1);
    }
});
test("Con rachas sostenidas, sin corregir la trayectoria se pierde el carril. Un contacto o exceso de velocidad interrumpe el intento", () => {
  const start = windSite(net)!,
    p = net.point(start.edge, start.t, true);
  for (const cause of ["steer", "speed", "impact"]) {
    const c = vehicle(0, p),
      l = new WindLesson(),
      u = { ...idle, clutch: 0 };
    for (let n = 1; n < 26 * 120 && !l.attempt.error; n++) {
      const t = n * step,
        w = windAt(3, 42, t, c);
      l.drive(c, u, t);
      if (cause === "steer") u.steer = 0;
      if (cause === "speed") u.gas = 1;
      advance(
        c,
        u,
        net.contactPlane(c, start.edge, cars[0]),
        false,
        false,
        false,
        w,
      );
      l.check(c, w, cause === "impact");
    }
    assert.ok(!l.attempt.done);
    assert.match(
      l.attempt.error,
      cause === "steer" ? /carril/ : cause === "speed" ? /30/ : /contacto/,
    );
  }
});
