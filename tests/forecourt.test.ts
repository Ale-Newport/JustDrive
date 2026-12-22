import { test } from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { net, binary } from "./network-fixture.ts";
import {
  forecourt,
  sideRows,
  padArea,
  slot,
  pad,
  padCars,
  padLocal,
  fixtures,
  forecourtBuilding,
  boundary,
  padPavement,
  padPaint,
  serviceWays,
} from "../core/forecourt.ts";
import { advance, vehicle, cars, shift, step } from "../core/vehicle.ts";
import { bodyCenter, hullContact, vehicleContact } from "../core/contact.ts";
import { scanBumper } from "../core/proximity.ts";
import { offset, padCurb } from "../core/parking.ts";
import { approach, venues } from "../core/venues.ts";
import {
  reversePose,
  reverseSite,
  bayGaps,
  ReverseBayLesson,
} from "../core/reverse-bay.ts";
import { idleConverter } from "../core/converter.ts";
import { Batch } from "../apps/web/world.ts";
import { buildForecourt } from "../apps/web/forecourt.ts";

const idle = { gas: 0, brake: 0, hand: false, clutch: 0, steer: 0 };
test("Las cinco huellas encajan en el mosaico de Siete Palmas. La malla aguanta ambos niveles y lluvia", () => {
  const rows = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_12")),
  ) as number[][];
  assert.deepEqual(
    rows
      .map(forecourtBuilding)
      .filter((i) => i >= 0)
      .sort(),
    [0, 1, 2, 3, 4],
  );
  for (const { ring } of forecourt.buildings) {
    const copy = ring.slice();
    copy[3]++;
    assert.equal(forecourtBuilding(copy), -1);
  }
  for (const wet of [true, false]) {
    const ground = new Batch(),
      props = new Batch(),
      shop = new Batch();
    buildForecourt(ground, props, new Group(), net, wet, !wet, shop);
    for (const b of [ground, props, shop]) {
      assert.ok(b.xyz.length > 144 && b.xyz.every(Number.isFinite));
      assert.equal(b.xyz.length % 9, 0);
    }
    assert.equal(props.lamps.length, 6);
  }
});

test("Los 29 segmentos de los ocho viales de servicio permiten circular sin invadir las isletas ni los coches aparcados", () => {
  const edges = [...net.near(45150, 12045, 120)].filter((i) =>
    serviceWays.has(net.way(i)[0]),
  );
  assert.equal(edges.length, 29);
  assert.equal(new Set(edges.map((i) => net.way(i)[0])).size, 8);
  for (const [index, edge] of [
    [20, 213467],
    [21, 213476],
  ])
    assert.equal(approach(net, venues[index].name)?.edge, edge);
  for (const edge of edges)
    for (let k = 0; k <= 30; k++) {
      const p = net.point(edge, k / 30, true);
      for (const i of cars.keys()) {
        const c = vehicle(i, p);
        assert.equal(padCurb(c), undefined, "bordillo " + edge);
        for (const f of fixtures)
          assert.equal(vehicleContact(c, f, f), undefined, "poste " + edge);
        for (const b of padCars)
          assert.equal(
            vehicleContact(c, b, cars[b.index]),
            undefined,
            "coche " + edge,
          );
      }
    }
  assert.equal(padCars.length, 17);
  for (const [j, g] of padCars.entries()) {
    assert.ok(padPavement(g));
    for (const p of padCars.slice(j + 1))
      assert.equal(hullContact(g, cars[g.index], p, cars[p.index]), undefined);
  }
});
test("La pintura de la retícula se distingue del hormigón en las huellas y el bordillo protege el perímetro", () => {
  const s = cars[0];
  for (let i = 0; i < 7; i++) {
    const p = pad(forecourt.pitch * i, -1.74, -Math.PI / 2);
    assert.ok(padPaint(p));
    assert.ok(!padPaint(offset(p, 0, 0.17)));
    const c = offset(p, -s.base * (1 - s.staticFront), s.track / 2);
    const patches = net.contactPlane(c, 213476, s).patches!;
    assert.equal(patches[0].material, "paint");
    assert.equal(patches[1].material, "concrete");
    assert.equal(patches[2].material, "paint");
    assert.equal(patches[3].material, "concrete");
  }
  const seg = boundary[12];
  const p = { x: seg.x, z: seg.z, yaw: Math.atan2(-seg.nz, -seg.nx) };
  assert.ok(
    padCurb(vehicle(0, offset(p, -s.base * (1 - s.staticFront) - 0.08, 0))),
  );
  assert.ok(!padPavement(offset(p, 1, 0)));
  assert.ok(padPavement(offset(p, -1, 0)));
});
test("La carrocería y el radar detectan las tres isletas y cuatro postes en su posición dibujada", () => {
  const s = cars[0];
  assert.equal(fixtures.length, 7);
  for (const f of fixtures) {
    const p = offset(
      f,
      (f.length + s.length) / 2 + (s.staticFront - 0.5) * s.base,
      0,
    );
    const clear = vehicle(0, offset(p, 0.8, 0));
    assert.equal(vehicleContact(clear, f, f), undefined);
    const r = scanBumper(clear, net, 213467, [], []);
    assert.ok(r.nearest > 0.79 && r.nearest < 1.17);
    assert.ok(vehicleContact(vehicle(0, offset(p, -0.04, 0)), f, f));
  }
});

