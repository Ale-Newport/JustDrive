import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { busPaths, busBody, Bus } from "../core/transit.ts";
import { busSite, BusLesson } from "../core/bus-lesson.ts";
import { angle, distance } from "../core/network.ts";
import { schoolCurb, local, offset } from "../core/parking.ts";
import { schoolParking, yardFence } from "../apps/web/albahaca.ts";
import { hullContact, vehicleContact, trafficModel } from "../core/contact.ts";
import { Traffic } from "../core/traffic.ts";
import { albahaca, curb, laneCentre, schoolPaint } from "../core/saramago.ts";
import { advance, step, cars, vehicle } from "../core/vehicle.ts";
import survey from "../core/transit.json";
import { venues, approach } from "../core/venues.ts";

const paths = busPaths(net);
const remote = { x: 0, z: 0, yaw: 0 };
const dt = 1 / 30;

test("La 35 enlaza las diez paradas en el orden de sus relaciones dirigidas", () => {
  assert.equal(paths.length, 2);
  assert.equal(busPaths(net), paths);
  for (const path of paths) {
    const route = survey.routes[path.direction];
    assert.deepEqual(
      path.stops.map((s) => s.ref),
      path.direction ? [506, 403, 606, 670, 608] : [595, 663, 597, 404, 454],
    );
    assert.deepEqual(
      [...new Set(path.edges.map((i) => net.way(i)[0]))],
      route.ways,
    );
    assert.ok(path.length > 1770 && path.length < 1790);
    for (const [j, edge] of path.edges.entries()) {
      if (j) assert.ok(net.choices(path.edges[j - 1]).includes(edge));
    }
    for (const s of path.stops) {
      const p = path.at(s.station);
      assert.ok(local(s, p).right > 0);
      assert.ok(distance(s, p) < 9);
    }
    const b = path.at(
      path.stops.find((s) => s.ref === 663 || s.ref === 670)!.station,
    );
    assert.ok(Math.abs(local(b, albahaca).right) > 4);
    assert.ok(
      local(b, albahaca).along > survey.crossings[0].hi + busBody.length / 2,
    );
  }
});
test("Los 24 centros de pintura y sus huecos son distintos para los neumáticos", () => {
  for (const cross of survey.crossings) {
    assert.equal(cross.stripes.length, 12);
    const d = (cross.hi + cross.lo) / 2;
    for (const q of cross.stripes) {
      const p = offset(albahaca, d, q);
      assert.ok(schoolPaint(p));
      assert.ok(!schoolPaint(offset(p, 0, 0.45)));
      const spec = cars[0];
      const car = offset(
        p,
        -spec.base * (1 - spec.staticFront),
        spec.track / 2,
      );
      const contact = net.contactPlane(car, 30835, spec);
      assert.equal(contact.patches![0].material, "paint");
      assert.equal(
        contact.patches![1].material,
        q + spec.track > laneCentre + curb ? "paving" : "asphalt",
      );
    }
  }
});
test("Dos trayectos completos con frenada, apertura inmóvil, arrodillamiento y salida señalizada", () => {
  const parked = schoolParking(net);
  assert.equal(parked.length, 13);
  for (const path of paths) {
    const service = new Bus(path);
    const called = new Map<number, number>();
    const opened = new Set<number>();
    const indicated = new Set<number>();
    for (let i = 0; i < 12000; i++) {
      const a = service.actor;
      const old = { ...a };
      service.tick(dt, net, remote, 0, [], [], () => false);
      assert.ok(a.travel >= old.travel && distance(old, a) < 0.33);
      assert.ok(Math.abs(angle(old.yaw - a.yaw)) < 0.055);
      assert.ok(Math.abs(a.steer) < 0.81);
      assert.ok((a.v - old.v) / dt <= 1.23 && (a.v - old.v) / dt >= -2.7);
      if (a.platform !== undefined) {
        const ref = a.platform;
        called.set(ref, (called.get(ref) ?? 0) + 1);
        if (a.doors === 1 && a.kneel === 1) opened.add(ref);
        if (a.indicator === -1 && a.doors === 0) indicated.add(ref);
        assert.equal(a.v, 0);
        assert.ok(a.braking);
      }
      if (a.v > 0) assert.equal(a.doors + a.kneel, 0);
      for (const p of parked)
        assert.equal(hullContact(p, cars[p.index], a, busBody), undefined);
      const { along } = local(a, albahaca);
      if (along > 0 && along < 130) {
        for (const f of [-1, 1])
          for (const q of [-1, 1]) {
            const corner = local(
              offset(a, (f * busBody.length) / 2, (q * busBody.width) / 2),
              albahaca,
            );
            if (corner.along > 0)
              assert.ok(Math.abs(corner.right - laneCentre) < curb);
          }
      }
    }
    assert.deepEqual(
      [...called.keys()],
      path.stops.map((s) => s.ref),
    );
    assert.equal(opened.size, 5);
    assert.deepEqual(indicated, opened);
    for (const n of called.values()) assert.ok(Math.abs(n * dt - 9) < 0.04);
    assert.equal(service.actor.v, 0);
    assert.ok(service.actor.travel > path.length - 28.1);
  }
});
test("La guagua guarda distancia y espera si alguien está pasando junto a las puertas", () => {
  for (const path of paths) {
    const stop = path.stops.find(
        (s) => s.ref === 663 || s.ref === 670,
      )!.station,
      lead = vehicle(0, path.at(stop - 32));
    const run = new Bus(path, stop - 70, 7.5);
    for (let i = 0; i < 600; i++) {
      run.tick(dt, net, lead, path.at(stop - 32).edge, [], [], () => false);
      assert.equal(vehicleContact(lead, run.actor, busBody), undefined);
    }
    assert.equal(run.actor.v, 0);
    assert.ok(stop - run.actor.travel > 40);
    const wait = new Bus(path, stop);
    const overtaking = vehicle(0, offset(wait.actor, -1, -2.62));
    for (let i = 0; i < 450; i++)
      wait.tick(dt, net, overtaking, wait.actor.edge, [], [], () => false);
    assert.equal(wait.actor.travel, stop);
    assert.equal(wait.actor.indicator, -1);
    for (let i = 0; i < 250; i++)
      wait.tick(dt, net, remote, 0, [], [], () => false);
    assert.ok(wait.actor.travel > stop + 24);
  }
});
test("La 35 espera al ciclista que llega por detrás al cerrar las puertas y se reincorpora cuando pasa", () => {
  for (const path of paths) {
    const stop = path.stops.find(
      (s) => s.ref === 663 || s.ref === 670,
    )!.station;
    const run = new Bus(path, stop);
    const origin = path.at(stop);
    const tick = (along: number) => {
      const rider = { ...offset(origin, along, -2.36), v: 4.5 };
      run.tick(dt, net, remote, 0, [], [], () => false, true, [rider]);
    };
    for (let i = 0; i < 9 * 30; i++) tick(-10 - (9 - i * dt) * 4.5);
    for (let i = 0; i < 240; i++) {
      const along = -10 + i * dt * 4.5;
      tick(along);
      if (along < 6.7) {
        assert.equal(run.actor.travel, stop);
        assert.equal(run.actor.v, 0);
      }
    }
    assert.ok(run.actor.travel > stop + 6);
  }
});

