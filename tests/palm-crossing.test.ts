import {
  chooseTerrace,
  terraceGap,
  terraceTurn,
} from "../core/terrace-traffic.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at } from "../core/light-frame.ts";
import { distance, angle, type Pose } from "../core/network.ts";
import {
  albahaca,
  schoolSetback,
  schoolArea,
  schoolContact,
} from "../core/saramago.ts";
import { footstep } from "../core/walker-motion.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { riseAxis, riseRow } from "../core/pirez-rise.ts";
import {
  palmSurvey,
  palmRow,
  palmPoint,
  palmLane,
  palmMarks,
  palmGrates,
  palmNode,
  palmHalf,
  palmStart,
  palmEnd,
  palmCars,
} from "../core/palm-crossing.ts";
import { terraceCars, terraceGrates } from "../core/alferez-terrace.ts";
import {
  stepElevation,
  stepGait,
  stepCount,
  linkWalker,
  transferTime,
} from "../core/palm-steps.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { offset, schoolCurb, type Parked } from "../core/parking.ts";
import { hullDistance, vehicleContact } from "../core/contact.ts";
import { approach, venues } from "../core/venues.ts";

const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);
test("Alférez · se conservan las diferencias de trazado y los huecos de los tres vuelos", () => {
  const flights = palmSurvey.flights;
  assert.deepEqual(
    flights.map((r) => r.stripes.length),
    [9, 9, 9],
  );
  assert.deepEqual(
    flights.map((r) => r.stripes.filter((p) => p.run).length),
    [8, 3, 9],
  );
  assert.deepEqual(
    flights.map((r) => r.hatch.filter((p) => p.fit).length),
    [4, 0, 0],
  );
  assert.deepEqual(
    flights.map((r) => r.arrows.map((a) => a.filter(Boolean).length)),
    [
      [10, 10],
      [0, 0],
      [0, 0],
    ],
  );
  assert.deepEqual(
    flights.map((r) => {
      const cut = r.lines.filter((s) => s.u >= -30 && s.u <= -18);
      return [
        cut.filter((s) => s.center).length,
        cut.filter((s) => s.flanks.every(Boolean)).length,
      ];
    }),
    [
      [13, 0],
      [1, 10],
      [0, 11],
    ],
  );
  assert.equal(palmMarks.length, 164);
  for (const [j, stripe] of palmRow.stripes.entries()) {
    const reading = flights[0].stripes[j];
    const source = flights[reading.run ? 0 : 1].stripes[j];
    near(stripe.q, source.q);
    near(stripe.width, source.width);
    // The partial MA reading for the eighth stripe is offset under the crown.
    for (const f of flights)
      near(
        stripe.q,
        f.stripes[j].q,
        !reading.run && f === flights[0] ? 0.21 : 0.14,
      );
    if (reading.run) {
      near(stripe.hi - stripe.lo, reading.run[1]);
      near((stripe.hi + stripe.lo) / 2, reading.run[0]);
    } else {
      assert.equal(j, 7);
      near(
        stripe.hi - stripe.lo,
        (flights[0].stripes[6].run![1] + flights[0].stripes[8].run![1]) / 2,
      );
    }
  }
});

test("Alférez · la rueda oblicua apoya sobre las nueve franjas y sobre los dos rebajes", () => {
  for (const e of [56416, -56417]) {
    const dir = Math.sign(e);
    assert.equal(net.controls.get(net.to(e))![1], palmNode);
    near(
      schoolSetback(palmNode, e),
      1.62 + (dir > 0 ? -palmRow.lo : palmRow.hi),
    );
    const p = palmPoint(palmRow.u, dir * palmHalf);
    const patch: Patch = { height: 0, material: "asphalt" };
    schoolContact(p, p.yaw, patch, 0.191, -0.42);
    near(patch.rise!, 0.011);
    near(patch.pavingShare!, 0.5);
    for (const r of palmRow.stripes) {
      const mid = palmPoint(palmRow.u, r.q);
      near(schoolArea(mid, mid.yaw, 0.2), 1);
      const edge = palmPoint(palmRow.u, r.q + (dir * r.width) / 2);
      near(schoolArea(edge, edge.yaw + 0.42, 0.2), 0.5);
    }
  }
});

