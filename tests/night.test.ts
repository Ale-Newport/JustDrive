import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Headlights, distribution } from "../apps/web/headlights.ts";
import { NightStreet } from "../apps/web/night.ts";
import { Batch, type World } from "../apps/web/world.ts";
import { hoyaAxis } from "../apps/web/hoya-axis.ts";
import survey from "../core/hoya-axis.json";
import { homeSite } from "../core/home.ts";
import { axisPaint, axisMarked, poleSites } from "../core/hoya-axis.ts";
import {
  localDate,
  validDate,
  coordinates,
  sunlight,
  lowSun,
  timeLabel,
} from "../core/daylight.ts";
import { at, central, frame, signalSite, lightTime } from "../core/lights.ts";
import {
  SignalLesson,
  signalOffset,
  lightPosition,
} from "../core/light-lesson.ts";
import { advance, cars, vehicle, step } from "../core/vehicle.ts";
import { trafficModel, vehicleContact } from "../core/contact.ts";
import { walker } from "../core/traffic.ts";
import { net } from "./network-fixture.ts";

test("Fecha canaria, día bisiesto y horas que faltan o se repiten", () => {
  assert.ok(
    validDate("2028-02-29") &&
      !validDate("2026-02-29") &&
      !validDate("2025-13-01"),
  );
  assert.equal(localDate(Date.UTC(2026, 6, 6, 23, 15)), "2026-07-07");
  assert.equal(localDate(Date.UTC(2026, 0, 6, 23, 15)), "2026-01-06");
  const spring = sunlight("2026-03-29", 1, 37);
  assert.equal(spring.timestamp, Date.UTC(2026, 2, 29, 1, 37));
  assert.equal(timeLabel(spring), "02:37");
  assert.equal(
    sunlight("2026-10-25", 1, 37).timestamp,
    Date.UTC(2026, 9, 25, 0, 37),
  );
  assert.equal(
    sunlight("2026-10-25", 2, 3).timestamp,
    Date.UTC(2026, 9, 25, 2, 3),
  );
  assert.equal(
    sunlight("2026-06-01", 0, 15).timestamp,
    Date.UTC(2026, 4, 31, 23, 15),
  );
});

test("Sol de invierno y verano en Hoya y coordenadas de la proyección insular", () => {
  for (const [x, z, lat, lon] of [
    [45837.8, 11273.2, 28.103296875, -15.449583363],
    [45226.2, 11744.6, 28.099021057, -15.455791477],
    [51600, 55500, 27.704231841, -15.389491409],
    [4500, 31000, 27.923213375, -15.868953083],
  ]) {
    const c = coordinates({ x, z });
    assert.ok(
      Math.max(Math.abs(c.latitude - lat), Math.abs(c.longitude - lon)) <
        0.000001,
    );
  }
  for (const [day, hour, alt] of [
    ["2026-12-21", 13, 38.5],
    ["2026-06-21", 14, 85.3],
  ] as const) {
    const noon = sunlight(day, hour);
    assert.ok(
      Math.abs(noon.altitude - alt) < 0.2 &&
        noon.z > 0 &&
        Math.abs(noon.x) < 0.02,
    );
    assert.equal(sunlight(day, 20).dipped, hour === 13);
    for (const dusk of [false, true]) {
      const t = lowSun(day, dusk, central),
        sun = sunlight(day, t.hour, t.minute, central);
      assert.ok(Math.abs(sun.altitude - 1.5) < 0.24);
      assert.equal(sun.x < 0, dusk);
      assert.ok(Math.abs(Math.hypot(sun.x, sun.y, sun.z) - 1) < 1e-10);
    }
  }
});

test("Distribución asimétrica, largas y antiniebla solidarias con la carrocería", () => {
  assert.ok(
    distribution("dipped", 0.14, 0) > 0.4 &&
      distribution("dipped", -0.14, 0) === 0,
  );
  assert.ok(distribution("main", -0.05, 0.024) > 0.5);
  assert.ok(
    distribution("fog", 0.49, -0.085) >
      3 * distribution("dipped", 0.49, -0.085),
  );
  const scene = new T.Scene(),
    pair = new Headlights(scene, 2),
    model = new T.Group();
  model.position.set(45837.8, 167, 11273.2);
  model.rotation.set(0.052, -1.7, -0.034, "YXZ");
  const origin = model.position.clone().negate();
  for (const s of cars) {
    pair.place(model, origin, s.width, s.height, s.length, "dipped");
    const [a, b] = pair.lamps;
    assert.equal(a.map, b.map);
    assert.ok(
      Math.abs(a.position.distanceTo(b.position) - s.width * 0.734) < 1e-9,
    );
    assert.ok(b.position.y < a.position.y);
    assert.ok(a.target.position.y > a.position.y);
    const dir = a.target.position.clone().sub(a.position);
    assert.ok(Math.abs(dir.dot(a.shadow.camera.up)) < 1e-9);
    assert.ok(a.castShadow && a.visible && b.visible);
    const projected = a.map;
    pair.place(model, origin, s.width, s.height, s.length, undefined);
    assert.ok(
      a.visible && b.visible && a.map === projected && b.map === projected,
    );
    assert.equal(a.intensity + b.intensity, 0);
  }
  pair.dispose();
});