test("La 35 espera hasta que la esquina trasera de un coche oblicuo deja libre su carril en La Feria", () => {
  // The tail of this west-to-north turn still overlaps the swept area
  // even when the centre is over 2.9 m from the bus lane.
  const car = {
    x: 46048.84,
    z: 10900.23,
    yaw: -1.21,
    slot: 10,
    edge: -56420,
    v: 0,
  };
  const run = new Bus(paths[0], 103.9, 0);
  for (let n = 0; n < 240; n++) {
    run.tick(dt, net, remote, 0, [car], [], () => false);
    assert.equal(
      hullContact(run.actor, busBody, car, cars[trafficModel(car.slot)]),
      undefined,
    );
  }
  assert.equal(run.actor.v, 0);
  assert.ok(run.actor.travel < 105);
  for (let n = 0; n < 240; n++)
    run.tick(dt, net, remote, 0, [], [], () => false);
  assert.ok(run.actor.travel > 120);
});
test("El agente deja el paso ocupado libre y arranca cuando termina el cruce", () => {
  for (const path of paths) {
    const zebra = path.crossings.find(
      (c) =>
        c.station > 200 &&
        path.stops.every((stop) => Math.abs(stop.station - c.station) > 56),
    )!;
    const run = new Bus(path, zebra.station - 41, 7.9);
    for (let i = 0; i < 450; i++)
      run.tick(dt, net, remote, 0, [], [], (edge) => edge === zebra.edge);
    assert.equal(run.actor.v, 0);
    assert.ok(zebra.station - run.actor.travel > busBody.length / 2 + 3.75);
    for (let i = 0; i < 250; i++)
      run.tick(dt, net, remote, 0, [], [], () => false);
    assert.ok(run.actor.travel > zebra.station + 5.3);
  }
});
test("La envolvente física incluye el voladizo de la guagua", () => {
  const p = paths[1].at(paths[1].stops.find((s) => s.ref === 670)!.station);
  const player = vehicle(0, offset(p, -6.8, 0));
  assert.ok(vehicleContact(player, p, busBody));
  assert.equal(vehicleContact(player, p, cars[0]), undefined);
});
test("Encuentros con tráfico en ambas salidas y descarga fuera del barrio", () => {
  for (const v of venues.slice(6, 8)) {
    const { edge, t } = approach(net, v.name)!;
    const p = net.point(edge, t, true);
    for (let seed = 0; seed < 12; seed++) {
      const traffic = new Traffic(net, (seed % 3) + 1, seed),
        served = new Set();
      for (let i = 0; i < 1080; i++) {
        if (i % 30 === 0) traffic.populate(p);
        traffic.tick(dt, i * dt, p, edge);
        const buses = traffic.service.actors;
        assert.equal(buses.length, 2);
        for (const a of buses) {
          if (a.platform) served.add(a.platform);
          for (const [j, c] of traffic.agents.entries())
            assert.equal(
              hullContact(c, cars[trafficModel(j)], a, busBody),
              undefined,
            );
          assert.equal(hullContact(a, busBody, p, cars[0]), undefined);
        }
        assert.equal(
          hullContact(buses[0], busBody, buses[1], busBody),
          undefined,
        );
      }
      assert.deepEqual(served, new Set([663, 670]));
      traffic.populate(remote);
      assert.equal(traffic.service.runs.length, 0);
    }
    const silent = new Traffic(net, 0, 35);
    silent.populate(p);
    assert.equal(silent.participants.length, 0);
  }
});
function exercise(wet: boolean, delay = 0) {
  const site = busSite(net)!,
    c = vehicle(0, net.point(site.edge, site.t, true)),
    u = { steer: 0, gas: 0, brake: 0, clutch: 0, hand: false };
  const lesson = new BusLesson(site, c);
  const traffic = new Traffic(net, 0, 35);
  traffic.service.runs = [lesson.lead, lesson.opposite];
  for (let i = 1; i <= 120 * (38 + delay); i++) {
    lesson.drive(c, u, i * step - delay);
    lesson.waitForDriver();
    if (i % 4 === 0) traffic.tick(dt, i * step, c, site.edge);
    advance(c, u, net.contactPlane(c, site.edge, cars[0]), wet, false, false);
    for (const a of traffic.service.actors)
      assert.equal(vehicleContact(c, a, busBody), undefined);
    lesson.check(c, false);
  }
  return lesson.attempt;
}
test("El ejercicio funciona en seco, con lluvia y con una salida demorada", () => {
  for (const result of [exercise(false), exercise(true), exercise(true, 22)]) {
    assert.ok(result.done);
    assert.ok(Math.abs(result.stop! - 5) < 0.2);
    assert.ok(result.wait > 9 && result.wait < 12);
    assert.ok(result.margin > 1.8 && result.margin < 2.4);
  }
});
test("No se concede el objetivo al saltarse la espera, avanzar antes o chocar", () => {
  const site = busSite(net)!,
    c = vehicle(0, net.point(site.edge, site.t, true));
  for (const reason of ["Sin espera", "Avance antes", "Contacto"]) {
    const l = new BusLesson(site, c);
    if (reason === "Avance antes") {
      l.attempt.stop = 6;
    }
    const car = vehicle(0, offset(albahaca, 23, -1.7));
    car.yaw += Math.PI;
    l.check(car, reason === "Contacto");
    assert.ok(l.attempt.error?.startsWith(reason));
    assert.ok(!l.attempt.done);
  }
});