test("Alférez · el plano de contacto de cada calzada reconoce sus rejillas", () => {
  assert.equal(palmGrates.length, 8);
  assert.equal(terraceGrates.length, 12);
  for (const [marks, e] of [
    [palmGrates, 56416],
    [terraceGrates, 188667],
  ] as const)
    for (const { a, b, width } of marks) {
      const p = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, albahaca);
      p.yaw += Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (const side of [-1, 0, 1]) {
        const t: Patch = { height: 0, material: "asphalt" };
        schoolContact(offset(p, 0, (side * width) / 2), p.yaw, t, 0.19, 0.3);
        near(t.drainShare!, side ? 0.5 : 1);
        near(t.rise!, side ? -0.004 : -0.008);
        assert.ok(patchGrip(t, true) < patchGrip(undefined, true));
      }
      const s = cars[0];
      const c = vehicle(
        0,
        offset(p, (s.staticFront - 1) * s.base, s.track / 2),
      );
      near(net.contactPlane(c, e, s).patches![0].drainShare!, 1);
    }
});

test("Alférez · cuatro salidas y seis empalmes continuos en ambos sentidos", () => {
  assert.deepEqual(
    venues.slice(37, 41).map((p) => approach(net, p.name)?.edge),
    [56416, -56417, 188667, -188667],
  );
  for (const e of [56416, 188665, 188666, 188667, 188668, 188669])
    for (const [a, b] of [
      [e, e + 1],
      [-e - 1, -e],
    ]) {
      const end = net.point(a, 1, true),
        start = net.point(b, 0, true);
      assert.ok(net.choices(a).includes(b));
      near(distance(end, start), 0);
      near(angle(end.yaw - start.yaw), 0);
    }
});

function checkLane(p: Pose, e: number, row: Parked[], limits: number[]) {
  let gap = Infinity;
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, offset(p, (s.staticFront - 0.5) * s.base, 0));
    const g = net.contactPlane(c, e, s);
    assert.ok(
      Math.abs(g.grade) < limits[0] &&
        Math.abs(g.bank) < limits[1] &&
        Math.abs(g.twist) < limits[2],
    );
    assert.ok(!schoolCurb(c));
    for (const a of row)
      if (Math.abs(a.z - p.z) < 7) {
        gap = Math.min(gap, hullDistance(p, s, a, cars[a.index]));
        assert.ok(!vehicleContact(c, a, cars[a.index]));
      }
  }
  return gap;
}
test("Alférez · los doce modelos pasan junto a las dos filas de coches sin pisar el bordillo ni perder apoyo", () => {
  assert.equal(palmCars.length, 18);
  let min = Infinity;
  for (const dir of [-1, 1])
    for (let j = 0; j <= 1000; j++) {
      const u = palmStart + ((palmEnd - palmStart) * j) / 1000;
      min = Math.min(
        min,
        checkLane(
          palmLane(u, dir),
          u < 0 ? 56416 : 56417,
          palmCars,
          [0.066, 0.027, 0.0016],
        ),
      );
    }
  assert.ok(min > 0.46 && min < 0.48);
});
test("Alférez · la rasante de la lateral sigue sus dos accesos sin saturar el plano de contacto", () => {
  assert.equal(terraceCars.length, 13);
  let min = Infinity;
  for (let e = 188665; e <= 188670; e++)
    for (const dir of [-1, 1])
      for (let j = 0; j <= 300; j++) {
        const p = net.point(e * dir, j / 300, true);
        min = Math.min(
          min,
          checkLane(p, e, terraceCars, [0.102, 0.083, 0.006]),
        );
      }
  assert.ok(min > 0.46 && min < 0.47);
});

