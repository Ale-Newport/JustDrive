import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { plazaRoute, plazaReserve, plazaLane } from "../core/barranco-lanes.ts";
import {
  plazaCars,
  plazaPoint,
  plazaWalks,
  plazaBar,
  aisleWay,
  bendWay,
} from "../core/barranco.ts";
import { pilarContact, pilarKerbs } from "../core/pilar.ts";
import { reinaSlab, reinaLand, reinaCars, gardenWalk } from "../core/reina.ts";
import { nameOf, distance, angle } from "../core/network.ts";
import { approach, venues } from "../core/venues.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import type { Patch } from "../core/surface.ts";
import survey from "../core/reina-oeste.json";

test("Barranco La Ballena · dos pasos en tres vuelos sin inventar nodos de control", () => {
  assert.deepEqual(
    survey.flights.map((f) => f.zebra.map((z) => z.stripes.length)),
    [
      [4, 4],
      [4, 4],
      [3, 3],
    ],
  );
  assert.deepEqual(
    survey.flights.map((f) => f.curves.map((c) => c.filter(Boolean).length)),
    [
      [10, 17],
      [10, 13],
      [9, 17],
    ],
  );
  assert.equal(survey.roofs.length, 5);
  assert.equal(survey.gardens.length, 4);
  assert.equal(plazaBar, -3.25);
  for (const [j, w] of plazaWalks.entries()) {
    assert.ok(w.node < 0);
    const ink = (s: number, q: number) => {
      const patch: Patch = { material: "asphalt", height: 0 };
      pilarContact(plazaPoint(...w.at(s, q)), w.axis.yaw, patch);
      return patch.paintShare ?? 0;
    };
    for (const [q] of survey.flights[0].zebra[j].stripes)
      assert.ok(ink(0, Number(q)) > 0.99);
    for (const side of [-1, 1]) {
      const [x, z] = w.at(0, w.half * side);
      assert.ok(reinaSlab(reinaLand(x, z), 0) < 0.021);
    }
    assert.ok(ink(0, 0) < 0.01);
    assert.equal(ink(plazaBar, 0), j);
  }
});
test("Dos arcos continuos, sin cambiar el sentido del aparcamiento", () => {
  const lane = plazaRoute();
  assert.equal(plazaLane(228912, 228913), undefined);
  assert.equal(plazaLane(228912, 188731)?.index, 0);
  assert.equal(plazaLane(-228913, 188731), undefined);
  for (const [j, e] of lane.edges.entries()) {
    if (j > 0) {
      assert.equal(net.way(e.edge)[0], aisleWay);
      assert.equal(net.way(e.edge)[4], 1);
      assert.equal(plazaLane(e.edge, e.next)?.index, j);
      assert.ok(net.choices(e.edge).includes(e.next));
    }
    const next = lane.edges[j + 1]?.position(0) ?? net.point(224671, 0, true);
    assert.ok(distance(e.position(1), next) < 0.00001);
    assert.ok(Math.abs(angle(e.position(1).yaw - next.yaw)) < 0.001);
  }
  assert.ok(distance(lane.position(0), net.point(228911, 1, true)) < 0.00001);
  // At the closed end the raw centreline is over eight metres away.
  let previous = 188731;
  const traced = new Set<number>();
  for (let s = lane.edges[1].base + 0.05; s < lane.length - 0.12; s += 0.2) {
    const hit = net.nearest(lane.position(s), 8, false, previous);
    assert.ok(hit.d < 0.05);
    traced.add(hit.edge);
    previous = hit.edge;
  }
  assert.deepEqual(
    [...traced],
    lane.edges.slice(1).map((e) => e.edge),
  );
  const bar = plazaPoint(...plazaWalks[1].at(plazaBar, 0));
  assert.ok(distance(lane.position(lane.exit), bar) < 0.35);
  assert.ok(distance(lane.position(lane.entry), plazaWalks[0].axis) < 0.01);
  for (const [a, b, last] of [
    [228908, 228915, 224671],
    [25537, 25542, 25543],
  ]) {
    for (let i = a; i <= b; i++) {
      const j = i === b ? last : i + 1;
      assert.ok(
        distance(net.point(i, 1, true), net.point(j, 0, true)) < 0.00001,
      );
      assert.ok(
        Math.abs(angle(net.point(i, 1, true).yaw - net.point(j, 0, true).yaw)) <
          0.0001,
      );
      assert.ok(
        distance(net.point(-j, 1, true), net.point(-i, 0, true)) < 0.00001,
      );
    }
  }
  assert.equal(net.way(228912)[0], bendWay);
});
test("Tres inicios de práctica entre filas de coches y fuera de los bordillos", () => {
  const stops = venues.filter((v) =>
    /Curva de la plaza|Plaza Barranco La Ballena/.test(v.name),
  );
  assert.deepEqual(
    stops.map((v) => approach(net, v.name)?.edge),
    [25538, 188734, 188737],
  );
  for (const v of stops) {
    const { edge, t } = approach(net, v.name)!;
    const p = net.point(edge, t, true);
    assert.match(nameOf(net.way(edge)), /Profesor Reina|Barranco La Ballena/);
    assert.equal(net.nearest(p, 14, false, edge).edge, edge);
    for (const [index, spec] of cars.entries()) {
      const c = vehicle(index, p);
      assert.equal(sackCurb(c, v.way), undefined);
      for (const a of plazaCars)
        assert.ok(
          hullDistance(bodyCenter(c, spec), spec, a, cars[a.index]) > 0.46,
        );
    }
  }
});
test("Las filas del aparcamiento y la curva dejan libres los rebajes y el paso", () => {
  assert.equal(plazaCars.length, 73);
  for (const [i, p] of plazaCars.entries()) {
    const spec = cars[p.index];
    for (const a of [...plazaCars.slice(0, i), ...reinaCars])
      assert.ok(hullDistance(p, spec, a, cars[a.index]) > 0.35);
    for (const k of pilarKerbs) {
      if (
        Math.abs(k.x - p.x) > k.length + 5 ||
        Math.abs(k.z - p.z) > k.length + 5
      )
        continue;
      const q = {
        x: k.x + (k.tx * k.length) / 2,
        z: k.z + (k.tz * k.length) / 2,
        yaw: Math.atan2(k.tz, k.tx),
      };
      assert.ok(
        hullDistance(p, spec, q, { length: k.length, width: 0.01 }) > 0.14,
      );
    }
  }
});
test("La salida conserva la espera por peatones, guagua y tráfico de Virgen del Pilar", () => {
  const lane = plazaLane(188738, 224671)!;
  const e = lane.edges[lane.index];
  const s = lane.exit - cars[trafficModel(0)].length / 2 - 0.93;
  const p = {
    ...lane.position(s),
    edge: e.edge,
    v: 0,
    slot: 0,
    t: (s - e.base) / e.length,
    done: false,
    wait: 0,
  };
  const reserve = (
    id?: number,
    b?:
      typeof p | (ReturnType<typeof plazaPoint> & { bus?: number; v: number }),
  ) =>
    plazaReserve(
      p,
      lane,
      b ? [b] : [],
      new Set(id ? [id] : []),
      new Set(),
      1 / 30,
    );
  for (let n = 0; n < 44; n++) assert.ok(Number.isFinite(reserve()));
  assert.ok(Number.isFinite(reserve(plazaWalks[1].node)));
  assert.ok(Number.isFinite(reserve(gardenWalk.node)));
  assert.ok(
    Number.isFinite(
      reserve(undefined, { ...net.point(228912, 0.5, true), v: 6 }),
    ),
  );
  assert.ok(
    Number.isFinite(
      reserve(undefined, { ...plazaPoint(-253, -9, 0.45), bus: 1, v: 0 }),
    ),
  );
  assert.equal(p.done, false);
  assert.equal(reserve(), Infinity);
  assert.equal(p.done, true);
});
