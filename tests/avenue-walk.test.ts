import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  avenues,
  crossSection,
  avenueAccess,
  avenueArea,
  avenueStrokes,
  avenueGrates,
  avenueContact,
  avenueLip,
  avenueSlab,
  avenueDrains,
  avenueOrigin,
} from "../core/avenue.ts";
import { at, frame } from "../core/light-frame.ts";
import { barHalf, signalMarks } from "../core/lights.ts";
import { offset, avenueCurb } from "../core/parking.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { intrudes, crownEdge } from "../apps/web/streets.ts";
import canopy from "../core/canopy.json";
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-6, `${a} frente a ${b}`);

test("Siete Palmas · los ocho pasos enlazan las dos lecturas del PNOA con la pintura de la avenida", () => {
  const marks = avenues.flatMap((a) => a.rows.flatMap((z) => z.stripes));
  assert.equal(marks.length, 80);
  assert.equal(marks.filter((s) => s.paired).length, 63);
  assert.equal(marks.filter((s) => !s.source).length, 6);
  assert.equal(
    marks.flatMap((s) => [s.loSource, s.hiSource]).filter((i) => i < 0).length,
    22,
  );
  // The seven measured outer arcs add 29 chords to the original mask.
  assert.equal(avenueStrokes.length, 2134 + 29);
  const ovals = avenues.flatMap((a) => a.survey.ovals);
  assert.equal(ovals.length, 15);
  assert.equal(ovals.filter((o) => o.contrast > 40).length, 13);
  for (const a of avenues) {
    const stop = a.survey.bars[a.survey.stop];
    near(stop.u, a.site.stop);
    near(stop.width / 2, barHalf(a.site, 1));
    for (const z of a.rows) {
      assert.equal(z.stripes.length, 10);
      for (const [j, { lo, hi, q, width }] of z.stripes.entries()) {
        assert.ok(
          hi - lo >= 3.8 && hi - lo < 7 && width >= 0.34 && width <= 0.65,
        );
        const mid = (lo + hi) * 0.5;
        near(avenueArea(a, at(mid, q, a.site), a.site.yaw, 0.2), 1);
        for (const side of [-1, 1])
          near(
            avenueArea(
              a,
              at(mid, q + side * width * 0.5, a.site),
              a.site.yaw + side * 0.36,
              0.2,
            ),
            0.5,
          );
        if (z === a.signal) {
          const m = signalMarks(a.site)[j];
          near(lo, m.lo);
          near(hi, m.hi);
          near(q, (m.left + m.right) / 2);
          near(width, m.right - m.left);
        }
      }
    }
  }
});

test("Pintor Felo Monzón · el borde de cada una de las 17 bandas reparte la huella entre pintura y asfalto", () => {
  assert.equal(avenues.flatMap((a) => a.survey.bars).length, 17);
  for (const a of avenues)
    for (const b of a.survey.bars) {
      assert.ok(b.n >= 34 && Math.abs(b.check.u - b.u) < 0.14);
      const q = crossSection(a, b.u).main;
      const edge = net.nearest(at(b.u, q, a.site), 8).edge;
      for (const [i, s] of cars.entries()) {
        near(avenueArea(a, at(b.u, q, a.site), a.site.yaw, s.tread), 1);
        for (const sign of [-1, 1]) {
          const p = at(b.u + (sign * b.width) / 2, q, a.site);
          const c = vehicle(
            i,
            offset(p, -s.base * (1 - s.staticFront), s.track / 2),
          );
          c.tyres[0].steer = sign * 0.39;
          const patch = net.contactPlane(c, edge, s).patches![0];
          near(patch.paintShare!, 0.5);
          near(patch.height, 0.0005);
        }
      }
    }
});