test("Alférez · un único peatón encadena las dos calzadas y deja libre la primera al usar la escalera", () => {
  const upper = palmNode,
    lower = riseRow.node;
  for (const high of [false, true]) {
    const wait = high ? palmPoint(-53, -8) : at(-3, 19, riseAxis);
    const people = new SchoolCrossings();
    const served: number[] = [];
    let previous: Pose | undefined,
      transfers = 0,
      steps = false;
    for (let i = 0; i < 2700; i++) {
      people.tick(i / 30, wait, [], []);
      const rows = people.walkers.filter((p) => p.route === "palmeras");
      assert.equal(rows.length, 1);
      const person = rows[0];
      if (previous) assert.ok(distance(previous, person) < 0.045);
      previous = person;
      assert.ok(!people.palmOccupied || !people.riseOccupied);
      assert.ok(!people.requested.has(upper) || !people.requested.has(lower));
      if (person.progress === 1)
        served.push(people.palmOccupied ? upper : lower);
      if (person.steps) {
        if (!steps) transfers++;
        const elapsed = person.progress * transferTime;
        const expected = linkWalker(elapsed + 3 / 120, person.steps.up);
        const shown = footstep(person, 3);
        assert.ok(distance(expected, shown) < 1e-8);
        assert.ok(
          Math.abs(expected.distanceWalked! - shown.distanceWalked!) < 1e-8,
        );
        if (expected.steps)
          assert.ok(
            Math.abs(expected.steps.fraction - shown.steps!.fraction) < 1e-8,
          );
        assert.ok(!people.requested.has(upper) && !people.requested.has(lower));
        assert.ok(!people.palmOccupied && !people.riseOccupied);
      }
      steps = !!person.steps;
    }
    assert.deepEqual(
      served,
      high ? [upper, lower, lower, upper] : [lower, upper, upper, lower],
    );
    assert.equal(transfers, 2);
  }
});
test("Alférez · cada pie de apoyo queda fijo sobre su huella al subir y al bajar", () => {
  const pitch = stepElevation(net, 0).pitch;
  near(stepElevation(net, 1).y - stepElevation(net, 0).y, stepCount * pitch);
  near(pitch, 0.132, 0.001);
  near(transferTime, 9.76, 0.01);
  for (const up of [true, false]) {
    const stride = linkWalker(4, up).steps!.stride;
    near(stride, 0.28, 0.001);
    for (let i = 0; i < stepCount; i++) {
      for (const t of [0.1, 0.5, 0.9]) {
        const k = up ? (i + t) / stepCount : 1 - (i + t) / stepCount;
        const foot = stepGait(k, up, i % 2 === 0 ? -1 : 1);
        near(foot.lift, 0);
        near(k * stepCount + foot.offset, up ? i + 1 : stepCount - i);
        near(foot.forward / stride + t, 0.5);
      }
    }
  }
});
test("Alférez · la reserva del paso superior espera al vehículo que llega durante el recorrido por la escalera", () => {
  const observer = at(-3, 19, riseAxis),
    block = palmPoint(palmRow.u, 1.56);
  const people = new SchoolCrossings();
  for (let i = 0; i <= 30 * 30; i++) people.tick(i / 30, observer, [block], []);
  assert.ok(
    people.requested.has(palmNode) &&
      !people.palmOccupied &&
      !people.riseOccupied,
  );
  people.tick(31, observer, [], []);
  assert.ok(people.palmOccupied);
});

test("Alférez · el tráfico espera un hueco al cortar el carril opuesto y comparte la lateral de uno en uno", () => {
  const driver = (edge: number, t: number, next: number) => ({
    ...net.point(edge, t, true),
    edge,
    t,
    next,
    v: 5,
  });
  const player = palmPoint(-45, 18);
  const a = driver(56415, 0.12, -188670),
    b = driver(-56419, 0.1, 188665);
  chooseTerrace(net, a, [a], 0);
  assert.equal(a.next, -188670);
  chooseTerrace(net, b, [a, b], 0);
  assert.equal(b.next, -56418);
  const approaching = driver(-56416, 0.87, -56415);
  assert.ok(terraceGap(net, a, [a, approaching], player, 0) < 14);
  assert.equal(terraceGap(net, a, [a, b], player, 0), Infinity);
  chooseTerrace(net, a, [a], -188667);
  assert.equal(a.next, 56416);
  b.next = 188665;
  chooseTerrace(net, b, [b, driver(-188669, 0.2, -188668)], 0);
  assert.equal(b.next, -56418);
});
test("Alférez · los cuatro giros de acceso enlazan con la trayectoria sin saltos de eje ni de rumbo", () => {
  for (const [i, j] of [
    [56415, -188670],
    [-56419, 188665],
    [188670, -56415],
    [-188665, 56419],
  ]) {
    const read = (u: number) => {
      const edge = u < 0 ? i : j;
      const t = (u < 0 ? 1 : 0) + u / net.len(edge);
      const p = net.point(edge, t, true);
      return (
        terraceTurn(net, {
          ...p,
          edge,
          next: u < 0 ? j : 0,
          t,
          fromTerrace: u >= 0 && Math.abs(i) > 180000 ? i : undefined,
        }) ?? p
      );
    };
    for (let n = -70; n < 70; n++) {
      const a = read(n / 10),
        b = read((n + 1) / 10);
      assert.ok(distance(a, b) > 0.076 && distance(a, b) < 0.127);
      assert.ok(Math.abs(angle(a.yaw - b.yaw)) < 0.021);
    }
  }
});
