import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { distance, angle } from "../core/network.ts";
import { at, frame, feloWest } from "../core/light-frame.ts";
import { progress, traverse } from "../core/lights.ts";
import {
  avenues,
  crossSection,
  avenuePose,
  avenueSlab,
  rampEnd,
} from "../core/avenue.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { avenueCurb, avenueParking, offset } from "../core/parking.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { vehicleContact } from "../core/contact.ts";
import { approach, venues } from "../core/venues.ts";
import {
  paseoSurvey,
  paseoFrame,
  paseoPoint,
  paseoHalf,
  paseoEdge,
  paseoBands,
  paseoMeasured,
  paseoPitch,
  paseoCuts,
  paseoBenches,
  paseoStart,
  paseoEnd,
  avenueFoot,
  paseoHeight,
} from "../core/paseo.ts";
import { promenadePose, loopLength } from "../core/paseo-walk.ts";
import { Pedestrian } from "../apps/web/pedestrian.ts";
const near = (x: number, y: number, d = 1e-7) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);
test("Pintor Felo conserva las observaciones independientes y el eje peatonal de OSM", () => {
  const flights = paseoSurvey.flights;
  assert.deepEqual(
    flights.map((f) => f.bands.length),
    [75, 62, 59],
  );
  assert.equal(paseoMeasured.length, 40);
  assert.equal(paseoSurvey.matches.filter((c) => c[2] !== null).length, 14);
  for (const [i, row] of paseoSurvey.matches.entries()) {
    for (const [j, t] of row.entries())
      if (t !== null) {
        assert.ok(
          flights[j].bands.some(([u, y, r]) => u === t && y >= 8 && r >= 0.6),
        );
        near(t, row[0]!, 0.211);
      }
    assert.ok(paseoCuts.includes(paseoMeasured[i]));
  }
  for (const a of avenues)
    for (const [u, q] of a.median)
      near(paseoFrame(at(u, q, a.site)).q, 0, 0.042);
  near(paseoPitch, 3.05);
  assert.deepEqual(paseoBands, [-2.55, 2]);
  assert.equal(paseoCuts.length, 149);
  near(paseoCuts[0], paseoStart);
  near(paseoCuts.at(-1)!, paseoEnd);
  for (let i = 1; i < paseoCuts.length; i++) {
    const width = paseoCuts[i] - paseoCuts[i - 1];
    assert.ok(width > 2.42 && width < 4.13);
  }
});
test("Las doce parejas de rampas empalman con el paseo sin salto vertical y siguen el sesgo de cada calzada", () => {
  for (const a of avenues) {
    for (let u = a.lo; u < a.hi; u += 0.25) {
      const q = paseoEdge(a, u);
      near(
        paseoFrame(at(u, q, a.site)).q,
        (a === avenues[0] ? 1 : -1) * paseoHalf,
      );
      const w = crossSection(a, u).left - q;
      assert.ok(w >= rampEnd(a, true));
      near(avenueSlab(a, u, w, true), 0.145);
    }
    for (const { lo, hi } of a.allRows) {
      const u = (lo + hi) * 0.5,
        s = crossSection(a, u);
      near(avenueFoot(at(u, s.main, a.site)), 0);
      for (const k of [-1, 1]) {
        const lip = k < 0 ? s.left : s.right;
        for (let d = 0.84; d < 3; d += 0.01)
          near(
            avenueFoot(at(u, lip + k * d, a.site)),
            avenueSlab(a, u, d, k < 0),
            1e-5,
          );
      }
    }
  }
});
test("La rasante tiene caída exterior en los cuatro carriles sin torsión diagonal de la malla de terreno", () => {
  for (const a of avenues)
    for (let u = -130; u <= 118; u += 2) {
      const lane = crossSection(a, u);
      for (const q of [lane.main, lane.main - a.gap]) {
        const p = at(u, q, a.site);
        p.yaw += Math.atan(a.slope);
        const edge = net.nearest(p, 8).edge;
        for (const spec of cars) {
          const g = net.contactPlane(
            offset(p, (spec.staticFront - 0.5) * spec.base, 0),
            edge,
            spec,
          );
          near(g.bank, -0.013, 0.0001);
          assert.ok(Math.abs(g.twist) < 0.000006);
          assert.ok(
            (a === avenues[0] ? 1 : -1) * g.grade > 0.012 &&
              Math.abs(g.grade) < 0.057,
          );
        }
      }
    }
});
test("La interpolación entre calzadas conserva la cota externa y la pendiente en los encuentros", () => {
  const key = {};
  const raw = (x: number, z: number) => 0.03 * (z - 11270) + 0.01 * (x - 45513);
  function level(u: number, q: number) {
    const { x, z } = paseoPoint(u, q);
    return paseoHeight(key, x, z, raw(x, z), raw);
  }
  for (const u of [-275, -248, -237, -211, 6, 149, 173, 179, 191, 207])
    for (const q of [-22.75, -17.92, -6, 0, 6, 17.92, 22.75]) {
      const { x, z } = paseoPoint(u, q),
        h = level(u, q);
      if (u === -275 || u === 207 || Math.abs(q) === 22.75) near(h, raw(x, z));
      near(
        (level(u + 0.001, q) - h) * 1000,
        (h - level(u - 0.001, q)) * 1000,
        0.0003,
      );
      near(
        (level(u, q + 0.001) - h) * 1000,
        (h - level(u, q - 0.001)) * 1000,
        0.0003,
      );
    }
});
test("Las dos salidas se sitúan en el carril general y dejan libres los doce vehículos", () => {
  const parked = avenueParking(net);
  assert.equal(parked.length, 34);
  for (const [i, a] of avenues.entries()) {
    const start = approach(net, venues[44 + i].name)!;
    assert.equal(start.edge, [211667, 56555][i]);
    const pos = net.point(start.edge, start.t, true);
    const { u, q } = frame(pos, a.site);
    near(u, -124, 0.012);
    near(q, crossSection(a, u).main);
    near(angle(pos.yaw - avenuePose(a, u).yaw), 0);
    for (const [j] of cars.entries()) {
      const c = vehicle(j, pos);
      assert.ok(!avenueCurb(c, a.way));
      assert.ok(!parked.some((p) => vehicleContact(c, p, cars[p.index])));
    }
  }
});
test("Las dos semicircunferencias dejan al caminante dentro de las bandas y separado del mobiliario", () => {
  assert.equal(paseoBenches.length, 13);
  assert.equal(paseoBenches.filter((x) => x.bin).length, 5);
  for (let s = 0; s < loopLength; s += 0.05) {
    const p = promenadePose(s),
      next = promenadePose(s + 0.05);
    const { q } = paseoFrame(p);
    assert.ok(q > paseoBands[0] + 1 && q < paseoBands[1] - 1);
    near(distance(p, next), 0.05, 0.00001);
    assert.ok(Math.abs(angle(next.yaw - p.yaw)) < 0.055);
    for (const b of paseoBenches) assert.ok(distance(b, p) > 2);
  }
  near(distance(promenadePose(0), promenadePose(loopLength)), 0);
});
test("Los paseantes ceden en los pasos transversales y en el semáforo durante una vuelta completa", () => {
  const w = new AvenueCrossings(),
    watch = paseoPoint(0, 20);
  let stalls = 0,
    passed = 0,
    closest = Infinity;
  const last: number[] = [];
  for (let n = 0; n < 30 * 560; n++) {
    const t = n / 30 + 5;
    w.tick(t, watch, [], []);
    const walkers = w.walkers.filter((p) => p.route === "paseo");
    assert.equal(walkers.length, 11);
    const crossing = w.walkers.filter((p) => !p.route);
    const k = progress(feloWest, t),
      signal = k === null ? undefined : traverse(feloWest, k);
    if (signal) {
      assert.ok("elevation" in signal && typeof signal.elevation === "number");
      near(signal.elevation, avenueFoot(signal));
      if (signal.elevation === 0.145) passed++;
    }
    for (const [j, p] of walkers.entries()) {
      const s = p.distanceWalked!;
      if (n > 0) assert.ok(s >= last[j] && s - last[j] < 0.04134);
      last[j] = s;
      if (!p.walking) stalls++;
      assert.equal(p.style, j + 3);
      for (const c of crossing) closest = Math.min(closest, distance(p, c));
      if (signal) closest = Math.min(closest, distance(p, signal));
    }
  }
  assert.ok(closest > 1 && passed > 0 && stalls > 0);
  assert.ok(last.every((d, i) => d - (loopLength * i) / 11 > loopLength));
  w.tick(570, paseoPoint(900, 0), [], []);
  assert.equal(w.walkers.length, 0);
  assert.equal(w.requested.size, 0);
});
test("La misma persona conserva el vestuario al cambiar de posición en el grupo de dibujo", () => {
  const p = new Pedestrian(0),
    r = new Pedestrian(2);
  for (let style = 0; style < 15; style++) {
    const w = {
      ...paseoPoint(-50, 1),
      style,
      progress: 0.4,
      walking: true,
      distanceWalked: 27,
    };
    p.move(w, 14, 12);
    r.move(w, 14, 12);
    const count = p.mesh.count;
    assert.ok(count <= p.mesh.instanceMatrix.count);
    assert.deepEqual(p.mesh.instanceColor?.array, r.mesh.instanceColor?.array);
    assert.ok(p.mesh.instanceMatrix.array.every(Number.isFinite));
    assert.equal(p.mesh.children.length, 1);
    r.move(w, 14, 12, 0, false);
    assert.ok(r.mesh.count < count);
  }
});
