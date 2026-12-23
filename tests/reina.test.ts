import test from "node:test";
import assert from "node:assert/strict";
import { Batch, type V } from "../apps/web/world.ts";
import { pilarFront, reinaFacade } from "../apps/web/reina.ts";

import { net } from "./network-fixture.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { distance, angle } from "../core/network.ts";
import { approach, venues } from "../core/venues.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { hullDistance, bodyCenter, trafficModel } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import {
  pilarContact,
  pilarPoint,
  pilarLocal,
  pilarCars,
  pilarKerbs,
} from "../core/pilar.ts";
import { radaCars } from "../core/pablo-rada.ts";
import {
  reinaWalk,
  gardenWalk,
  reinaControl,
  reinaCars,
  reinaLand,
  reinaSlab,
  reinaSetback,
  slipBar,
  diagonal,
} from "../core/reina.ts";
import {
  reinaRoute,
  reinaTurns,
  reinaLane,
  giveLine,
  reinaReserve,
} from "../core/reina-lanes.ts";
import survey from "../core/profesor-reina.json";
import type { Patch } from "../core/surface.ts";

test("Profesor Reina · dos pasos distintos del ceda, dos STOP y sentidos del grafo", () => {
  for (const [id, ...ids] of [
    [gardenWalk.node, 224672, -224673],
    [reinaWalk.node, 25542, -25543],
    [reinaControl.slip, 224656],
    [reinaControl.merge, 224669],
    [reinaControl.give, 224658],
  ]) {
    for (const i of ids) assert.equal(applies(net, i)?.[1], id);
  }
  assert.equal(applies(net, 224658)?.[2], "give_way");
  assert.equal(applies(net, -224670), undefined);
  assert.deepEqual(
    survey.flights.map((f) => f.pilar.bands.length),
    [12, 12, 12],
  );
  assert.deepEqual(
    survey.flights.map((f) => f.reina?.bands.length ?? 0),
    [12, 0, 0],
  );
  assert.equal(survey.flights[0].pilar.bands.filter((r) => !r[2]).length, 3);
  assert.ok(Math.abs(giveLine - survey.flights[1].priority![0] - 6.4) < 0.001);
  assert.ok(
    reinaSetback(gardenWalk.node, 224672) > 2.7 &&
      reinaSetback(gardenWalk.node, -224673) > 3.6,
  );
});
test("Las dos cebras combinan franjas, huecos, rebajes y contacto parcial del neumático", () => {
  for (const row of [gardenWalk, reinaWalk]) {
    const site = (q: number) =>
      row === gardenWalk
        ? pilarPoint(-227.88 + row.u, -8.72 + q)
        : pilarPoint(...diagonal(row.u, q));
    const ink = (q: number) => {
      const p: Patch = { material: "asphalt", height: 0 };
      pilarContact(site(q), row.axis.yaw, p);
      return p.paintShare ?? 0;
    };
    for (const side of [-1, 1]) {
      const [x, z] = pilarLocal(site(side * row.half));
      assert.ok(reinaSlab(reinaLand(x, z), 0) < 0.021);
      assert.ok(reinaSlab(reinaLand(x + 4, z), 0) > 0.12);
    }
    for (let j = 0; j < 12; j++) assert.ok(ink(j - 5.5) > 0.96);
    // The wider skew stripes catch only the shoulder at q = 2 m.
    assert.ok(ink(-3) < 0.01);
    assert.ok(ink(2) < 0.3);
    if (row === reinaWalk) assert.ok(ink(2) > 0.2 && ink(0.1) < 0.01);
    assert.ok(ink(-5.2) > 0.01 && ink(-5.2) < 0.99);
  }
});
test("Las tres salidas arrancan sin solapar los once aparcados, bordillos ni coches de Pablo Rada", () => {
  const stops = venues.filter((x) =>
    /Profesor Reina · Paso junto al parque|Hacia Profesor Reina|Ceda de la isleta/.test(
      x.name,
    ),
  );
  assert.deepEqual(
    stops.map((v) => approach(net, v.name)?.edge),
    [25542, -224660, 224658],
  );
  for (const v of stops) {
    const { edge, t } = approach(net, v.name)!;
    for (const [i, spec] of cars.entries()) {
      const c = vehicle(i, net.point(edge, t, true));
      assert.equal(sackCurb(c, v.way), undefined);
      for (const a of reinaCars)
        assert.ok(
          hullDistance(bodyCenter(c, spec), spec, a, cars[a.index]) > 0.5,
        );
    }
  }
  assert.equal(reinaCars.length, 11);
  for (const [j, a] of reinaCars.entries()) {
    const spec = cars[a.index];
    for (const q of [...pilarCars, ...radaCars, ...reinaCars.slice(0, j)])
      assert.ok(hullDistance(a, spec, q, cars[q.index]) > 0.45);
    for (const k of pilarKerbs) {
      if (Math.abs(k.x - a.x) > 5 || Math.abs(k.z - a.z) > 5) continue;
      const centre = {
        x: k.x + k.tx * k.length * 0.5,
        z: k.z + k.tz * k.length * 0.5,
        yaw: Math.atan2(k.tz, k.tx),
      };
      assert.ok(
        hullDistance(a, spec, centre, { length: k.length, width: 0.01 }) > 0.13,
      );
    }
  }
});
test("Tres giros sin saltos entre segmentos y STOP ajustado a la barra oblicua", () => {
  for (const turn of reinaTurns) {
    const lane = reinaRoute(turn);
    const prev = turn === "WS" ? 224673 : turn === "SE" ? 25543 : -224660;
    const next = turn === "SE" ? 224660 : -25543;
    const ids = [prev, ...lane.edges.map((e) => e.edge), next];
    for (let j = 1; j < ids.length; j++) {
      const a = net.point(ids[j - 1], 1, true),
        b = net.point(ids[j], 0, true);
      assert.ok(net.choices(ids[j - 1]).includes(ids[j]));
      assert.ok(
        distance(a, b) < 0.003 && Math.abs(angle(a.yaw - b.yaw)) < 0.021,
      );
    }
    for (const [i, e] of lane.edges.entries())
      assert.equal(reinaLane(e.edge)?.index, i);
    assert.equal(lane.index, 0);
    for (let s = 0.25; s < lane.length; s += 0.25)
      assert.ok(
        Math.abs(distance(lane.position(s - 0.25), lane.position(s)) - 0.25) <
          0.001,
      );
  }
  const ws = reinaRoute("WS");
  const [x, z] = pilarLocal(ws.position(ws.stop!));
  assert.ok(
    Math.abs(z - slipBar - 0.39 + ((x + 203.35) * 0.82) / 5.59) < 0.001,
  );
  assert.ok(
    distance(net.point(25542, 1, true), net.point(25543, 0, true)) < 0.00001,
  );
});
test("La cesión persiste al cambiar de segmento entre el nodo y la pintura de máxima actualidad", () => {
  const at = (edge: number, t: number) => ({
    ...net.point(edge, t, true),
    edge,
    t,
    slot: 0,
    v: 4,
    wait: 0,
    next: edge + 1,
    done: false,
  });
  const merging = at(224669, 0.92);
  for (const a of [at(224658, 0.99), at(224659, 0.06)]) {
    const gap = reinaReserve(a, [merging], (1 - a.t) * net.len(a.edge), 1 / 30);
    assert.ok(Number.isFinite(gap));
    const x = pilarLocal(a)[0];
    assert.ok(
      Math.abs(
        x + gap - 3.1 + 0.88 + cars[trafficModel(0)].length / 2 - giveLine,
      ) < 0.00001,
    );
    assert.equal(reinaReserve(a, [], 5, 1 / 30), Infinity);
  }
});
for (const south of [false, true])
  test(
    "Prioridad peatonal en los dos sentidos de " +
      (south ? "Profesor Reina" : "Virgen del Pilar junto al parque"),
    () => {
      for (const rain of [false, true]) {
        const tr = new Traffic(net, 0, 527, rain),
          p = { ...pilarPoint(-209, 27), index: 10, v: 0 };
        tr.school.tick(south ? -8 : -3, p, [], []);
        for (const [edge, d, next] of south
          ? [
              [25542, 21, 25543],
              [-25543, 20, -25542],
            ]
          : [
              [224671, 5, 224672],
              [-224673, 13, -224672],
            ]) {
          const t = 1 - d / net.len(edge);
          tr.agents.push({
            ...net.point(edge, t, true),
            edge,
            t,
            next,
            v: south ? 5.4 : 2.55,
            slot: tr.agents.length,
            target: 0.91,
            indicator: 0,
            braking: false,
            wait: 0,
            done: false,
          });
        }
        const id = (south ? reinaWalk : gardenWalk).node;
        let stopped = 0,
          departed = false;
        for (let n = 0; n < 570; n++) {
          tr.school.tick(n / 30, p, tr.agents, []);
          tr.tick(1 / 30, n / 30, p, 0);
          const w = tr.school.walkers.find(
            (q) => q.crossingNode === id && q.walking,
          );
          if (w) {
            assert.ok(tr.school.reinaOccupied.has(id));
            for (const a of tr.agents)
              assert.ok(
                hullDistance(a, cars[trafficModel(a.slot!)], w, {
                  length: 0.58,
                  width: 0.58,
                }) > 1.3,
              );
            if (tr.agents.every((q) => q.v < 0.07)) stopped++;
          } else if (stopped && tr.agents.every((q) => q.v > 1))
            departed = true;
        }
        assert.ok(stopped > 175 && departed);
      }
    },
  );