test("Pintura de la aproximación norte y la recta del parque en los cuatro neumáticos", () => {
  assert.equal(axisPaint.length, 63);
  const s = cars[0];
  for (const [a, b, q] of axisPaint) {
    const u = (a + b) * 0.5;
    assert.ok(axisMarked(at(u, q)) && !axisMarked(at(u, q + 0.09)));
    const edge = u > 0 ? 20021 : u < -47.4 ? 20016 : u < -41.5 ? 20017 : 20018;
    for (let i = 0; i < 4; i++) {
      const c = at(
        u - s.base * ((i < 2 ? 1 : 0) - s.staticFront),
        q + (i % 2 ? -0.5 : 0.5) * s.track,
      );
      const plane = net.contactPlane(c, edge, s);
      assert.equal(plane.patches?.[i].material, "paint");
      assert.notEqual(plane.patches?.[i ^ 1].material, "paint");
    }
  }
});

test("Luminarias simuladas entre árboles cartografiados y luces dinámicas con presupuesto fijo", () => {
  const models = new Batch(),
    ground = new Batch();
  hoyaAxis(ground, models, net, () => true);
  assert.equal(poleSites.length, 21);
  assert.equal(survey.heads.filter((s) => s.old && s.recent).length, 11);
  assert.equal(survey.heads.filter((s) => !s.old && !s.recent).length, 2);
  assert.equal(survey.heads.filter((s) => s.archive).length, 14);
  assert.ok(survey.heads.every((s) => s.old || s.recent || s.archive));
  for (const [i, [u, q, x, z]] of poleSites.entries()) {
    const lamp = models.lamps[i];
    const head = frame({ x: lamp[0], z: lamp[2] }, homeSite);
    const [a, b] = survey.heads[i].center;
    assert.ok(Math.hypot(head.u - a, head.q - b) < 0.002);
    assert.ok(Math.hypot(u - x, q - z) < 3.7);
    if (i > 0)
      assert.ok(Math.abs(a - survey.heads[i - 1].center[0] - 30) < 0.6);
  }
  assert.equal(models.lamps.length, poleSites.length);
  const points = Object.values(net.palmas!.layers)
    .flat()
    .filter(([k]) => k === "tree");
  for (const [u, q] of poleSites) {
    const p = at(u, q);
    assert.ok(Math.abs(q) > 5.6);
    for (const [, , x, z] of points)
      assert.ok(Math.hypot(x / 10 - p.x, z / 10 - p.z) > 2.7);
  }
  const scene = new T.Scene(),
    pair = new Headlights(scene, 2);
  const street = new NightStreet(scene, 2, -18, pair.pattern("dipped"));
  const origin = new T.Vector3(
    -central.x,
    -net.height(central.x, central.z),
    -central.z,
  );
  const world = {
    net,
    lamps: new Map([["hoya", models.lamps]]),
  } as unknown as World;
  const count = () =>
    scene.children.filter(
      (g) =>
        g instanceof T.SpotLight && !pair.lamps.includes(g) && g.intensity > 0,
    ).length;
  street.update(world, origin, []);
  const main = count();
  assert.ok(main >= 4 && main <= 5);
  street.update(world, origin, [{ ...at(-14, 1.56), edge: 20018 }]);
  assert.equal(count(), main + 1);
  const mounted = scene.children.length;
  street.setAltitude(5.3);
  assert.equal(count(), 0);
  assert.equal(scene.children.length, mounted);
  street.setAltitude(-12);
  street.update(world, origin, []);
  assert.equal(count(), main);
  assert.equal(scene.children.length, mounted);
  world.lamps.clear();
  street.update(world, origin, []);
  assert.equal(count(), 0);
  street.dispose();
  pair.dispose();
});

test("Desde el sur se respeta la segunda línea con el peatón y el vehículo contrario", () => {
  const start = signalSite(net, true)!;
  assert.equal(start.edge, -20021);
  for (const wet of [false, true]) {
    const c = vehicle(0, net.point(start.edge, start.t, true)),
      u = { clutch: 0, gas: 0, brake: 0, hand: false, steer: 0 };
    const lesson = new SignalLesson(net, true);
    let edge = start.edge;
    for (let n = 1; n < 36 * 120; n++) {
      const t = n * step;
      if (n % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
      lesson.drive(c, u, t);
      lesson.move(t);
      advance(c, u, net.contactPlane(c, edge, cars[0]), wet);
      const other = lesson.actors[0];
      assert.ok(other.edge > 0 && frame(other).q > 1);
      assert.equal(vehicleContact(c, other, cars[trafficModel(0)]), undefined);
      const foot = walker(net, -20019, t + signalOffset);
      if (foot)
        assert.equal(
          vehicleContact(c, foot, { width: 0.66, length: 0.58 }),
          undefined,
        );
      lesson.check(c, t, false, t > 0.71);
      if (lesson.attempt.passed)
        assert.equal(lightTime(central, t + signalOffset).color, "green");
      if (t === 15)
        assert.ok(Math.abs(lightPosition(c, central, -1).gap - 1.65) < 0.12);
    }
    const a = lesson.attempt;
    assert.ok(
      a.done &&
        !a.error &&
        a.waiting > 15 &&
        a.night!.dippedSeconds > 30 &&
        a.speed < 26,
    );
  }
});

test("La práctica nocturna detecta apagado, largas y antiniebla incluso tras detenerse", () => {
  for (const [active, high, fog, why] of [
    [false, false, false, /sin luces/],
    [true, true, false, /Largas/],
    [true, false, true, /solo el alumbrado/],
  ] as const) {
    const lesson = new SignalLesson(net, true),
      c = vehicle(0, at(60, -1.56));
    c.yaw -= Math.PI;
    lesson.check(c, 0, false);
    assert.equal(lesson.attempt.error, "");
    c.v = 2;
    lesson.check(c, 1, false, true);
    c.v = 0;
    lesson.check(c, 2, false, active, high, fog);
    assert.match(lesson.attempt.error, why);
  }
});
