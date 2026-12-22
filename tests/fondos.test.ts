import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import plan from "../core/fondos.json";
import {
  frame,
  station,
  changeSite,
  lane,
  centre,
  bays,
  west,
  east,
  length,
  marked,
} from "../core/fondos.ts";
import { ChangeLesson } from "../core/change.ts";
import { Traffic } from "../core/traffic.ts";
import { planPass, type Pass } from "../core/passing.ts";
import {
  rollTransfer,
  cornerPeak,
  cars,
  advance,
  vehicle,
  restoreVehicle,
  step,
} from "../core/vehicle.ts";
import { trafficModel, vehicleContact } from "../core/contact.ts";
import { approach, venues } from "../core/venues.ts";
import { fondosCurb, fondosParking } from "../core/parking.ts";
import { angle, distance, rng } from "../core/network.ts";
const { edge, t } = changeSite(net)!;
const course = net.withPassingCourse();
test("La salida conserva el sentido único y las dos bandas de Fondos del Segura", () => {
  assert.equal(approach(net, venues[9].name)?.edge, edge);
  assert.equal(net.way(edge)[5], 2);
  assert.ok(net.way(edge)[4]);
  assert.ok(net.len(edge) > 274 && net.len(edge) < 276);
  for (const [u, q] of plan.profiles) assert.ok(Math.abs(centre(u) - q) < 0.11);
  const p = net.point(edge, t, true);
  assert.ok(Math.abs(frame(p).u - 14) < 0.001);
  for (let i = 0; i < 101; i++) {
    const p = net.point(edge, i / 100, true);
    assert.ok(Math.abs(frame(p).q - east / 2) < 0.00001);
    assert.ok(
      distance(p, station((length * i) / 100, lane((length * i) / 100, 1))) <
        0.001,
    );
  }
  for (const i of [edge, edge + 1]) {
    const a = net.point(i - 1, 1, true),
      b = net.point(i, 0, true);
    assert.ok(distance(a, b) < 0.01 && Math.abs(angle(a.yaw - b.yaw)) < 0.001);
  }
});
test("Las 82 marcas afectan al contacto sobre pintura y dejan huecos de asfalto", () => {
  assert.equal(plan.dashes.length, 82);
  const patch = (u: number, q: number) =>
    net.contactPlane(station(u, q), edge, { track: 0, base: 0, staticFront: 0 })
      .patches![0].material;
  let last = 0;
  for (const [a, b] of plan.dashes) {
    assert.ok(b > a && a > last);
    assert.equal(patch((a + b) * 0.5, 0), "paint");
    const gap = (a + last) * 0.5;
    assert.equal(patch(gap, 0), gap > 113.1 && gap < 117 ? "paint" : "asphalt");
    assert.equal(marked(station((a + b) * 0.5, 0.1)), false);
    last = b;
  }
  for (const u of [17, 32, 158, 260]) {
    assert.equal(patch(u, lane(u, 1)), "asphalt");
  }
});
test("Los aparcamientos del circuito respetan los portales, el paso entre coches y ambos bordillos", () => {
  const parked = fondosParking(course);
  assert.equal(parked.length, 36);
  for (const [i, p] of parked.entries()) {
    const c = vehicle(p.index, p);
    const { u, q } = frame(p);
    assert.ok(q < -west || q > east);
    for (const gate of [80, 161, 246]) assert.ok(Math.abs(gate - u) >= 8);
    for (const other of parked.slice(i + 1))
      assert.ok(!vehicleContact(c, other, cars[other.index]));
    for (const s of [-1, 1])
      assert.ok(
        !vehicleContact(vehicle(6, station(u, lane(u, s))), p, cars[p.index]),
      );
  }
  for (let index = 0; index < cars.length; index++) {
    const s = cars[index];
    for (const side of [-1, 1]) {
      for (const u of [12, 145, 260]) {
        const q = side === 1 ? bays.hi : bays.lo;
        const c = vehicle(index, station(u, q - side * (s.track * 0.5 + 0.07)));
        const hit = fondosCurb(c);
        assert.ok(hit && hit.depth > 0 && hit.depth < 0.2);
        assert.equal(
          fondosCurb(vehicle(index, station(u, q - side * 1.35))),
          undefined,
        );
      }
    }
  }
});
test("El cambio en seco y mojado espera al turismo y completa la maniobra con volante y pedales", () => {
  for (const wet of [false, true]) {
    const l = new ChangeLesson(edge);
    const c = vehicle(0, net.point(edge, t, true));
    const u = { steer: 0, gas: 0, brake: 0, clutch: 0, hand: false };
    let previous = frame(c).u;
    for (let n = 1; n < 120 * 28; n++) {
      const turn = l.drive(c, u, n * step);
      l.move(c);
      advance(c, u, course.contactPlane(c, edge, cars[0]), wet, false, false);
      const contact = l.actors.some((a, i) =>
        vehicleContact(c, a, cars[trafficModel(i)]),
      );
      assert.ok(!contact && !fondosCurb(c));
      l.check(c, turn, contact);
      const pos = frame(c);
      assert.ok(Math.abs(pos.u - previous) < 0.08);
      previous = pos.u;
    }
    const a = l.attempt;
    assert.ok(a.done && !a.error && a.entered && a.settled >= 1);
    assert.ok(a.lead! > 2 && a.gap! > 21 && a.speed! > 23 && a.speed! < 25);
    assert.ok(Math.abs(c.v) < 0.1 && Math.abs(frame(c).q + west / 2) < 0.2);
  }
});
test("Se detectan la primera esquina, la falta de señal, la cancelación prematura y el contacto", () => {
  for (const reason of [
    "ocupado",
    "anticipar",
    "antes de terminar",
    "Contacto",
    "Fuera",
  ]) {
    const l = new ChangeLesson(edge),
      c = vehicle(0, station(19, 1.71));
    for (let i = 0; i < 9 * 120; i++) {
      if (reason !== "ocupado") l.move(c);
      l.check(c, reason === "anticipar" ? 0 : -1, false);
    }
    Object.assign(c, station(21, reason === "Fuera" ? 3.4 : 1.04));
    c.yaw -= 0.171;
    l.check(c, reason === "anticipar" ? 0 : -1, reason === "Contacto");
    if (reason === "antes de terminar") l.check(c, 0, false);
    assert.ok(
      l.attempt.error.includes(reason),
      reason + " / " + l.attempt.error,
    );
    assert.ok(!l.attempt.done);
  }
});
test("El tráfico del circuito adelanta y vuelve con aviso, separación y continuidad en 36 encuentros", () => {
  const random = rng(56546);
  for (let seed = 0; seed < 36; seed++) {
    const start = 75 + random() * 34;
    const player = vehicle(seed % 12, station(start, 1.71));
    player.v = (seed % 3) * 1.06;
    const world = new Traffic(course, 0, seed);
    const a = {
      ...station(9, 1.71),
      edge,
      next: 0,
      t: 9 / length,
      indicator: 0,
      braking: false,
      v: 5 + random() * 3,
      wait: 0,
      target: 0.68 + 0.26 * random(),
      done: false,
    };
    world.agents = [a];
    const signals = [0, 0];
    let left = false;
    for (let n = 0; n < 40 * 30; n++) {
      const prev = { ...a };
      Object.assign(player, station(start + (player.v * n) / 30, 1.71));
      world.tick(1 / 30, n / 30, player, edge);
      const { q, u } = frame(a);
      if (u > 235) break;
      assert.ok(distance(a, prev) < 0.36);
      assert.ok(Math.abs(angle(a.yaw - prev.yaw)) < 0.019);
      assert.ok(!vehicleContact(player, a, cars[trafficModel(0)]));
      if (a.indicator === -1) signals[0]++;
      if (a.indicator === 1) signals[1]++;
      if (q < -1.35) left = true;
      if (q < 1.6) assert.ok(signals[0] >= 25);
      if (q > 0 && left) assert.ok(signals[1] >= 25);
    }
    assert.ok(left && signals.every((n) => n > 80));
    assert.ok(frame(a).q > 1.65 && frame(a).u > 230);
  }
});
test("La previsión de alcance y el carril ocupado impiden iniciar el desplazamiento", () => {
  for (const [u, v] of [
    [50, 8],
    [6, 18],
    [79, 0],
  ]) {
    const a = {
      ...station(48, 1.71),
      v: 9,
      indicator: 0,
      passing: undefined as Pass | undefined,
    };
    const stopped = { ...station(98, 1.71), v: 0 };
    const left = { ...station(u, -1.54), v };
    for (let i = 0; i < 50; i++) planPass(a, [a, stopped, left], 1 / 30);
    assert.equal(a.passing, undefined);
  }
});
test("La transferencia lateral tarda en invertir el signo, conserva el equilibrio y se restaura", () => {
  for (let i = 0; i < cars.length; i++) {
    const c = vehicle(i, station(134, 1.7));
    assert.ok(Math.abs(rollTransfer(c, 1.65) - 1.65) < 1e-8);
    c.dist = 1;
    let a = rollTransfer(c, 4.2);
    assert.ok(a > 1.65 && a < 3.1);
    for (let j = 0; j < 320; j++) a = rollTransfer(c, 4.2);
    assert.ok(Math.abs(a - 4.2) < 0.002);
    assert.ok(rollTransfer(c, -4.2) > 0);
    const clone = restoreVehicle(c);
    for (let j = 0; j < 360; j++) {
      a = rollTransfer(c, -4.2);
      assert.equal(a, rollTransfer(clone, -4.2));
      assert.ok(Math.abs(a) < 9);
    }
    assert.ok(Math.abs(a + 4.2) < 0.002);
  }
  assert.equal(cornerPeak(100, 50, 100), 100);
  assert.equal(cornerPeak(100, 100, 100), 100);
  assert.ok(cornerPeak(150, 150, 100) + cornerPeak(50, 50, 100) < 200);
});