test("El eje del ramal no cambia el nombre de la vía al seguir recto por Virgen del Pilar", () => {
  const turns = reinaTurns.flatMap((turn) =>
    reinaRoute(turn).edges.map((e) => e.edge),
  );
  for (const edge of [
    224673,
    -224673,
    224658,
    -224658,
    224659,
    -224659,
    224660,
    -224660,
    ...turns,
    25543,
    -25543,
  ]) {
    for (let j = 1; j < 100; j++) {
      const p = net.point(edge, j / 100, true);
      const hit = net.nearest(p, 35, false, edge);
      assert.equal(hit.edge, Math.abs(edge));
      assert.ok(Math.abs(hit.t - (edge > 0 ? j : 100 - j) / 100) < 0.001);
    }
  }
  const { edge, t } = approach(net, "Virgen del Pilar · Ceda de la isleta")!;
  for (const [index] of cars.entries()) {
    const c = vehicle(index, net.point(edge, t, true));
    assert.equal(net.nearest(c, 35, false, edge).edge, 224658);
  }
});

test("Virgen del Pilar · ocho portales sobre dos huellas de lp-1 en la pendiente frente al solar", () => {
  const slabs = Object.values(net.palmas!.city.additions)
    .flat()
    .filter((a) => pilarFront(a));
  assert.equal(slabs.length, 2);
  for (const raw of slabs) {
    const { centres, width } = pilarFront(raw)!;
    assert.ok(Math.abs(width - (raw[1] === 461364 ? 64.05 : 67.68)) < 0.01);
    assert.equal(centres.length, 4);
    const x = raw[3] / 10,
      z = raw[4] / 10,
      dx = (raw[5] / 10 - x) / width,
      dz = (raw[6] / 10 - z) / width;
    const f = (t: number, h: number, d = 0): V => [
      x + t * dx + d * dz,
      h,
      z + t * dz - d * dx,
    ];
    const levels = raw
      .slice(1)
      .flatMap((q, i, a) => (i % 2 ? [] : [net.height(q / 10, a[i + 1] / 10)]));
    const top = Math.max(...levels) + 31,
      ground = Math.min(...levels) - 1;
    for (const near of [true, false]) {
      const b = new Batch();
      assert.ok(reinaFacade(b, raw, width, top, ground, 1, f, near, net));
      assert.ok(b.xyz.every(Number.isFinite));
      const doors: number[] = [];
      for (let j = 0; j < b.xyz.length; j += 18) {
        const u = b.xyz[j] - x,
          q = b.xyz[j + 2] - z;
        // Both the glazing and the inner ends of the awning struts
        // start 10 cm out. Identify a portal by its complete opening.
        if (
          Math.abs(u * dz - q * dx - 0.1) > 1e-6 ||
          Math.abs(b.xyz[j + 7] - b.xyz[j + 1] - 2.33) > 1e-6 ||
          Math.abs(
            Math.hypot(b.xyz[j + 3] - b.xyz[j], b.xyz[j + 5] - b.xyz[j + 2]) -
              1.9,
          ) > 1e-6
        )
          continue;
        const m = u * dx + q * dz + 0.95;
        const [X, , Z] = f(m, 0, 0.33);
        assert.ok(Math.abs(b.xyz[j + 1] - net.height(X, Z) - 0.13) < 1e-6);
        assert.ok(Math.abs(m - centres[doors.length]) < 1e-6);
        doors.push(b.xyz[j + 1]);
      }
      assert.equal(doors.length, 4);
      // Height differences in the pinned terrain at the four stations
      // along each street elevation. The two slopes differ considerably.
      const drop = doors[0] - doors[3];
      assert.ok(Math.abs(drop - (raw[1] === 461364 ? 1.866 : 0.532)) < 0.001);
      assert.ok(doors.slice(1).every((h, j) => h < doors[j]));
    }
  }
});