test("Las doce carrocerías rozan cada bordillo por el flanco y pueden pasar por el rebaje", () => {
  for (const [index, spec] of cars.entries())
    for (const sign of [-1, 1]) {
      const at = (d: number, q: number) =>
        vehicle(
          index,
          offset(
            albahaca,
            d,
            laneCentre +
              sign * (curb - spec.track / 2 - spec.width * 0.067 + q),
          ),
        );
      assert.equal(schoolCurb(at(75, -0.08)), undefined);
      const hit = schoolCurb(at(75, 0.035))!;
      assert.ok(Math.abs(hit.depth - 0.035) < 0.0001);
      assert.ok(sign * hit.nx < -0.95);
      assert.equal(schoolCurb(at(0, 0.035)), undefined);
    }
});

test("Las siluetas del recinto occidental quedan detrás de la valla de Albahaca", () => {
  assert.equal(survey.yard.length, 14);
  for (const [i, p] of survey.yard.entries()) {
    for (const u of [-0.5, 0.5])
      for (const q of [-1.24, 1.24]) {
        const corner = local(offset(p, u * p.length, q), albahaca);
        assert.ok(corner.right < yardFence - 0.1);
      }
    for (const o of survey.yard.slice(i + 1))
      assert.equal(
        hullContact(p, { length: p.length, width: 2.43 }, o, {
          length: o.length,
          width: 2.43,
        }),
        undefined,
      );
  }
});
