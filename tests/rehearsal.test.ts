import { test } from "node:test";
import assert from "node:assert/strict";
import { binary, net } from "./network-fixture.ts";
import {
  Rehearsal,
  rehearsalSite,
  rehearsalSuccess,
} from "../core/rehearsal.ts";
import { central, lightTime, progress } from "../core/lights.ts";
import { signalOffset } from "../core/light-lesson.ts";
import { pedals } from "../core/road-driver.ts";
import { hoyaBay, centralParking, offset } from "../core/parking.ts";
import { vehicleContact, trafficModel } from "../core/contact.ts";
import { Shelter, shelterTiles } from "../core/shelter.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { windAt } from "../core/wind.ts";

const site = rehearsalSite(net)!;
const start = () => vehicle(0, net.point(site.edge, site.t, true));
const parked = [...centralParking(net), ...hoyaBay(net)!.parked];
function run(wind = 0, water = 0, seed = 42, fault = "") {
  const l = new Rehearsal(net, site),
    c = start(),
    u = pedals(),
    a = l.attempt;
  let edge = site.edge,
    walk = false,
    waiting = false,
    cross = false,
    released = false;
  const segments = new Set<number>(),
    cues = new Set<string>();
  for (let j = 1; j <= 120 * 100; j++) {
    if (l.drive(c, u)) break;
    if (
      (fault === "red" && a.signal.observed && !a.signal.passed) ||
      (fault === "park" && a.zebra.stop !== undefined)
    ) {
      u.gas = 1;
      u.brake = 0;
      u.hand = false;
    }
    if (fault === "drift" && a.signal.done) u.steer = 1;
    if (j % 12 === 1) {
      edge = net.nearest(c, 35, false, edge).edge;
      segments.add(edge);
      cues.add(l.instruction());
    }
    l.move(c);
    const w = l.crossing.person;
    if (
      !a.signal.done &&
      progress(central, l.elapsed + signalOffset) !== null &&
      a.signal.observed
    )
      walk = true;
    if (w && w.progress > 0 && w.progress < 1) {
      assert.ok(a.signal.done && a.zebra.stop !== undefined);
      if (!fault) assert.ok(Math.abs(c.v) < 0.06);
      cross = true;
    }
    advance(
      c,
      u,
      net.contactPlane(c, edge, cars[0]),
      !!water,
      false,
      false,
      net.shelter?.bodyWind(
        wind,
        seed,
        j * step,
        c,
        edge,
        cars[c.index].length,
      ) ?? windAt(wind, seed, j * step, c),
      water,
    );
    const hits =
      parked.some(
        (k) => Math.abs(k.z - c.z) < 6 && vehicleContact(c, k, cars[k.index]),
      ) ||
      l.signal.actors.some(
        (k) =>
          Math.abs(k.z - c.z) < 6 &&
          vehicleContact(c, k, cars[trafficModel(0)]),
      ) ||
      !!(w && vehicleContact(c, w, { width: 0.46, length: 0.39 }));
    l.check(c, hits || (fault === "obstacle" && a.signal.done));
    if (a.error) break;
    waiting ||= a.signal.observed && !a.signal.passed;
    if (a.signal.passed && !released) {
      assert.equal(lightTime(central, l.elapsed + signalOffset).color, "green");
      released = true;
    }
  }
  if (!fault) {
    assert.equal(a.error, "");
    assert.ok(walk && waiting && cross && released && a.zebra.clear);
    assert.ok(a.signal.done && a.done && a.zebra.done);
    assert.ok(
      a.signal.stop! > 1.5 && a.signal.stop! < 2 && a.signal.waiting > 15,
    );
    assert.ok(
      a.zebra.stop! > 0.55 && a.zebra.stop! < 1.1 && a.zebra.waiting >= 9.6,
    );
    assert.deepEqual(
      [...segments],
      [20016, 20017, 20018, 20019, 20020, 20021, 20022],
    );
    assert.equal(edge, 20022); // The controller stops on the following segment.
    assert.equal(cues.size, 4);
    assert.equal(l.prompt(), rehearsalSuccess);
    assert.ok(a.time > 76 && a.time < 80 && l.elapsed > a.time + 3);
    assert.ok(a.maximum < 30 && a.lateral < 0.7 && a.rollback < 0.08);
    assert.ok(Math.abs(c.v) < 0.05);
    const saved = JSON.stringify(a);
    l.check(c, true);
    assert.equal(JSON.stringify(a), saved);
  }
  return a;
}
test("Tema 25 · el tiempo de ajuste inicial no consume el verde ni adelanta al vehículo contrario", () => {
  const l = new Rehearsal(net, site),
    c = start(),
    other = structuredClone(l.signal.actors);
  for (let j = 0; j < 120 * 75; j++) {
    l.move(c, true);
    l.check(c);
  }
  assert.deepEqual(l.signal.actors, other);
  assert.equal(l.elapsed, 0);
  assert.equal(l.attempt.time, 0);
  assert.equal(l.crossing.person, undefined);
  l.move(c);
  l.check(c);
  Object.assign(c, offset(c, 14, 0));
  l.check(c);
  assert.match(l.attempt.error, /saltos/);
  const retry = new Rehearsal(net, site);
  const p = start();
  for (let j = 0; j < 65; j++) {
    retry.move(p);
    Object.assign(p, offset(p, -0.009, 0));
    retry.check(p);
  }
  assert.match(retry.attempt.error, /Retroceso/);
});
test("Tema 25 · esperar en ambas paradas, sin saltarse la comprobación en el tramo intermedio", () => {
  for (const [fault, error] of [
    ["red", "antes del verde"],
    ["park", "coche detenido"],
    ["obstacle", "Contacto"],
    ["drift", "carril derecho"],
  ]) {
    const a = run(0, 0, 42, fault);
    assert.equal(a.done, false);
    assert.ok(a.error.includes(error), a.error);
    assert.equal(a.signal.done, fault !== "red");
    assert.equal(a.zebra.clear, false);
  }
});
test("Tema 25 · siete segmentos de Hoya con la frenada final, dos peatones y dos arranques sin cambiar de vehículo", () => {
  const sweep = !!process.env.REHEARSAL_SWEEP;
  if (sweep)
    net.shelter = new Shelter(
      net,
      shelterTiles.map((k) =>
        JSON.parse(new TextDecoder().decode(binary("tiles/" + k))),
      ),
    );
  const passes: Rehearsal["attempt"][] = [];
  for (const seed of sweep ? [42, 165, 329] : [42])
    for (const wind of sweep ? [0, 1, 2, 3, 4] : [0, 4])
      for (const water of sweep ? [0, 1, 2, 3] : [0, 3])
        passes.push(run(wind, water, seed));
  const stats = (f: (a: Rehearsal["attempt"]) => number) => [
    Math.min(...passes.map(f)),
    Math.max(...passes.map(f)),
  ];
  if (sweep)
    console.log({
      passes: passes.length,
      stop: stats((a) => a.signal.stop!),
      park: stats((a) => a.zebra.stop!),
      elapsed: stats((a) => a.time),
      peak: stats((a) => a.maximum),
      lateral: stats((a) => a.lateral),
      rollback: stats((a) => a.rollback),
    });
});