test("El par del convertidor decae al sincronizarse, con transferencia sin ganancia neta de potencia", () => {
  for (const rpm of [650, 850, 1220, 1450]) {
    let last = Infinity;
    for (let n = -25; n <= 100; n++) {
      const turbine = (rpm * n) / 100;
      const a = idleConverter(rpm, turbine, 230);
      assert.ok(a.watts >= 0 && a.output >= a.pump && a.output <= last);
      assert.ok(
        Math.abs(
          ((rpm * a.pump - turbine * a.output) * Math.PI) / 30 - a.watts,
        ) < 1e-8,
      );
      last = a.output;
    }
    assert.equal(last, 0);
  }
  assert.equal(idleConverter(0, 0, 230).watts, 0);
});
test("D y R tras selección explícita, inmovilidad con freno y desconexión del convertidor al pasar a N", () => {
  for (const [i, s] of cars.entries())
    if (s.auto)
      for (const gear of [-1, 1]) {
        const c = vehicle(i, slot);
        for (let t = 0; t < 240; t++) advance(c, idle, 0);
        assert.equal(c.dist, 0);
        assert.equal(c.converterJoules, 0);
        shift(c, gear, 0);
        for (let t = 0; t < 240; t++) advance(c, { ...idle, brake: 0.6 }, 0);
        assert.equal(c.dist, 0);
        const stall = c.converterWatts;
        if (!s.ev) {
          const neutral = vehicle(i, slot);
          shift(neutral, 0, 0);
          for (let t = 0; t < 480; t++)
            advance(neutral, { ...idle, brake: 0.6 }, 0);
          assert.ok(c.energy < neutral.energy);
        }
        for (let t = 0; t < 600; t++) advance(c, idle, 0);
        if (s.ev) {
          assert.equal(c.dist, 0);
          assert.equal(c.converterJoules, 0);
        } else {
          assert.ok(c.v * gear > 0.5 && c.v * gear < 1.35);
          assert.ok(stall > c.converterWatts && c.converterWatts > 0);
        }
        const heat = c.converterJoules;
        shift(c, 0, 0);
        advance(c, idle, 0);
        assert.equal(c.converterWatts, 0);
        assert.equal(c.converterJoules, heat);
      }
});

