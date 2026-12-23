import { busSite, BusLesson } from "../core/bus-lesson.ts";
import { bodyCenter } from "../core/contact.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import {
  schoolRows,
  schoolSurvey as survey,
  schoolMarks,
  schoolSetback,
  schoolSlab,
  schoolLip,
  schoolArea,
  schoolContact,
  schoolGrates,
  schoolDrains,
  albahaca,
  curb,
  laneCentre,
} from "../core/saramago.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { offset, schoolCurb } from "../core/parking.ts";
import {
  schoolSection,
  southTie,
  northTie,
} from "../apps/web/school-street.ts";

const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-6, `${a} frente a ${b}`);
const point = (u: number, q: number) => at(u, q, albahaca);

test("Albahaca · comparación de las franjas, las dársenas y el dibujo de la acera en tres ortofotos", () => {
  const stripes = schoolRows.flatMap((r) => r.stripes);
  assert.deepEqual(
    schoolRows.map((r) => r.stripes.length),
    [12, 12],
  );
  const sources = stripes.flatMap((s) => [s.loSource, s.hiSource]);
  assert.deepEqual(
    [0, 1, -1].map((n) => sources.filter((k) => k === n).length),
    [45, 1, 2],
  );
  assert.deepEqual(
    [0, 1].map((i) => stripes.filter((s) => s.checks[i] !== null).length),
    [24, 23],
  );
  assert.deepEqual(
    survey.sides.map((s) => s.dashes.length),
    [60, 64],
  );
  assert.equal(
    survey.sides.flatMap((s) => s.dashes).filter((d) => !d.source).length,
    106,
  );
  assert.equal(survey.paving.length, 31);
  assert.equal(
    survey.paving.filter((p) => p.checks.some((c) => c !== null)).length,
    29,
  );
  assert.equal(survey.lamps.length, 5);
  assert.ok(
    survey.fence.q > 8.5 && survey.fence.q < 9 && survey.cells.length === 34,
  );
  assert.equal(schoolMarks.length, 166);
  for (const { q, width, lo, hi } of stripes) {
    const u = (lo + hi) / 2;
    near(schoolArea(point(u, q), albahaca.yaw, 0.21), 1);
    for (const sign of [-1, 1])
      near(
        schoolArea(
          point(u, q + (sign * width) / 2),
          albahaca.yaw + sign * 0.37,
          0.21,
        ),
        0.5,
      );
  }
});

test("Albahaca · las doce carrocerías reparten el apoyo de la rueda girada en las doce bandas", () => {
  assert.equal(survey.bars.length, 4);
  assert.equal(survey.bands.length, 8);
  for (const b of [...survey.bands, ...survey.bars]) {
    assert.ok(b.n >= 34);
    const q = laneCentre + b.side * 2;
    for (const [index, s] of cars.entries()) {
      near(schoolArea(point(b.u, q), albahaca.yaw, s.tread), 1);
      for (const sign of [-1, 1]) {
        const p = point(b.u + (sign * b.width) / 2, q);
        const car = vehicle(
          index,
          offset(p, -s.base * (1 - s.staticFront), s.track / 2),
        );
        car.tyres[0].steer = sign * 0.39;
        const edge = net.nearest(car, 8, false, b.u < 0 ? 222418 : 30835).edge;
        const wheel = net.contactPlane(car, edge, s).patches![0];
        near(wheel.paintShare!, 0.5);
        near(wheel.height, 0.0005);
      }
    }
  }
});

test("Albahaca · la huella parcial de las once rejillas comparte posición con el material del visor", () => {
  assert.equal(schoolGrates.length, 11);
  for (const [i, { a, b, width }] of schoolGrates.entries()) {
    const p = point((a[0] + b[0]) / 2, a[1]),
      m = schoolDrains[i];
    near(p.x, albahaca.x + (m.a[0] + m.b[0]) / 2);
    near(p.z, albahaca.z + (m.a[1] + m.b[1]) / 2);
    const sample = (q: number) => {
      const patch: Patch = { material: "asphalt", height: 0 };
      schoolContact(offset(p, 0, q), albahaca.yaw, patch, 0.2, 0.29);
      return patch;
    };
    const full = sample(0),
      inside = sample(-Math.sign(a[1]) * 0.43);
    near(full.drainShare!, 1);
    near(full.rise!, -0.008);
    assert.equal(inside.drainShare, undefined);
    for (const side of [-1, 1]) {
      const half = sample((side * width) / 2);
      near(half.drainShare!, 0.5);
      near(half.rise!, -0.004);
      assert.ok(half.bank! * side > 0);
      assert.ok(
        patchGrip(full, true) < patchGrip(half, true) &&
          patchGrip(half, true) < patchGrip(inside, true),
      );
    }
  }
});

