import { test } from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  commercialLane,
  mallStops,
  paintBands,
  stripeQ,
  boulevards,
  boulevard,
  mallPaint,
  mallArea,
  mallZebras,
  kerbWidth,
} from "../core/mall.ts";
import { arcade, mallIndex } from "../apps/web/mall.ts";
import { Batch } from "../apps/web/world.ts";
import { approach, venues } from "../core/venues.ts";
import { vehicle, cars, advance } from "../core/vehicle.ts";
import { wheelExtent, avenueCurb, shoppingParking } from "../core/parking.ts";
import { vehicleContact, type Trunk } from "../core/contact.ts";
import { roofDeck } from "../apps/web/roof-deck.ts";
import { Group, Vector3, Triangle, Mesh, BackSide, FrontSide } from "three";
import deck from "../apps/web/deck.json";

import plan from "../apps/web/mall.json";

test("Siete Palmas reconoce las dos parcelas y dos cubiertas por su perímetro completo", () => {
  const rows: number[][] = ["45_11", "45_12"].flatMap((k) =>
    JSON.parse(new TextDecoder().decode(binary("tiles/" + k))),
  );
  const rings = rows.filter((row) => mallIndex(row) >= 0);
  assert.deepEqual(rings.map(mallIndex).sort(), [0, 1, 2, 3]);
  for (const r of rings) {
    const other = r.slice();
    other[7] += 1;
    assert.equal(mallIndex(other), -1);
  }
  const b = new Batch(),
    columns: Trunk[] = [];
  arcade(b, net, 2, columns);
  const surface = (k: number) => new Vector3().fromArray(b.xyz, k);
  let lenses = 0;
  const facets = (plan.roofs[0].outline.length - 2) * 9;
  for (let i = facets; i < b.xyz.length; i += 3) {
    if (b.rgb[i] < 2) continue;
    const lens = surface(i);
    assert.ok(lens.y - net.height(lens.x, lens.z) > 3.2);
    lens.y += 0.136;
    let gap = Infinity;
    for (let j = 0; j < facets; j += 9) {
      const face = new Triangle(surface(j), surface(j + 3), surface(j + 6));
      gap = Math.min(
        gap,
        face.closestPointToPoint(lens, new Vector3()).distanceTo(lens),
      );
    }
    assert.ok(gap < 0.0001);
    lenses++;
  }
  assert.ok(lenses >= 60 * 6 && lenses % 12 === 0);
  arcade(b, net, 3, columns);
  assert.ok(
    columns.length >= 20 && b.xyz.length > 400 && b.xyz.every(Number.isFinite),
  );
  assert.deepEqual(
    plan.tiers.map((t) => t.level),
    [2, 3, 4],
  );
  assert.equal(plan.wings[0].height, 20);
  assert.equal(plan.plots[1].height, 18);
  for (const [x, z, r] of plan.domes) {
    assert.ok(r > 6 && r < 8);
    assert.ok(net.nearest({ x, z }, 90).d > r);
  }
});
test("Las salidas comerciales corresponden a su calzada de Pintor Felo Monzón y tienen espacio para los doce vehículos", () => {
  for (const [i, edge] of [19416, 230985, 19422].entries()) {
    const site = approach(net, venues[i + 15].name)!;
    assert.equal(site.edge, edge);
    const p = net.point(edge, site.t, true);
    const r = boulevard(net.way(edge)[0], p)!;
    const { u, q } = frame(p, r);
    assert.ok(Math.abs(q - [-0.23, 1.18, 1.32][i]) < 0.17, String(q));
    assert.ok(u > 10 && r.length - u > 10);
    for (const k of cars.keys())
      assert.equal(avenueCurb(vehicle(k, p), r.way), undefined);
    for (const dir of [-1, 1]) {
      const c = vehicle(0, at(u, dir * (kerbWidth(r, u, dir) - 0.78), r));
      assert.ok(avenueCurb(c, r.way)!.depth > 0.04);
    }
  }
});
test("Ocho pasos y 80 franjas comparten el contacto del neumático con la geometría", () => {
  assert.equal(mallZebras.size, 8);
  let count = 0;
  for (const r of boulevards)
    for (const zebra of r.crossings) {
      const n = net.nearest(zebra, 6);
      assert.ok(n.d < 1);
      const edge = [...net.near(zebra.x, zebra.z, 6)].find(
        (i) =>
          net.way(i)[0] === r.way &&
          Math.abs(frame(net.point(i, 0.5), r).q) < 0.5,
      )!;
      assert.ok(edge);
      for (const { q } of zebra.stripes) {
        const p = at(0, q, zebra);
        assert.equal(mallPaint(r, p), true);
        assert.equal(mallPaint(r, at(0, q + 0.4, zebra)), false);
        const car = cars[0],
          base = at(
            -(1 - car.staticFront) * car.base,
            q + car.track * 0.5,
            zebra,
          );
        const surface = net.contactPlane(base, edge, car);
        assert.equal(surface.patches?.[0].material, "paint");
        count++;
      }
    }
  assert.equal(count, 80);
});

