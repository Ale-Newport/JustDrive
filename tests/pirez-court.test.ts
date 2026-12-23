import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at } from "../core/light-frame.ts";
import { distance, angle } from "../core/network.ts";
import { offset, schoolCurb } from "../core/parking.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { hullDistance } from "../core/contact.ts";
import { albahaca, pirezWay, sideRoad, branchEnd } from "../core/pirez.ts";
import {
  schoolContact,
  schoolArea,
  schoolDrains,
  schoolGrates,
} from "../core/saramago.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { venues, approach } from "../core/venues.ts";
import { courtGuide } from "../core/court-speed.ts";
import {
  court,
  courtPoint,
  courtLane,
  courtLength,
  courtRims,
  courtRoad,
  courtSegments,
  courtCars,
  courtSurvey as survey,
  slotRows,
  courtPavement,
  eastEdge,
  westEdge,
  northEdge,
  courtGrates,
  courtMarks,
  lip,
} from "../core/pirez-court.ts";

const near = (x: number, y: number, tol = 1e-6) =>
  assert.ok(Math.abs(x - y) < tol, `${x} frente a ${y}`);
const world = ([u, q]: number[]) => at(u, q, albahaca);
test("Germán Pirez · cada vuelo conserva sus ausencias en las plazas, la acera y la flecha", () => {
  assert.deepEqual(
    survey.plaza.map((p) => p.rows.filter(Boolean).length),
    [0, 10, 9],
  );
  assert.deepEqual(
    survey.plaza.map((p) => p.samples.length),
    [0, 7, 7],
  );
  assert.deepEqual(
    survey.edge.map((p) => p.n),
    [10, 224, 225],
  );
  assert.deepEqual(
    survey.arrow.map((p) => p.n),
    [22, 0, 0],
  );
  assert.deepEqual(
    survey.garden.red.map((p) => p.length),
    [1, 0, 0],
  );
  assert.equal(survey.garden.cells.length, 78);
  assert.ok(survey.wall[1].error < 0.05 && survey.wall[2].error < 0.05);
  assert.deepEqual(
    survey.slots.map(({ views }) =>
      views.map((v) => v.filter((t) => t.ok).length),
    ),
    [
      [10, 5, 5],
      [10, 12, 12],
    ],
  );
  for (const { pitch } of survey.slots) near(pitch, 2.5, 0.005);
});

test("Germán Pirez · ambos empalmes y la boca del aparcamiento coinciden sin barrera transversal", () => {
  assert.equal(approach(net, venues[33].name)?.edge, -56657);
  assert.equal(approach(net, venues[34].name)?.edge, 56658);
  const east = net.segment(56660);
  for (const s of [-1, 1]) {
    const first = courtRoad[0],
      last = courtRoad.at(-1)!;
    for (const d of [0, 2.1]) {
      near(
        distance(
          courtPoint(...first.profile(s, d)),
          world(sideRoad(branchEnd, -s, d)),
        ),
        0,
      );
      near(
        distance(
          courtPoint(...last.profile(s, d)),
          offset({ ...east.a, yaw: east.yaw }, 8, s * (3.12 + d)),
        ),
        0,
      );
    }
    const lane = courtLane(courtLength, s);
    near(distance(lane, offset({ ...east.a, yaw: east.yaw }, 8, s * 1.56)), 0);
    near(angle(lane.yaw - east.yaw - (s < 0 ? Math.PI : 0)), 0);
  }
  near(
    distance(
      world(courtRims[1].at(-1)!.edge),
      courtPoint(westEdge, lip(westEdge)),
    ),
    0,
  );
  near(
    distance(world(courtRims[2][0].edge), courtPoint(eastEdge, lip(eastEdge))),
    0,
  );
  assert.ok(courtSegments.every((p) => p.length < 2));
  for (let z = northEdge + 3; z < 16; z += 0.2) {
    const p = { ...courtPoint(8.33, z), yaw: court.yaw - Math.PI / 2 };
    assert.ok(courtPavement(pirezWay, p));
    assert.equal(net.way(net.nearest(p, 46, false, 56657).edge)[0], pirezWay);
    for (const index of cars.keys()) assert.ok(!schoolCurb(vehicle(index, p)));
  }
  assert.ok(!courtPavement(pirezWay, courtPoint(eastEdge + 1, 0)));
  assert.ok(!courtPavement(pirezWay, courtPoint(westEdge - 1, -3)));
  assert.ok(!courtPavement(44886592, courtPoint(6, -6)));
});