test("Albahaca · la cota, el peralte y la colisión dejan pasar las ruedas en los cuatro rebajes", () => {
  for (const r of schoolRows)
    for (const side of [-1, 1]) {
      const q = laneCentre + side * curb;
      near(schoolLip(r.u), 0.022);
      near(schoolLip(r.hi + 1.07), 0.144);
      near(schoolSlab(r.u, 0.84), 0.014);
      near(schoolSlab(r.u, 2.54), 0.144);
      const p: Patch = { material: "asphalt", height: 0 };
      schoolContact(point(r.u, q), albahaca.yaw, p, 0.2, -0.37);
      near(p.pavingShare!, 0.5);
      near(p.rise!, 0.011);
      assert.ok(p.bank! * side > 0);
      for (const [i, s] of cars.entries()) {
        const car = vehicle(
          i,
          point(r.u, q - side * (s.track / 2 + s.width * 0.067 - 0.036)),
        );
        assert.equal(schoolCurb(car), undefined);
      }
    }
});

test("El eje de Hoya conserva la vía de paso junto al acceso lateral y alcanza ambos extremos de Albahaca", () => {
  for (const [u, i, t] of [
    [southTie, 222417, 1],
    [northTie, 30837, 0],
  ]) {
    for (const sign of [-1, 1]) {
      const p = point(...schoolSection(u, sign)),
        o = offset(net.point(i, t), 0, sign * 3.12);
      near(p.x, o.x);
      near(p.z, o.z);
    }
  }
  let edge = 222417;
  for (let n = 0; n <= 20; n++) {
    const p = net.point(222418, n / 20, true);
    edge = net.nearest(p, 8, false, edge).edge;
    assert.equal(net.way(edge)[0], 1248256105);
  }
  const slip = net.point(56711, 0.48, true);
  assert.equal(net.nearest(slip, 8, false, 56710).edge, 56711);
});

test("Albahaca · la línea de detención se elige con el sentido de cada acceso", () => {
  for (const [i, edge] of [30834, -30835, 30835, -30836].entries()) {
    const row = schoolRows[i >> 1],
      bar = survey.bars[i];
    assert.equal(net.controls.get(net.to(edge))![1], row.node);
    assert.equal(Math.sign(edge), bar.side);
    near(
      row.station - Math.sign(edge) * schoolSetback(row.node, edge),
      bar.u - (Math.sign(edge) * bar.width) / 2,
    );
  }
});

test("Albahaca · los peatones esperan al jugador, los coches y las guaguas en ambos sentidos", () => {
  for (const [j, row] of schoolRows.entries())
    for (const dir of [-1, 1]) {
      const school = new SchoolCrossings(),
        wait = 3 + j * 8,
        observer = point(row.u, 13);
      const vehicle = (d: number, v: number) => ({
        ...point(row.u - d * dir, laneCentre + dir * 2),
        yaw: albahaca.yaw + (dir < 0 ? Math.PI : 0),
        v,
      });
      const walker = () =>
        school.walkers.find(
          (p) => Math.abs(frame(p, albahaca).u - row.u) < 0.001,
        )!;
      school.tick(0, observer, [], []);
      school.tick(wait, observer, [], []);
      assert.ok(school.requested.has(row.node));
      assert.ok(!walker().walking);
      school.tick(wait + 1, vehicle(26, 11), [], []);
      assert.ok(!walker().walking);
      school.tick(wait + 2, observer, [vehicle(6, 0.44)], []);
      assert.ok(!walker().walking);
      school.tick(wait + 3, observer, [], [{ ...vehicle(10.2, 1.3), bus: 0 }]);
      assert.ok(!walker().walking);
      school.tick(wait + 4, observer, [], [{ ...vehicle(10.2, 0), bus: 0 }]);
      assert.ok(walker().walking);
      const first = walker();
      school.tick(wait + 15, observer, [], []);
      near(walker().progress, 1);
      near(
        Math.abs(frame(first, albahaca).q - frame(walker(), albahaca).q),
        2 * (curb + 0.82),
      );
      school.tick(wait + 16, observer, [], []);
      assert.ok(!school.requested.has(row.node));
      school.tick(wait + 37 + 6 * j, observer, [], []);
      near(Math.abs(walker().yaw - first.yaw), Math.PI);
      school.tick(wait + 50, point(-440, 0), [], []);
      assert.equal(school.walkers.length, 0);
      assert.equal(school.requested.size, 0);
    }
});

test("Práctica de la línea 35 · el margen se mide desde el paragolpes hasta la primera franja que le queda delante", () => {
  const site = busSite(net)!;
  for (const [index, s] of cars.entries())
    for (const yaw of [-0.32, -0.02, 0, 0.24]) {
      const c = vehicle(index, {
        ...point(7.5, -1.7),
        yaw: albahaca.yaw + Math.PI + yaw,
      });
      const lesson = new BusLesson(site, c);
      const p = bodyCenter(c, s);
      let closest = Infinity;
      for (let j = 0; j <= 1000; j++) {
        const { u, q } = frame(
          offset(p, s.length / 2, s.width * (j / 1000 - 0.5)),
          albahaca,
        );
        for (const stripe of schoolRows[0].stripes) {
          if (Math.abs(q - stripe.q) <= stripe.width / 2)
            closest = Math.min(closest, u - stripe.hi);
        }
      }
      assert.ok(Math.abs(closest - lesson.attempt.margin) < 0.001);
    }
});