test("Pintor Felo Monzón · las 25 rejillas conservan orientación, hundimiento y pérdida de adherencia en mojado", () => {
  let count = 0;
  for (const road of avenues)
    for (const { a, b, width } of avenueGrates.get(road)!) {
      const grate = avenueDrains[count++];
      const p = {
        ...at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, road.site),
        yaw: road.site.yaw + Math.atan2(b[1] - a[1], b[0] - a[0]),
      };
      near(p.x, avenueOrigin.x + (grate.a[0] + grate.b[0]) / 2);
      near(p.z, avenueOrigin.z + (grate.a[1] + grate.b[1]) / 2);
      const sample = (q: number) => {
        const patch: Patch = { material: "asphalt", height: 0 };
        avenueContact(road, at(0, q, p), p.yaw, patch, 0.2, 0.29);
        return patch;
      };
      const full = sample(0),
        inside = sample(-0.4);
      near(full.drainShare!, 1);
      near(full.rise!, -0.008);
      assert.equal(inside.drainShare, undefined);
      for (const sign of [-1, 1]) {
        const half = sample((sign * width) / 2);
        near(half.drainShare!, 0.5);
        near(half.rise!, -0.004);
        assert.ok(half.bank! * sign > 0);
        assert.ok(
          patchGrip(full, true) < patchGrip(half, true) &&
            patchGrip(half, true) < patchGrip(inside, true),
        );
      }
    }
  assert.equal(count, 25);
  assert.equal(count, avenueDrains.length);
});

test("Pintor Felo Monzón · los 16 rebajes admiten las ruedas y mantienen el bordillo después del paso", () => {
  for (const a of avenues)
    for (const z of a.rows)
      for (const side of [-1, 1]) {
        const u = (z.lo + z.hi) / 2;
        const lip = (v: number) =>
          side < 0 ? crossSection(a, v).left : crossSection(a, v).right;
        const edge = net.nearest(at(u - 3, 0, a.site), 8).edge;
        near(avenueLip(a, u), 0.021);
        near(avenueSlab(a, u, 0.84), 0.012);
        near(avenueSlab(a, u, 2.66), 0.145);
        near(avenueLip(a, z.hi + 0.5), 0.083);
        for (const [i, s] of cars.entries()) {
          const c = vehicle(
            i,
            offset(
              at(u, lip(u), a.site),
              -s.base * (1 - s.staticFront),
              s.track / 2,
            ),
          );
          c.tyres[0].steer = 0.37;
          const patch = net.contactPlane(c, edge, s).patches![0];
          near(patch.rise!, 0.0105);
          near(patch.pavingShare!, 0.5);
          assert.ok(patch.bank! * side > 0);
          // A long car can still have its rear tyre on the full-height kerb.
          const rear = avenueCurb(c, a.site.way);
          assert.equal(!!rear, avenueLip(a, u - s.base) > 0.072);
          if (rear) assert.ok(side * rear.lever > 0.6);
          const centred = vehicle(
            i,
            offset(
              at(u, lip(u), a.site),
              s.base * (s.staticFront - 0.5),
              (-side * s.track) / 2,
            ),
          );
          assert.equal(avenueCurb(centred, a.site.way), undefined);
          const v = z.hi + 7;
          const hit = vehicle(i, at(v, lip(v) - (side * s.track) / 2, a.site));
          assert.ok(avenueCurb(hit, a.site.way));
        }
      }
});

test("Paseo de Siete Palmas · 112 alcances contrastados y ocho posiciones de arbolado incompatibles con los rebajes", () => {
  const features = Object.values(net.palmas!.layers).flat();
  const points = new Map(
    features
      .filter(([k]) => k === "tree")
      .map(([, id, x, z]) => [id, { x: x / 10, z: z / 10 }]),
  );
  const omitted = [...points.values()].filter(avenueAccess);
  assert.equal(omitted.length, 8);
  for (const p of omitted) assert.ok(intrudes(net, p.x, p.z));
  for (const [id, , extent, ...flights] of canopy.avenida) {
    const p = points.get(id!)!;
    assert.ok(p && !intrudes(net, p.x, p.z));
    assert.equal(crownEdge.get(id!), extent);
    assert.ok(
      flights.filter((v) => v !== null && Math.abs(v - extent!) <= 1.05)
        .length >= 2,
    );
    assert.ok(avenues.some((a) => Math.abs(frame(p, a.site).u) < 144));
  }
  const hedge = features.filter(
    ([k, id]) => k === "hedge" && id >= 1193224762 && id <= 1193224801,
  );
  assert.equal(new Set(hedge.map(([, id]) => id)).size, 40);
  assert.equal(hedge.length, 76);
});
