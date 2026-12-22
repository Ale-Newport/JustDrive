import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net } from "./network-fixture.ts";
import survey from "../core/segura.json";
import {
  changeSite,
  lines,
  station,
  frame,
  marked,
  east,
  bays,
  dividers,
  obliqueSpaces,
  fondosArea,
  length,
} from "../core/fondos.ts";
import { fondosParking, offset } from "../core/parking.ts";
import { trafficModel, hullContact, vehicleContact } from "../core/contact.ts";
import { cars, vehicle, advance } from "../core/vehicle.ts";
import { Traffic } from "../core/traffic.ts";
import { coverage } from "../core/paint-area.ts";
import { homeArea, homeSite, homeLines } from "../core/home.ts";
import { axisPaint } from "../core/hoya-axis.ts";
import { at } from "../core/light-frame.ts";
import { Batch } from "../apps/web/world.ts";
import { fondosStreet } from "../apps/web/fondos.ts";
import { wells, smallPart, seguraRoof } from "../apps/web/segura.ts";
import { skylineGeometry } from "../apps/web/skyline.ts";
const { edge } = changeSite(net)!;
const course = net.withPassingCourse();
const close = (a: number, b: number, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("La calle y el circuito no intercambian sus plazas ni sus marcas al alternar sesiones", () => {
  assert.ok(course.twoLaneCourse && !net.twoLaneCourse);
  assert.equal(survey.support.filter((n) => n === 3).length, 64);
  assert.equal(dividers.length, 72);
  assert.equal(survey.marks.length, 92);
  for (const {
    a: [u, q],
    b: [U, Q],
  } of dividers) {
    const p = station((u + U) / 2, (q + Q) / 2);
    assert.ok(marked(p) && !marked(p, true));
    close(fondosArea(p, p.yaw, 0.21, true), 0);
    assert.ok(fondosArea(p, p.yaw, 0.21) > 0.5);
  }
  for (const t of [false, true, false]) {
    const b = new Batch();
    fondosStreet(b, new Batch(), t ? course : net, false, 1);
    assert.equal(b.angledParking, !t);
    // Compare every paint quadrilateral in the actual mesh to its physics rectangle.
    const expected = lines(t),
      white = new T.Color(0xf5f2df);
    let count = 0;
    for (let i = 0; i < b.rgb.length; i += 18) {
      if (
        b.rgb[i] !== white.r ||
        b.rgb[i + 1] !== white.g ||
        b.rgb[i + 2] !== white.b
      )
        continue;
      const a = frame({
        x: (b.xyz[i] + b.xyz[i + 12]) / 2,
        z: (b.xyz[i + 2] + b.xyz[i + 14]) / 2,
      });
      const {
        a: [u, q],
      } = expected[count++];
      close(a.u, u);
      close(a.q, q);
    }
    assert.equal(count, expected.length);
  }
});

test("Las cuatro esquinas de los 57 coches dejan libre el carril y no se solapan", () => {
  assert.equal(obliqueSpaces().length, 53);
  const parked = fondosParking(net);
  assert.equal(parked.length, 57);
  const west = parked.filter((p) => frame(p).q < 0);
  assert.equal(west.length, 38);
  assert.deepEqual(
    parked.filter((p) => frame(p).q > 0),
    fondosParking(course).filter((p) => frame(p).q > 0),
  );
  for (const [i, p] of parked.entries()) {
    const s = cars[p.index],
      { u, q } = frame(p);
    for (const sign of [-1, 1])
      for (const side of [-1, 1]) {
        const corner = frame(
          offset(p, (sign * s.length) / 2, (side * s.width) / 2),
        ).q;
        assert.ok(
          q < 0
            ? corner > bays.lo && corner < -0.02
            : corner > east && corner < bays.hi,
          `${u} ${q} ${corner}`,
        );
      }
    for (const k of [80, 161, 246]) assert.ok(Math.abs(k - u) >= 8);
    for (const other of parked.slice(i + 1))
      assert.ok(!hullContact(p, s, other, cars[other.index]));
    for (const [j] of cars.entries())
      assert.ok(!vehicleContact(vehicle(j, station(u, east / 2)), p, s));
    assert.ok(vehicleContact(vehicle(0, p), p, s));
  }
});

test("En circulación normal una cola de seis espera y reanuda sin invadir la espiga", () => {
  const parking = fondosParking(net);
  for (const hz of [24, 30, 60]) {
    for (const reverse of [false, true]) {
      const world = new Traffic(net, 0, hz),
        lead = vehicle(0, station(138, 1.71));
      for (let i = 0; i < 6; i++) {
        const d = 10 + 16 * i;
        world.agents.push({
          ...station(d, 1.71),
          edge,
          next: 0,
          t: d / length,
          indicator: 0,
          braking: false,
          v: 6,
          wait: 0,
          target: 0.78,
          done: false,
        });
      }
      if (reverse) world.agents.reverse();
      for (let n = 0; n < 40 * hz; n++) {
        const seconds = n / hz;
        const t = Math.max(0, seconds - 25);
        lead.v = Math.min(6, 1.5 * t);
        Object.assign(
          lead,
          station(138 + (t < 4 ? 0.75 * t * t : 6 * t - 12), 1.71),
        );
        world.tick(1 / hz, seconds, lead, edge);
        for (const [i, a] of world.agents.entries()) {
          const spec = cars[trafficModel(i)];
          if (n === 24 * hz) assert.ok(a.v < 0.1);
          if (n === 39 * hz) assert.ok(a.v > 2);
          assert.equal(a.passing, undefined);
          close(frame(a).q, 1.71, 0.003);
          assert.ok(!vehicleContact(lead, a, spec));
          for (const [j, d] of world.agents.entries())
            if (i < j)
              assert.ok(!hullContact(a, spec, d, cars[trafficModel(j)]));
          for (const p of parking)
            if (Math.abs(a.z - p.z) < 6)
              assert.ok(!hullContact(a, spec, p, cars[p.index]));
        }
      }
    }
  }
});

test("La integral de la huella conserva los solapes, el giro y los extremos de trazo", () => {
  const x = {
    a: [-1, 0] as [number, number],
    b: [1, 0] as [number, number],
    width: 0.1,
  };
  const line = coverage([x]),
    cross = coverage([x, x, { a: [0, -1], b: [0, 1], width: 0.07 }]);
  close(line(0, 0, 0, 0.2), 0.5);
  close(line(1, 0, 0, 0.2), 0.25);
  close(line(0, 0.1, 0, 0.2), 0.25);
  close(line(0, 0, Math.PI / 2, 0.2), 0.1 / 0.14);
  close(cross(0, 0, 0, 0.2), 0.75);
  for (let i = -90; i <= 90; i++) {
    const a = (i * Math.PI) / 180;
    const k = cross(0.04, 0.023, a, 0.225);
    assert.ok(k >= 0 && k <= 1);
    close(k, cross(0.04, 0.023, a + Math.PI, 0.225));
  }
  for (const [u, v, q] of axisPaint) {
    const p = at((u + v) / 2, q);
    close(homeArea(p, p.yaw, 0.21), 0.146 / 0.21);
  }
  for (const {
    a: [u, q],
    b: [v, r],
  } of homeLines) {
    const p = at((u + v) / 2, (q + r) / 2, homeSite);
    const k = homeArea(p, p.yaw, 0.21);
    assert.ok(k > 0 && k <= 1);
    close(k, homeArea(p, p.yaw + Math.PI, 0.21));
  }
});

test("Las doce configuraciones mezclan agarre de pintura y asfalto en las cuatro ruedas", () => {
  for (const [index, s] of cars.entries())
    for (const wet of [false, true]) {
      for (const j of [0, 1, 2, 3]) {
        const tire = station(26.4, 0.08);
        const c = vehicle(
          index,
          offset(
            tire,
            -((j < 2 ? 1 : 0) - s.staticFront) * s.base,
            (j % 2 ? -0.5 : 0.5) * s.track,
          ),
        );
        const plane = net.contactPlane(c, edge, s);
        const k = plane.patches![j].paintShare!;
        assert.ok(k > 0.45 && k < 0.5);
        assert.equal(plane.patches![j].material, "asphalt");
        advance(
          c,
          { gas: 0, brake: 0, steer: 0, clutch: 1, hand: false },
          plane,
          wet,
          false,
          false,
        );
        close(c.tyres[j].grip, wet ? 0.61 - 0.17 * k : 0.97 - 0.11 * k);
        if (j < 2) {
          c.tyres[j].steer = 0.48;
          const f = net.contactPlane(c, edge, s).patches![j].paintShare!;
          close(f, fondosArea(tire, tire.yaw + 0.48, s.tread));
          assert.ok(Math.abs(f - k) > 0.0005);
        }
      }
    }
});

test("Cuatro patios caen sobre sus plantas bajas y la cubierta descontada se conserva a distancia", () => {
  const rows = Object.values(net.palmas!.city.additions).flat();
  const raw = rows.find((r) => wells(r).length)!;
  assert.ok(raw);
  assert.equal(rows.filter(smallPart).length, 47);
  for (const part of survey.infill) assert.ok(smallPart(part));
  const other = raw.slice();
  other[4]++;
  assert.equal(wells(other).length, 0);
  const outer: T.Vector2[] = [];
  for (let i = 1; i < raw.length; i += 2)
    outer.push(new T.Vector2(raw[i] / 10, raw[i + 1] / 10));
  const holes = wells(raw);
  close(
    holes.reduce((n, h) => n + Math.abs(T.ShapeUtils.area(h)), 0),
    320.86,
  );
  for (const h of holes) {
    const floor = rows.find(
      (p) =>
        p[0] === 31 &&
        p[1] === Math.round(h[0].x * 10) &&
        p[2] === Math.round(h[0].y * 10),
    )!;
    assert.ok(floor && smallPart(floor));
    for (const [i, a] of h.entries()) {
      const j = (h.length - i) % h.length;
      close(a.x, floor[2 * j + 1] / 10);
      close(a.y, floor[2 * j + 2] / 10);
    }
  }
  const b = new Batch();
  assert.ok(seguraRoof(b, raw, outer, 140, 159, true));
  const area = (pts: ArrayLike<number>) => {
    let sum = 0;
    for (let i = 0; i < pts.length; i += 9)
      if (pts[i + 1] === pts[i + 4] && pts[i + 1] === pts[i + 7])
        sum +=
          Math.abs(
            (pts[i + 3] - pts[i]) * (pts[i + 8] - pts[i + 2]) -
              (pts[i + 6] - pts[i]) * (pts[i + 5] - pts[i + 2]),
          ) / 2;
    return sum;
  };
  const clean = new Batch();
  seguraRoof(clean, raw, outer, 140, 159, false);
  close(area(clean.xyz), 1726.245);
  assert.ok(b.xyz.every(Number.isFinite) && b.xyz.length > clean.xyz.length);
  const sky = skylineGeometry(net, [raw], 0, 0);
  assert.equal(sky.userData.buildings, 1);
  close(
    area(sky.toNonIndexed().getAttribute("position").array),
    1726.245,
    0.24,
  );
  sky.dispose();
});

test("Al cruzar una raya mojada el agarre no salta al pasar el centro del neumático", () => {
  // The right edge of the white strip is at 75 mm in this coordinate frame.
  for (const [index, s] of cars.entries()) {
    let last = 0;
    for (let n = 0; n <= 210; n++) {
      const point = station(26.4, n * 0.001);
      const car = vehicle(
        index,
        offset(point, -(1 - s.staticFront) * s.base, s.track / 2),
      );
      const plane = net.contactPlane(car, edge, s);
      advance(
        car,
        { gas: 0, brake: 0, steer: 0, clutch: 1, hand: false },
        plane,
        true,
        false,
        false,
      );
      const value = car.tyres[0].grip;
      assert.ok(value >= 0.44 && value <= 0.610001);
      if (n) {
        assert.ok(value >= last - 1e-8);
        assert.ok(value - last < 0.001);
      }
      last = value;
    }
    close(last, 0.61);
  }
});

test("Los vidrios de los portales conservan el sentido de fachada y un atributo distinto del de las ventanas", () => {
  const b = new Batch();
  b.quad([0, 0, 0], [0, 0, 1], [0, 2, 1], [0, 2, 0], 0x334455);
  b.glazing.lobby(b.xyz, 0);
  b.quad([0, 3, 0], [0, 3, 1], [0, 4, 1], [0, 4, 0], 0x334455);
  b.glazing.pane(18, 0, 1);
  const mesh = b.mesh(),
    uv = mesh.geometry.getAttribute("pane");
  for (let i = 0; i < 6; i++) {
    assert.ok(uv.getZ(i) < -0.005 && uv.getZ(i + 6) > 0.005);
    close(uv.getZ(i), -uv.getZ(i + 6));
    close((uv.getZ(i + 6) * 32767 - 16000) / 4800, Math.PI / 2, 0.00011);
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
});
