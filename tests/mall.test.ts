import { test } from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  boulevards,
  boulevard,
  mallPaint,
  mallZebras,
  kerbWidth,
  stripeCenters,
} from "../core/mall.ts";
import { arcade, mallIndex } from "../apps/web/mall.ts";
import { Batch } from "../apps/web/world.ts";
import { approach, venues } from "../core/venues.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { avenueCurb } from "../core/parking.ts";
import type { Trunk } from "../core/contact.ts";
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
    assert.ok(q > 1.3 && q < 1.8);
    assert.ok(u > 10 && r.length - u > 10);
    for (const k of cars.keys())
      assert.equal(avenueCurb(vehicle(k, p), r.way), undefined);
    for (const dir of [-1, 1]) {
      const c = vehicle(0, at(u, dir * (kerbWidth(r, u) - 0.78), r));
      assert.ok(avenueCurb(c, r.way)!.depth > 0.04);
    }
  }
});
test("Ocho pasos y 77 franjas comparten el contacto del neumático con la geometría", () => {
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
      for (const q of stripeCenters(zebra.count)) {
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
  assert.equal(count, 77);
});