test("Felo Monzón mantiene la cadencia y comparte los once ajustes con los neumáticos", () => {
  let count = 0,
    lines = 0,
    detections = 0;
  for (const [i, r] of boulevards.entries()) {
    const edge = [19417, 19422, 230985, 79976][i];
    const bands = [...paintBands(r)];
    assert.ok(r.pattern.step > 7.39 && r.pattern.step < 7.53);
    detections += r.pattern.dashes;
    for (const band of bands) {
      if (band.line === r.middle) count++;
      else lines++;
      for (const k of [0.2, 0.5, 0.75]) {
        const u = band.start + k * (band.end - band.start),
          q = stripeQ(band.line, u);
        assert.ok(mallPaint(r, at(u, q, r)));
        assert.ok(!mallPaint(r, at(u, q + 0.09, r)));
        const s = cars[0],
          pose = at(u - s.base * (1 - s.staticFront), q + 0.5 * s.track, r);
        const patch = net.contactPlane(
          pose,
          i === 0 && u < 39.3 ? 19416 : edge,
          s,
        ).patches![0];
        assert.equal(patch.material, "paint");
      }
      if (band.line === r.middle && band.end < r.length - 9) {
        const u = band.end + 1;
        assert.ok(!mallPaint(r, at(u, stripeQ(band.line, u), r)));
      }
    }
    for (const u of [0, r.length])
      assert.ok(Math.abs(frame(commercialLane(r, u), r).q - 1.56) < 0.001);
  }
  assert.equal(count, 84);
  assert.equal(lines + 4, 11);
  assert.equal(detections, 70);
  const a = net.point(19416, 1, true),
    b = net.point(19417, 0, true);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.001);
  assert.ok(Math.abs(a.yaw - b.yaw) < 0.0001);
});
test("Cada carrocería atraviesa ambos sentidos del frente comercial sin invadir el estacionamiento", () => {
  const carsAtRest = shoppingParking(net);
  assert.equal(mallStops.size, 7);
  assert.equal(carsAtRest.length, 42);
  for (const p of carsAtRest) {
    const r = boulevards.find((r) => boulevard(r.way, p))!;
    const local = frame(p, r);
    assert.ok(
      Math.abs(local.q) + cars[p.index].width / 2 <
        kerbWidth(r, local.u, local.q),
    );
    if (local.q > 0)
      for (const stop of r.stops) assert.ok(Math.abs(stop.u - local.u) > 10);
    assert.equal(avenueCurb(vehicle(p.index, p), r.way), undefined);
  }
  for (const i of [19416, 19417, 19422, 230985, 79976]) {
    for (let u = 0; u <= net.len(i); u += 1) {
      const pose = net.point(i, u / net.len(i), true);
      for (const index of cars.keys()) {
        const car = vehicle(index, pose);
        assert.equal(avenueCurb(car, net.way(i)[0]), undefined);
        for (const p of carsAtRest)
          assert.equal(vehicleContact(car, p, cars[p.index]), undefined);
      }
    }
  }
});
test("Seis pistas de la cubierta comercial, una transversal, sin solapes en ambos niveles de detalle", () => {
  assert.equal(deck.courts.length, 6);
  assert.equal(deck.courts.filter((c) => c.transverse).length, 1);
  for (const [i, court] of deck.courts.entries()) {
    for (const other of deck.courts.slice(0, i)) {
      const sum = Number(court.transverse) + Number(other.transverse);
      assert.ok(
        Math.abs(court.u - other.u) > 20 - 5 * sum ||
          Math.abs(court.q - other.q) > 10 + 5 * sum,
      );
    }
  }
  for (const detail of [true, false]) {
    const batch = new Batch(),
      group = new Group();
    roofDeck(batch, group, 241, detail);
    assert.ok(batch.xyz.length > 10000 && batch.xyz.every(Number.isFinite));
    assert.equal(group.children.length, 2 * Number(detail));
    if (detail) {
      const [back, front] = group.children;
      assert.ok(back instanceof Mesh && front instanceof Mesh);
      assert.equal(back.geometry, front.geometry);
      assert.equal(back.material.side, BackSide);
      assert.equal(front.material.side, FrontSide);
      assert.equal(back.id + 1, front.id);
    }
  }
});