test("Germán Pirez · 28 plazas, pintura compartida por el neumático y coches estacionados sin solapes", () => {
  assert.equal(courtMarks.length, 36);
  assert.deepEqual(
    slotRows.map((r) => r.slots.length),
    [11, 17],
  );
  for (const { near: x0, far: x1, marks } of slotRows) {
    for (const z of marks) {
      for (const s of [-1, 1]) {
        const p = courtPoint((x0 + x1) / 2, z + (s * 0.109) / 2);
        near(schoolArea(p, p.yaw + s * 0.38, 0.17), 0.5);
        // A wider tread extends beyond the opposite edge of the 109 mm stripe.
        const area = schoolArea(p, p.yaw + s * 0.38, 0.213);
        assert.ok(area > 0.48 && area < 0.49);
      }
    }
  }
  for (const { a, b } of courtMarks) {
    const p = world([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    assert.ok(schoolArea(p, p.yaw, 0.2) > 0);
  }
  assert.equal(courtCars.length, 17);
  for (const [j, p] of courtCars.entries()) {
    const s = cars[p.index];
    assert.ok(
      !schoolCurb(
        vehicle(p.index, offset(p, (s.staticFront - 0.5) * s.base, 0)),
      ),
    );
    for (const q of courtCars.slice(j + 1))
      assert.ok(hullDistance(p, s, q, cars[q.index]) > 0.37);
  }
});

test("Germán Pirez · las seis rejillas se hunden y pierden agarre en proporción al apoyo, también al sur del cruce", () => {
  assert.equal(courtGrates.length, 6);
  for (const [j, { a, b, width }] of courtGrates.entries()) {
    const p = world([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    p.yaw += Math.atan2(b[1] - a[1], b[0] - a[0]);
    const m = schoolDrains[schoolGrates.indexOf(courtGrates[j])];
    near(p.x - albahaca.x, (m.a[0] + m.b[0]) / 2);
    near(p.z - albahaca.z, (m.a[1] + m.b[1]) / 2);
    for (const sign of [-1, 0, 1]) {
      const t: Patch = { height: 0, material: "asphalt" };
      schoolContact(offset(p, 0, (sign * width) / 2), p.yaw, t, 0.19, 0.28);
      near(t.drainShare!, sign ? 0.5 : 1);
      near(t.rise!, sign ? -0.004 : -0.008);
      assert.ok(patchGrip(t, true) < patchGrip(undefined, true));
    }
  }
});

test("Germán Pirez · las trayectorias mantienen el apoyo y no tocan los bordillos en las dos curvas", () => {
  for (const dir of [-1, 1])
    for (let j = 0; j <= 1000; j++) {
      const pos = courtLane((courtLength * j) / 1000, dir);
      for (const [i, s] of cars.entries()) {
        const v = vehicle(i, offset(pos, s.base * (s.staticFront - 0.5), 0));
        assert.ok(!schoolCurb(v));
        const ground = net.contactPlane(v, 56658, s);
        assert.ok(Math.abs(ground.twist) < 0.007);
        assert.ok(Math.abs(ground.grade) < 0.16);
        assert.ok(Math.abs(ground.bank) < 0.023);
      }
    }
});

test("Germán Pirez · el tráfico conserva la distancia en los cambios de segmento y anticipa el giro con lluvia", () => {
  for (const dir of [-1, 1]) {
    let count = 0;
    for (let i = 56655; i <= 56660; i++) {
      const e = i * dir,
        guide = courtGuide(net, e)!;
      assert.ok(guide);
      for (let k = 0; k <= 50; k++) {
        const t = k / 50;
        near(guide.fraction(guide.travel(t)), t);
        assert.ok(guide.limit(t, true) <= guide.limit(t, false) + 1e-6);
        if (guide.limit(t, true) < guide.limit(t, false) - 0.5) count++;
      }
      near(guide.travel(1), guide.length);
      const next = net.choices(e)[0],
        later = courtGuide(net, next);
      if (later) {
        near(distance(net.point(e, 1, true), net.point(next, 0, true)), 0);
        for (const rain of [true, false])
          near(guide.limit(1, rain), later.limit(0, rain));
      }
    }
    assert.ok(count > 230);
  }
  assert.equal(courtGuide(net, 56654), undefined);
  // The final 3.7 m now turn back into the ascent. Compare each lane
  // with a finer independent integration, including the change of radius.
  for (const i of [56660, -56660]) {
    let length = 0;
    for (let k = 0; k < 1200; k++)
      length += distance(
        net.point(i, k / 1200, true),
        net.point(i, (k + 1) / 1200, true),
      );
    near(courtGuide(net, i)!.length, length, 0.002);
  }
  assert.ok(courtGuide(net, -56660)!.length > courtGuide(net, 56660)!.length);
});
