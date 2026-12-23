import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  at,
  frame,
  plan,
  signalSite,
  central,
  sites,
  marked,
  signalMarks,
  signalPlan,
  lightTime,
  setback,
} from "../core/lights.ts";
import {
  Traffic,
  walker,
  signalPhase,
  pedestrianPhase,
} from "../core/traffic.ts";
import {
  advance,
  step,
  vehicle,
  cars,
  restoreVehicle,
} from "../core/vehicle.ts";
import {
  SignalLesson,
  lightPosition,
  signalOffset,
} from "../core/light-lesson.ts";
import { centralParking, centralCurb } from "../core/parking.ts";
import { vehicleContact, hullContact, trafficModel } from "../core/contact.ts";
import { approach, venues } from "../core/venues.ts";
import { distance } from "../core/network.ts";
import type { Patch } from "../core/surface.ts";
const ids = [20018, 211668, 56556, 202515, 60105];
const pedal = { steer: 0, gas: 0, hand: false, clutch: 1, brake: 1 };

test("La presión de cada rueda se libera, se mantiene y vuelve a subir sin invertir el par", () => {
  const c = vehicle(0, at(0, 0));
  c.v = 60 / 3.6;
  c.gear = 0;
  const transitions = c.tyres.map(() => new Set<number>());
  for (let i = 0; i < 330; i++) {
    const before = c.tyres.map((t) => t.brakeLimit);
    advance(c, pedal, 0, true);
    for (const [j, t] of c.tyres.entries()) {
      transitions[j].add(t.valve);
      assert.ok(t.appliedBrake <= t.brakeLimit + 1e-6 && t.brakeLimit >= 0);
      if (t.valve === -1) assert.ok(t.brakeLimit <= before[j] && c.abs);
      if (t.valve === 2) assert.ok(t.brakeLimit > before[j] && c.abs);
      if (c.v > 2) assert.ok(t.omega > 0 && t.brakeSlip < 0.17);
    }
  }
  for (const v of transitions) assert.deepEqual([...v].sort(), [-1, 0, 1, 2]);
  assert.ok(c.dist > 22 && c.dist < 24);
  advance(c, pedal, 0, true);
  assert.ok(c.tyres.every((t) => !t.valve && !t.appliedBrake) && !c.abs);
});
test("ABS y control de guiñada responden al cambio de adherencia lateral y se pueden restaurar", () => {
  function brake(side: number) {
    const c = vehicle(0, at(0, 0));
    c.yaw = 0;
    c.x = c.z = 0;
    c.gear = 0;
    c.v = 60 / 3.6;
    const patches: Patch[] = c.tyres.map((_, j) => ({
      height: 0,
      material: j % 2 === side ? "paint" : "asphalt",
    }));
    const road = { grade: 0, bank: 0, twist: 0, patches };
    let diff = 0,
      yaw = 0;
    for (let n = 0; n < 550; n++) {
      advance(c, pedal, road, true);
      if (c.tyres[0].valve !== c.tyres[1].valve) diff++;
      if (c.esc) yaw++;
      if (n === 60) {
        const retry = restoreVehicle(c);
        assert.notEqual(retry.tyres[0], c.tyres[0]);
        advance(retry, pedal, road, true);
        advance(c, pedal, road, true);
        assert.deepEqual(retry, c);
      }
    }
    assert.ok(c.v === 0 && Math.abs(c.z) < 0.75 && diff > 40 && yaw > 0);
    return c;
  }
  const a = brake(0),
    b = brake(1);
  assert.ok(
    a.z > 0 &&
      b.z < 0 &&
      Math.abs(a.z + b.z) < 1e-7 &&
      Math.abs(a.dist - b.dist) < 1e-7,
  );
});
test("Seis aproximaciones verifican líneas, marcas, dirección y material en los cuatro parches", () => {
  for (const [j, edge] of [...ids, -20019].entries()) {
    const s = sites[j % 5];
    assert.equal(net.way(edge)[0], s.way);
    assert.equal(signalPlan(net.controls.get(net.to(edge))![1]), s);
    const u = -setback(s, edge) * Math.sign(edge),
      q = Math.sign(edge) * 1.56;
    const car = cars[0],
      d = (1 - car.staticFront) * car.base;
    const p = at(u - Math.sign(edge) * d, q, s);
    if (edge < 0) p.yaw += Math.PI;
    const a = net.contactPlane(p, edge, car);
    assert.deepEqual(
      a.patches!.map((t) => t.material),
      ["paint", "paint", "asphalt", "asphalt"],
    );
    if (s === sites[1] || s === sites[2]) {
      const marks = signalMarks(s);
      assert.equal(marks.length, 11);
      for (const { lo, hi, left, right } of marks.slice(0, 10)) {
        assert.ok(hi - lo > 3.5 && hi - lo < 4.4);
        assert.ok(marked(s, at(0, (left + right) / 2, s)));
        assert.equal(marked(s, at(0, right + 0.1, s)), false);
      }
      continue;
    }
    for (const k of s.rows) {
      const row = signalMarks(s).filter(
        (m) => Math.abs((m.lo + m.hi) / 2 - k) < 0.32,
      );
      assert.ok(row.length >= s.dots.length);
      for (const { lo, hi, left, right } of row) {
        const u = (lo + hi) / 2;
        assert.ok(marked(s, at(u, (left + right) / 2, s)));
        assert.equal(marked(s, at(u, right + 0.1, s)), false);
      }
    }
  }
  assert.deepEqual(central.rows, [-0.6, 2.9]);
  assert.equal(central.dots.length, 10);
  assert.deepEqual(
    venues.slice(10, 13).map((v) => approach(net, v.name)?.edge),
    [20018, 56556, 60105],
  );
});
test("Un solo peatón recorre cada avenida sin saltos y con ambos sentidos detenidos", () => {
  for (const [i, j] of [
    [20018, -20019],
    [211668, 56556],
    [202515, 60105],
  ]) {
    let length = 0,
      flash = 0;
    let prev;
    for (let n = 0; n < 58 * 30; n++) {
      const t = n / 30;
      assert.equal(signalPhase(net, i, t), signalPhase(net, j, t));
      const ped = pedestrianPhase(net, i, t);
      if (ped === "flash") flash++;
      assert.equal(ped, pedestrianPhase(net, j, t));
      const a = walker(net, i, t),
        b = walker(net, j, t);
      if (i === 20018) assert.deepEqual(a, b);
      else assert.equal(b, undefined);
      if (a) {
        assert.equal(signalPhase(net, i, t), "red");
        assert.notEqual(ped, "red");
        if (prev) {
          const d = distance(prev, a);
          assert.ok(d < 0.043);
          length += d;
        }
      }
      prev = a;
    }
    assert.equal(flash, 120);
    assert.ok(length > (i === 20018 ? 12 : i === 211668 ? 30 : 16));
  }
});
test("El tráfico frena antes de cada barra y arranca con la luz verde", () => {
  for (const i of [...ids, -20019]) {
    const site = signalPlan(net.controls.get(net.to(i))![1])!;
    const traffic = new Traffic(net, 0, 72);
    const actor = {
      ...net.point(i, 0.08, true),
      edge: i,
      t: 0.08,
      next: 0,
      v: 5,
      braking: false,
      wait: 0,
      target: 0.89,
      done: false,
      indicator: 0,
    };
    traffic.agents.push(actor);
    const observer = at(-150, 0, site);
    const { green } = lightTime(site, 0);
    for (let n = 0; n < green * 30; n++) traffic.tick(1 / 30, n / 30, observer);
    const gap =
      net.len(i) * (1 - actor.t) -
      setback(site, i) -
      cars[trafficModel(0)].length * 0.5;
    assert.ok(
      actor.braking &&
        actor.edge === i &&
        actor.v < 0.1 &&
        gap > 0.15 &&
        gap < 1.6,
      JSON.stringify({ i, gap, actor }),
    );
    for (let n = 0; n < 180; n++)
      traffic.tick(1 / 30, green + n / 30, observer);
    assert.ok(actor.edge !== i && actor.v > 1);
  }
});
test("La plaza, el edificio escalonado, el acceso y el estacionamiento dejan libre el paso", async () => {
  const { Batch } = await import("../apps/web/world.ts");
  const { eastResidence } = await import("../apps/web/central-house.ts");
  const { signalPlaza } = await import("../apps/web/signal-plaza.ts");
  const b = new Batch(),
    props = new Batch();
  const { residence } = plan;
  assert.equal(residence.parts.length, 4);
  assert.equal(residence.patios.length, 4);
  for (const row of [residence.front, ...residence.parts]) {
    const key = Math.floor(row[1] / 1600) * 512 + Math.floor(row[2] / 1600);
    assert.equal(
      net.palmas!.city.additions[key].filter((r) => r.join() === row.join())
        .length,
      1,
    );
    assert.ok(eastResidence(b, row, net, true));
  }
  for (const s of sites) signalPlaza(b, props, net, s);
  assert.ok(b.xyz.every(Number.isFinite) && props.xyz.every(Number.isFinite));
  assert.ok(b.xyz.length > 30000 && props.xyz.length > 1800);
  const spaces = centralParking(net);
  assert.equal(spaces.length, 8);
  for (const [i, a] of spaces.entries()) {
    assert.ok(frame(a).u < -20);
    for (const b of spaces.slice(i + 1))
      assert.equal(hullContact(a, cars[a.index], b, cars[b.index]), undefined);
  }
  assert.ok(centralCurb(vehicle(0, at(-28, 4.7))));
  assert.equal(centralCurb(vehicle(0, at(1.13, 4.7))), undefined);
  assert.equal(centralCurb(vehicle(0, at(-47.42, -4.7))), undefined);
});
test("La demostración cruza el paso despejado en seco y lluvia con el tráfico de frente", () => {
  const start = signalSite(net)!;
  assert.equal(start.edge, 20016);
  for (const wet of [false, true]) {
    const c = vehicle(0, net.point(start.edge, start.t, true)),
      u = { ...pedal, clutch: 0, brake: 0 },
      l = new SignalLesson(net);
    let edge = start.edge;
    let prev = l.actors[0].x;
    for (let n = 1; n < 36 * 120; n++) {
      const t = n * step;
      if (n % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
      l.drive(c, u, t);
      l.move(t);
      const other = l.actors[0];
      assert.ok(other && Math.abs(other.x - prev) < 0.08);
      prev = other.x;
      advance(c, u, net.contactPlane(c, edge, cars[0]), wet);
      assert.equal(vehicleContact(c, other, cars[trafficModel(0)]), undefined);
      const person = walker(net, 20018, t + signalOffset);
      if (person)
        assert.equal(
          vehicleContact(c, person, { length: 0.58, width: 0.66 }),
          undefined,
        );
      l.check(c, t, false);
      if (l.attempt.passed)
        assert.equal(lightTime(central, t + signalOffset).color, "green");
    }
    const a = l.attempt;
    assert.ok(
      a.done &&
        a.observed &&
        !a.error &&
        a.speed < 25 &&
        a.stop! > 1 &&
        a.stop! < 2.5 &&
        a.waiting > 14 &&
        a.waiting < 17,
      JSON.stringify(a),
    );
  }
});
test("El ejercicio rechaza una salida anticipada y una parada demasiado breve", () => {
  for (const [hold, t, reason] of [
    [0, 12, "sin luz verde"],
    [0.9, 30, "Faltó detenerse"],
    [2, 14, "antes del verde"],
  ] as const) {
    const l = new SignalLesson(net),
      c = vehicle(0, at(-7, 1.56));
    for (let n = 0; n < hold * 120; n++) l.check(c, 10 + n * step, false);
    c.v = 0.72;
    if (hold !== 2) Object.assign(c, at(-4.3, 1.56));
    assert.equal(lightPosition(c).gap < 0, hold !== 2);
    l.check(c, t, false);
    assert.ok(
      l.attempt.error.includes(reason) && !l.attempt.done,
      l.attempt.error,
    );
  }
});

test("Al crear el tráfico queda margen de frenada hasta la barra aunque el tramo sea corto", () => {
  let count = 0;
  for (const site of sites)
    for (let seed = 10; seed < 910; seed += 3) {
      const tr = new Traffic(net, 4, seed);
      tr.populate(at(-72, 0, site));
      for (const a of tr.agents) {
        const i = a.edge,
          s = signalPlan(net.controls.get(net.to(i))?.[1]);
        if (!s) continue;
        const left = net.len(i) * (1 - a.t) - setback(s, i);
        assert.ok(left >= 3.1 + (a.v * a.v) / 5);
        count++;
      }
    }
  assert.ok(count > 1000);
  console.log("Turismos generados en aproximaciones al semáforo", count);
});