test("Siete Palmas · el bordillo exterior se estima en los cuatro tramos con cinco o más coincidencias distribuidas en dos ortofotos", async () => {
  const survey = (await import("../core/mall-edge.json")).default;
  assert.deepEqual(
    boulevards.map((r) =>
      r.profile ? [r.profile.first, r.profile.last] : r.outer,
    ),
    [5.5, [5.701, 5.905], [5.041, 4.467], 5.825],
  );
  for (const r of boulevards) {
    const data = survey.find((d) => d.way === r.way)!;
    if (data.curb) {
      assert.ok(
        data.samples.length >= 5 &&
          data.samples.at(-1)![0] - data.samples[0][0] >= 60,
      );
      const sorted = data.samples
        .map(([, a, b]) => {
          assert.ok(Math.abs(a - b) < 0.18);
          return (a + b) * 0.5;
        })
        .sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      assert.ok(
        Math.abs(
          0.5 * (sorted[mid] + sorted[sorted.length - mid - 1]) - r.outer,
        ) < 1e-6,
      );
    } else {
      assert.ok(data.samples.length < 5);
      const samples = r.profile!.samples;
      assert.ok(
        samples.length >= 5 && samples.at(-1)![0] - samples[0][0] >= 60,
      );
      for (const [, a, b] of samples) assert.ok(Math.abs(a - b) <= 0.18);
    }
    for (const side of [-1, 1]) {
      assert.equal(
        kerbWidth(r, 0, side),
        side > 0 ? r.crossings[0].right : r.crossings[0].left,
      );
      assert.equal(
        kerbWidth(r, r.length, side),
        side > 0 ? r.crossings[1].right : r.crossings[1].left,
      );
      const lip = kerbWidth(r, 24, side);
      const rate =
        r.profile && side > 0
          ? (r.profile.last - r.profile.first) / r.length
          : 0;
      assert.equal(
        lip,
        side > 0 ? (r.profile?.first ?? r.outer) + rate * 24 : 4.93,
      );
      for (const [index, s] of cars.entries()) {
        const tangent = Math.atan(rate);
        const first =
          rate > 0 ? -s.staticFront * s.base : (1 - s.staticFront) * s.base;
        const room =
          lip +
          rate * first -
          s.track / 2 -
          wheelExtent(s, tangent, 0.14) / Math.cos(tangent);
        const test = (offset: number) =>
          avenueCurb(vehicle(index, at(24, side * (room + offset), r)), r.way);
        assert.equal(test(-0.001), undefined);
        assert.ok(
          Math.abs(test(0.001)!.depth - 0.001 * Math.cos(tangent)) < 1e-6,
        );
      }
    }
  }
});
test("Siete Palmas · la fracción de pintura cambia al pasar los lados, los extremos y las esquinas de las 80 franjas", () => {
  for (const r of boulevards)
    for (const z of r.crossings)
      for (const { q, width, start, end } of z.stripes)
        for (const yaw of [0, 0.28, -1.08, Math.PI]) {
          const area = (x: number, d: number) =>
            mallArea(r, at(x, q + d, z), z.yaw + yaw, 0.22);
          assert.ok(Math.abs(area(0, 0) - 1) < 1e-6);
          assert.ok(Math.abs(area(0, width / 2) - 0.5) < 1e-6);
          assert.ok(Math.abs(area(end, 0) - 0.5) < 1e-6);
          assert.ok(
            Math.abs(area(end, width / 2) + area(start, width / 2) - 0.5) <
              1e-6,
          );
          assert.equal(area(0, 0.5), 0);
        }
});
test("Siete Palmas · los límites de los 91 trazos longitudinales tienen adherencia parcial con las doce carrocerías", () => {
  for (const [i, r] of boulevards.entries()) {
    for (const band of paintBands(r)) {
      const u = (band.start + band.end) / 2;
      const q = stripeQ(band.line, u);
      const p = at(u, q, r);
      for (const [index, s] of cars.entries()) {
        const k = (2 * band.half) / s.tread;
        assert.ok(Math.abs(mallArea(r, p, p.yaw, s.tread) - k) < 1e-6);
        assert.ok(
          Math.abs(
            mallArea(
              r,
              at(band.start, stripeQ(band.line, band.start), r),
              p.yaw,
              s.tread,
            ) -
              k * 0.5,
          ) < 1e-6,
        );
        const edge = [u < 39.3 ? 19416 : 19417, 19422, 230985, 79976][i];
        const c = vehicle(
          index,
          at(
            u - s.base * (1 - s.staticFront),
            q + 0.5 * s.track + band.half + 0.01,
            r,
          ),
        );
        c.tyres[0].steer = -0.32;
        const plane = net.contactPlane(c, edge, s);
        const f = mallArea(
          r,
          at(u, q + band.half + 0.01, r),
          p.yaw - 0.32,
          s.tread,
        );
        assert.ok(f > 0.35 && f < 0.5);
        assert.ok(Math.abs(plane.patches![0].paintShare! - f) < 1e-6);
        assert.equal(plane.patches![0].material, "asphalt");
        advance(
          c,
          { brake: 0, gas: 0, hand: false, clutch: 1, steer: 0 },
          plane,
          true,
        );
        assert.ok(Math.abs(c.tyres[0].grip - (0.61 - 0.17 * f)) < 1e-6);
      }
    }
  }
});