test("Tercera plaza de Siete Palmas, a 120 Hz en seco y mojado, con asistencia de frenado solo en la demostración", () => {
  const site = reverseSite(net)!;
  assert.equal(site.edge, 213476);
  const s = cars[0];
  for (const wet of [false, true])
    for (const demo of [false, true]) {
      const c = vehicle(0, reversePose()),
        a = new ReverseBayLesson(),
        u = { ...idle };
      assert.ok(Math.abs(padLocal(bodyCenter(c, s)).v + 8.25) < 1e-7);
      let stop = Infinity;
      for (let i = 1; i <= 14 * 120 && !a.attempt.done; i++) {
        if (demo) a.drive(c, u, i * step);
        else {
          if (i === 125) shift(c, -1, 0);
          u.hand = i < 185;
          u.brake = Math.max(
            0,
            Math.min(1, u.brake + step * (i < 270 || i >= stop ? 4.8 : -4.8)),
          );
          if (i === stop + 110) {
            assert.equal(c.v, 0);
            shift(c, 0, 0);
            c.park = true;
          }
        }
        advance(c, u, net.contactPlane(c, site.edge, s), wet);
        const contact =
          !!padCurb(c) ||
          padCars.some((g) => !!vehicleContact(c, g, cars[g.index]));
        a.check(c, u, contact);
        if (i % 12 === 1 && a.prompt(c, u).startsWith("Frena"))
          stop = Math.min(i + 24, stop);
        assert.ok(padPavement(c));
      }
      const b = a.attempt;
      assert.ok(b.done && !b.error && b.inside && b.held >= 0.999);
      assert.ok(b.maxSpeed < 10 && b.reverse > 5.4 && b.reverse < 6);
      assert.ok(b.side > 0.33 && b.front > 0.14 && b.rear > 0.14);
      assert.equal(c.v, 0);
      console.log("Batería", {
        wet,
        demo,
        travel: b.reverse,
        max: b.maxSpeed,
        side: b.side,
        front: b.front,
        rear: b.rear,
      });
    }
});

test("La marcha atrás requiere freno al engranar, rotación y márgenes válidos y detención asegurada", () => {
  const s = cars[0],
    p = offset(slot, (s.staticFront - 0.5) * s.base, 0);
  assert.equal(bayGaps(vehicle(0, p)).inside, true);
  assert.equal(bayGaps(vehicle(0, { ...p, yaw: p.yaw + 0.21 })).inside, false);
  for (const kind of [
    "acelerar",
    "freno",
    "contacto",
    "línea lateral",
    "fondo",
    "10 km/h",
    "quieto",
  ]) {
    const start =
      kind === "línea lateral"
        ? offset(p, 0, 0.4)
        : kind === "fondo"
          ? offset(p, -0.4, 0)
          : p;
    const c = vehicle(0, start),
      a = new ReverseBayLesson();
    shift(c, -1, 0);
    if (kind === "10 km/h") c.v = -3.1;
    for (let i = 0; i < 120; i++)
      a.check(
        c,
        {
          ...idle,
          gas: kind === "acelerar" ? 0.6 : 0,
          brake: kind === "freno" ? 0 : 1,
          hand: true,
        },
        kind === "contacto",
      );
    assert.ok(!a.attempt.done);
    if (kind !== "quieto")
      assert.ok(a.attempt.error.includes(kind), a.attempt.error);
  }
});

test("Quince divisorias laterales de Siete Palmas con el eje en la pintura y los siete coches centrados entre marcas", () => {
  let count = 0,
    parked = 0;
  for (const { name, start, end, models } of sideRows) {
    const row = forecourt.sides[name];
    assert.ok(row.support.every((n) => n >= 10));
    const run = (start + end) / 2;
    for (let i = 0; i < 5; i++) {
      const n = row.first + i * row.pitch + (run - row.mid) * row.slope;
      const point = (d: number) =>
        name === "south" ? pad(n + d, run) : pad(run, n + d);
      const p = point(0);
      assert.ok(padPavement(p) && padPaint(p));
      assert.ok(!padPaint(point(0.29)));
      assert.ok(padArea(p, p.yaw, 0.205) > 0);
      if (models[i] >= 0) {
        const car = point(row.pitch * 0.5);
        assert.ok(
          padCars.some(
            (q) =>
              q.index === models[i] &&
              Math.hypot(car.x - q.x, car.z - q.z) < 0.001,
          ),
        );
        parked++;
      }
      count++;
    }
  }
  assert.equal(parked, 7);
  assert.equal(count, 15);
});
