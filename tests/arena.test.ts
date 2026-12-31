import type { Patch } from "../core/surface.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import {
  brakeFactor,
  cars,
  vehicle,
  advance,
  restoreVehicle,
  step,
} from "../core/vehicle.ts";
import { hullContact, vehicleContact } from "../core/contact.ts";
import { Traffic } from "../core/traffic.ts";
import { footstep } from "../core/walker-motion.ts";
import {
  CycleTraffic,
  riderStep,
  RainLesson,
  riderSize,
} from "../core/cycling.ts";
import {
  arenaSite,
  arenaPaint,
  atCourt,
  coordinates,
  cycleAxis,
  cycleLine,
  curb,
  crossingU,
  matias,
  zebra,
  westCurb,
} from "../core/matias.ts";
import { arenaCurb, wheelExtent } from "../core/parking.ts";
import { venues, approach } from "../core/venues.ts";
import plan from "../core/matias.json";
const idle = { gas: 0, brake: 0, clutch: 0, steer: 0, hand: false };
const pedal = { ...idle, brake: 1 };
const base = { x: 0, z: 0, yaw: 0 };
const pose = (u: number, q: number) => ({ ...atCourt(u, q), yaw: matias.yaw });
test("La presión se establece y cae de forma continua, incluso en parado", () => {
  const c = vehicle(0, base);
  c.gear = 0;
  for (let i = 0; i < 6; i++) advance(c, pedal, 0);
  assert.ok(Math.abs(c.pressure - 1 + Math.exp(-0.05 / 0.048)) < 1e-8);
  const initial = c.pressure;
  for (let i = 0; i < 6; i++) advance(c, idle, 0);
  assert.ok(Math.abs(c.pressure - initial * Math.exp(-0.05 / 0.031)) < 1e-8);
  for (const tyre of c.tyres) {
    assert.equal(tyre.brakeTemp, 20);
    assert.equal(tyre.brakePower, 0);
    tyre.brakeTemp = 180;
  }
  for (let i = 0; i < 1200; i++) advance(c, pedal, 0);
  assert.ok(
    Math.abs(c.tyres[0].brakeTemp - (20 + 160 * Math.exp(-0.028))) < 1e-5,
  );
  const old = JSON.parse(JSON.stringify(c));
  delete old.pressure;
  delete old.tyres[1].brakeTemp;
  const retry = restoreVehicle(old);
  assert.equal(retry.pressure, 0);
  assert.equal(retry.tyres[1].brakeTemp, 20);
  assert.equal(retry.tyres[0].brakeTemp, c.tyres[0].brakeTemp);
});
test("El par de freno calienta cada disco según el trabajo y disminuye por sobretemperatura", () => {
  function stop(speed: number, temp: number, wet = false) {
    const c = vehicle(0, base);
    c.gear = 0;
    c.v = speed / 3.6;
    const energy = cars[0].mass * c.v ** 2 * 0.5;
    for (const t of c.tyres) t.brakeTemp = temp;
    let work = 0;
    for (let n = 0; n < 1400 && c.v > 0; n++) {
      advance(c, pedal, 0, wet);
      for (const t of c.tyres) {
        assert.ok(t.brakePower >= 0);
        work += t.brakePower * step;
      }
    }
    assert.equal(c.v, 0);
    assert.ok(work > 0.91 * energy && work < energy * 1.03);
    const [fl, fr, rl, rr] = c.tyres.map((t) => t.brakeTemp);
    assert.ok(fl > rl && fl === fr && rl === rr);
    console.log({ speed, temp, wet, metres: c.dist, fl, rl, work });
    return c.dist;
  }
  assert.equal(brakeFactor(340), 1);
  assert.ok(brakeFactor(1000) > 0.57 && brakeFactor(1000) < 0.59);
  const dry = stop(60, 20),
    wet = stop(60, 20, true),
    cold = stop(100, 20),
    hot = stop(100, 580);
  assert.ok(wet > dry * 1.33 && cold > dry * 2.35 && hot > cold * 1.4);
});
test("La recuperación eléctrica y la rueda bloqueada no calientan el disco por la energía del neumático", () => {
  const c = vehicle(
    cars.findIndex((s) => s.ev),
    base,
  );
  c.v = 16;
  c.energy -= 5;
  const before = c.energy;
  for (let i = 0; i < 120; i++) advance(c, idle, 0);
  assert.ok(c.energy > before);
  assert.ok(c.tyres.every((t) => t.brakeTemp === 20));
  for (let i = 0; i < 25; i++) advance(c, { ...idle, hand: true }, 0);
  assert.ok(c.tyres.slice(2).every((t) => t.omega === 0 && t.brakePower === 0));
});
test("Pasos y recorridos laterales de Matías Vega Guerra comparten posición y material", () => {
  const site = arenaSite(net)!;
  assert.equal(site.edge, 211889);
  assert.equal(approach(net, venues[8].name)?.edge, site.edge);
  assert.equal(net.controls.get(net.to(site.edge))?.[1], zebra.node);
  assert.equal(plan.track.length, 48);
  for (const [u, q] of plan.track) assert.equal(cycleAxis(u), q);
  for (let u = 38; u < 572; u += 0.5) {
    const a = cycleLine(u, 1),
      b = cycleLine(u, -1);
    assert.ok(Math.abs(coordinates(a).q - coordinates(b).q - 1.05) < 1e-7);
    assert.ok(coordinates(b).q - 0.325 > curb(u));
    assert.equal(hullContact(a, riderSize, b, riderSize), undefined);
  }
  for (const q of zebra.centres) {
    assert.ok(arenaPaint(atCourt(crossingU, q)));
    assert.ok(!arenaPaint(atCourt(crossingU, q + 0.47)));
    assert.ok(!arenaPaint(atCourt(zebra.lo - 0.3, q)));
    const fl: Patch = net.contactPlane(
      pose(335, q + cars[0].track * 0.5),
      site.edge,
      cars[0],
    ).patches![0];
    assert.equal(fl.material, "paint");
  }
});
test("Las doce carrocerías tocan los bordillos, pueden pasar por el rebaje y caben en el carril", () => {
  for (const [i, s] of cars.entries())
    for (const k of [-1, 1]) {
      const at = (u: number, v: number) =>
        vehicle(
          i,
          pose(
            u,
            (k > 0 ? curb(u) : westCurb(u)) -
              k * (s.track * 0.5 + wheelExtent(s, 0) - v),
          ),
        );
      assert.equal(arenaCurb(at(120, -0.05)), undefined);
      assert.ok(Math.abs(arenaCurb(at(120, 0.04))!.depth - 0.04) < 1e-5);
      assert.equal(arenaCurb(at(335.98, 0.02)), undefined);
      for (let n = 55; n < 330; n += 10)
        assert.equal(arenaCurb(vehicle(i, pose(n, 1.56 * k))), undefined);
    }
});
test("Matías · el paso central espera a la parte trasera de la guagua y concede la vuelta después de la pausa", () => {
  const sim = new CycleTraffic();
  const observer = pose(crossingU - 25, -22);
  const bus = pose(crossingU + 6, 1.3);
  const crossings: number[] = [];
  let moving = false;
  for (let n = 0; n < 30 * 83; n++) {
    sim.tick(net, 1 / 30, n / 30, observer, [], 1, n < 160 ? [bus] : []);
    const a = sim.person;
    if (n >= 45 && n < 160) {
      assert.ok(a && !a.walking);
      assert.equal(footstep(a, 3), a);
    }
    if (a?.walking && !moving) {
      crossings.push(Math.sign(Math.sin(a.yaw - matias.yaw)));
      const b = footstep(a, 3);
      assert.ok(b.progress > a.progress && b.progress - a.progress < 0.003);
    }
    moving = !!a?.walking;
    if (!a) continue;
    for (let i = 0; i < 4; i++)
      for (const r of sim.riders)
        assert.equal(
          hullContact(riderStep(r, i), riderSize, footstep(a, i), {
            length: 0.39,
            width: 0.46,
          }),
          undefined,
        );
  }
  assert.deepEqual(crossings, [-1, 1, -1]);
});
test("Matías · la bici frena antes de girar y rueda entre decisiones sin alterar la trayectoria guardada", () => {
  const sim = new CycleTraffic(),
    eye = pose(515, -22);
  let speed = 0,
    turned = false;
  for (let i = 0; i < 30 * 38; i++) {
    sim.tick(net, 1 / 30, i / 30, eye, [], 3);
    const a = sim.riders.find((r) => r.id === 6)!;
    const before = { ...a };
    if (i) assert.ok(Math.abs(a.v - speed) <= 3.1 / 30 + 1e-8);
    speed = a.v;
    const next = riderStep(a, i * 4 + 3);
    if (speed > 0.4) assert.ok(next.travel > a.travel);
    assert.deepEqual(a, before);
    if (a.turn !== undefined) assert.ok(speed < 0.55);
    if (a.dir === -1) turned = true;
  }
  assert.ok(turned);
});
test("Dos ciclistas ceden el paso con lluvia, esperan en ambos sentidos y arrancan tras el peatón", () => {
  const start = arenaSite(net)!;
  const c = vehicle(0, net.point(start.edge, start.t, true)),
    input = { ...idle };
  const traffic = new Traffic(net, 0, 4);
  const lesson = (traffic.cycles.lesson = new RainLesson());
  const waiting = new Set<number>(),
    departed = new Set<number>();
  let edge = start.edge;
  const foot = { length: 0.39, width: 0.46 };
  for (let n = 1; n < 120 * 33; n++) {
    lesson.drive(c, input, n * step);
    if (n % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
    if (n % 4 === 0) traffic.tick(4 * step, n * step, c, edge);
    advance(c, input, net.contactPlane(c, edge, cars[0]), true);
    assert.equal(arenaCurb(c), undefined);
    const { riders, person } = traffic.cycles;
    for (const rider of riders) {
      if (rider.v === 0) waiting.add(rider.dir);
      if (lesson.attempt.clear && rider.v > 2) departed.add(rider.dir);
      assert.equal(vehicleContact(c, rider, riderSize), undefined);
      if (person)
        assert.equal(hullContact(rider, riderSize, person, foot), undefined);
    }
    if (person) assert.equal(vehicleContact(c, person, foot), undefined);
    lesson.check(c, n * step > 0.52, n * step > 1.17, false);
  }
  console.log(lesson.attempt);
  assert.deepEqual(waiting, new Set([1, -1]));
  assert.deepEqual(waiting, departed);
  const { stop, done, waiting: held, speed } = lesson.attempt;
  assert.ok(
    stop! > 2 && stop! < 5 && done && held > 10.7 && held < 11.2 && speed < 30,
  );
});
test("No se concede el objetivo al salir sin visibilidad, invadir el paso o avanzar durante el cruce", () => {
  for (const problem of ["Luces", "Limpia", "Contacto", "Cruce", "Espera"]) {
    const c = vehicle(0, pose(problem === "Cruce" ? 334 : 329, 1.55));
    c.dist = 14;
    const l = new RainLesson();
    for (let n = 0; n < 93; n++)
      l.check(
        c,
        problem !== "Luces",
        problem !== "Limpia",
        problem === "Contacto",
      );
    if (problem === "Espera") {
      assert.ok(l.attempt.stop !== undefined && !l.attempt.error);
      c.v = 0.47;
      l.check(c, true, true, false);
    }
    assert.ok(l.attempt.error && !l.attempt.done);
  }
});
test("La fachada occidental y las filas interiores coinciden con las huellas OSM", async () => {
  const { Batch } = await import("../apps/web/world.ts");
  const { westBuilding, frontage, courts, isWest, cemeteryRow } =
    await import("../apps/web/matias.ts");
  const rows: number[][] = ["44_11", "45_11"].flatMap((k) =>
    JSON.parse(new TextDecoder().decode(binary("tiles/" + k))),
  );
  assert.equal(rows.filter(isWest).length, 1);
  assert.equal(rows.filter(cemeteryRow).length, 11);
  const b = new Batch();
  assert.ok(westBuilding(b, rows.find(isWest)!, net));
  courts(b, net, true);
  frontage(b, net, true);
  assert.ok(b.xyz.every(Number.isFinite) && b.xyz.length === b.rgb.length);
});
