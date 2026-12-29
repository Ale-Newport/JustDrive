import { checkRamp, rampEntry } from "./ramp-reference.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { distance, angle } from "../core/network.ts";
import { offset, schoolCurb } from "../core/parking.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { approach, venues } from "../core/venues.ts";
import { trafficModel, hullDistance } from "../core/contact.ts";
import {
  albahaca,
  schoolContact,
  schoolArea,
  schoolSetback,
} from "../core/saramago.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { applies, Traffic } from "../core/traffic.ts";
import {
  terraceCars,
  terraceRims,
  terraceWay,
} from "../core/alferez-terrace.ts";
import { terraceTurn } from "../core/terrace-traffic.ts";
import { palmRims, palmWay, palmCars } from "../core/palm-crossing.ts";
import {
  northCars,
  northGrates,
  northRims,
  northGrid,
  northSegments,
  northIsland,
  northMarks,
  northPavement,
  northSlab,
} from "../core/alferez-norte.ts";
import {
  NorthStop,
  northSite,
  northPoint,
  northSurvey,
  northWalk,
  northEdge,
  northBeds,
  northNode,
  northInner,
  northDivider,
  northJoin,
  northWidth,
  northLine,
  northRow,
  northStopGap,
  northNose,
  closestWalk,
  walkLength,
} from "../core/norte-frame.ts";

const near = (x: number, y: number, d = 1e-5) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);
test("Alférez norte · perfiles independientes de la isleta, pintura, coches y zonas de sombra", () => {
  const flights = northSurvey.flights;
  assert.deepEqual(
    flights.map((f) => [
      f.zebra.filter(Boolean).length,
      f.zebra.filter((z) => z?.full).length,
      f.bar.filter(Boolean).length,
      f.island.filter(Boolean).length,
      f.nose.length,
      f.parking.filter(Boolean).length,
    ]),
    [
      [6, 2, 35, 17, 8, 5],
      [6, 4, 32, 16, 8, 11],
      [7, 4, 24, 15, 3, 11],
    ],
  );
  near(northNose, 10.975);
  near(northWidth, 0.56125);
  for (const p of flights[0].bar)
    if (p && p[0] >= -5) near(northLine(p[0]), p[1], 0.018);
  for (const p of flights[0].island) {
    const [u, q, w] = p!;
    near(northDivider(u), q, 0.09);
    near(northInner(u), w, 0.08);
  }
  assert.equal(northRow.stripes.length, 7);
  near(northRow.u, -21.998);
  near(northRow.stripes[6].width, flights[2].zebra[6]!.band[1]);
  assert.equal(northMarks.length, 45);
  assert.equal(applies(net, 188669)?.[1], northSurvey.stop);
  assert.equal(applies(net, -188670), undefined);
  for (const e of [56414, -56415]) {
    assert.equal(applies(net, e)?.[1], northNode);
    const { u } = frame(net.point(e, 1), northSite);
    const line = u - Math.sign(e) * schoolSetback(northNode, e);
    near(e > 0 ? northRow.lo - line : line - northRow.hi, 1.62);
  }
});

test("Alférez norte · enlaces, jardines, muro y senda proceden del mismo mapa", () => {
  const layers = Object.values(net.palmas!.layers).flat();
  for (const group of [northSurvey.walk, northSurvey.wall]) {
    for (let i = 1; i < group.path.length; i++) {
      const coords = [...group.path[i - 1], ...group.path[i]];
      assert.ok(
        layers.some(
          (p) => p[1] === group.id && coords.every((x, j) => p[j + 2] === x),
        ),
      );
    }
  }
  assert.deepEqual(
    northSurvey.gardens.map((g) => g.cells.length),
    [34, 62],
  );
  for (const g of northSurvey.gardens) {
    const p = layers.find((row) => row[1] === g.id)!;
    for (const [i, [u, q]] of g.path.entries()) {
      const pt = northPoint(u, q);
      near(pt.x, Number(p[2 + i * 2]) / 10, 0.001);
      near(pt.z, Number(p[3 + i * 2]) / 10, 0.001);
    }
  }
  assert.equal(northBeds.length, 16);
  for (const [u, q, ...v] of northBeds) {
    const p = northPoint(u, q);
    assert.ok(
      closestWalk(p.x, p.z).distance > 2.12 &&
        v.filter((x) => x >= 0.25).length >= 2,
    );
    assert.ok(!northPavement(terraceWay, p));
  }
  near(walkLength, 121.41167);
  const h = (p: { x: number; z: number }) => net.height(p.x, p.z);
  for (let i = 1; i < northWalk.length; i++) {
    const a = northWalk[i - 1],
      b = northWalk[i];
    const slope = (h(b) - h(a)) / (b.s - a.s);
    assert.ok(slope > 0 && slope < 0.08);
    for (let j = 0; j <= 32; j++) {
      const t = j / 32,
        x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t;
      near(closestWalk(x, z).distance, 0);
      near(closestWalk(x, z).along, a.s + t * (b.s - a.s));
      near(net.height(x, z), h(a) * (1 - t) + h(b) * t);
    }
  }
});
test("Alférez norte · las tres mallas comparten vértices en la punta y en las dos terrazas", () => {
  const [trunk, side, lower] = northGrid;
  for (const [a, b] of northGrid) assert.equal(a.length, b.length);
  assert.deepEqual(side[1][0].edge, lower[0][0].edge);
  for (const j of [0, 1]) {
    assert.deepEqual(trunk[j].at(-1)!.edge, (j ? lower : side)[j][0].edge);
    near(
      distance(
        at(...trunk[j][0].edge, albahaca),
        northJoin((2 * j - 1) * 3.12),
      ),
      0,
    );
    for (const k of ["back", "edge"] as const) {
      assert.deepEqual(side[j].at(-1)![k], terraceRims[j][0][k]);
      assert.deepEqual(lower[j].at(-1)![k], palmRims[j][0][k]);
    }
  }
  for (const s of northSegments) near(Math.hypot(s.nx, s.nz), 1);
  for (let i = 0; i < 111; i++) {
    const u = 11.03 + i * 0.105;
    assert.ok(
      !northPavement(
        terraceWay,
        northPoint(u, (northInner(u) + northDivider(u)) * 0.5),
      ),
    );
    assert.ok(northPavement(terraceWay, northPoint(u, northDivider(u) - 0.4)));
    assert.ok(northPavement(palmWay, northPoint(u, northInner(u) + 0.4)));
  }
  assert.equal(northRims.length, 3);
  assert.equal(northIsland.length, 2);
});
test("Alférez norte · los doce chasis detectan ambos labios de la isleta y pasan por los rebajes", () => {
  for (const u of [12.5, 15, 18, 21])
    for (const sign of [-1, 1]) {
      const f = sign < 0 ? northDivider : northInner;
      const pos = northPoint(u, f(u));
      pos.yaw += Math.atan2(f(u + 0.1) - f(u - 0.1), 0.2);
      for (const [i, s] of cars.entries()) {
        const c = vehicle(
          i,
          offset(pos, (s.staticFront - 1) * s.base, (sign * s.track) / 2),
        );
        const hit = schoolCurb(c);
        assert.ok(hit && hit.depth > 0);
        // Near the return, the back wheel can press deeper than
        // the front one. Compare with the normal at the loaded axle.
        const station =
          hit.lever * sign > 0
            ? u
            : frame(offset(pos, -s.base, 0), northSite).u;
        const yaw =
          northSite.yaw + Math.atan2(f(station + 0.1) - f(station - 0.1), 0.2);
        near(
          (hit.nz * Math.cos(yaw) - hit.nx * Math.sin(yaw)) * sign,
          1,
          0.005,
        );
      }
    }
  for (const sign of [-1, 1]) {
    const u = northRow.u,
      lip = northEdge(u, sign);
    const p = northPoint(u, lip);
    for (const d of [0, 0.28, 0.84, 1.52]) {
      const patch: Patch = { height: 0, material: "asphalt" };
      schoolContact(offset(p, 0, d * sign), p.yaw, patch, 0.2);
      checkRamp(
        patch.rise!,
        (q) => northSlab(u, d + q) * rampEntry(d + q),
        0,
        0.2,
        1,
        0.0007,
      );
      near(patch.pavingShare!, d ? 1 : 0.5);
    }
  }
});
test("Alférez norte · las siete bandas y la barra actúan sobre la huella y cada rejilla reduce el agarre", () => {
  for (const { q, width } of northRow.stripes) {
    near(schoolArea(northPoint(northRow.u, q), northSite.yaw, 0.21), 1);
    near(
      schoolArea(northPoint(northRow.u, q + width / 2), northSite.yaw, 0.21),
      0.5,
    );
  }
  near(schoolArea(northPoint(7, northLine(7)), northSite.yaw - 0.55, 0.22), 1);
  assert.equal(northGrates.length, 10);
  for (const { a, b, width } of northGrates) {
    const p = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, albahaca);
    p.yaw += Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const side of [-1, 0, 1]) {
      const patch: Patch = { height: 0, material: "asphalt" };
      schoolContact(offset(p, 0, (side * width) / 2), p.yaw, patch, 0.19, 0.3);
      near(patch.drainShare!, side ? 0.5 : 1);
      near(patch.rise!, side ? -0.004 : -0.008);
      assert.ok(patchGrip(patch, true) < patchGrip(undefined, true));
    }
    const e = net.nearest(p, 14).edge;
    for (const [i, s] of cars.entries()) {
      const c = vehicle(
        i,
        offset(p, (s.staticFront - 1) * s.base, s.track / 2),
      );
      near(net.contactPlane(c, e, s).patches![0].drainShare!, 1);
    }
  }
});

test("Alférez norte · el peatón espera al coche, cruza entre los dos rebajes y regresa", () => {
  const walk = new SchoolCrossings();
  const watch = northPoint(-10, 11),
    nearby = { ...northPoint(-29, 0.56), v: 6 };
  let count = 0,
    last;
  for (let j = 0; j < 2100; j++) {
    walk.tick(j / 30, watch, j <= 245 ? [nearby] : [], []);
    if (j <= 245) assert.ok(!walk.northOccupied);
    const p = walk.walkers.find(
      (p) => Math.abs(frame(p, northSite).u - northRow.u) < 0.001,
    );
    if (!p) continue;
    if (last) assert.ok(distance(last, p) < 0.045);
    if (p.progress === 1) count++;
    if (j >= 120) assert.ok(walk.requested.has(northNode));
    last = p;
  }
  assert.equal(count, 2);
});
test("Alférez norte · continuidad de carril y seguimiento al entrar, salir y pasar de largo", () => {
  for (const [e, j] of [
    [56414, 56415],
    [-56415, -56414],
    [56415, 56416],
    [-56416, -56415],
  ]) {
    const a = net.point(e, 1, true),
      b = net.point(j, 0, true);
    near(distance(a, b), 0, 0.002);
    near(angle(a.yaw - b.yaw), 0, 0.001);
  }
  for (const [e, j] of [
    [56415, 56416],
    [-56416, -56415],
    [56415, -188670],
    [188670, -56415],
  ])
    for (const q of [-0.11, 0, 0.11]) {
      let prev = Math.abs(e),
        changes = 0;
      for (let k = -350; k <= 350; k++) {
        const u = k / 50,
          edge = u < 0 ? e : j,
          t = (u < 0 ? 1 : 0) + u / net.len(edge);
        const p =
          terraceTurn(net, {
            edge,
            t,
            next: u < 0 ? j : 0,
            fromTerrace: u >= 0 && e === 188670 ? e : undefined,
          }) ?? net.point(edge, t, true);
        const hit = net.nearest(offset(p, 0, q), 12, false, prev);
        if (hit.edge !== prev) changes++;
        prev = hit.edge;
      }
      assert.equal(changes, 1);
      assert.equal(prev, Math.abs(j));
    }
});
test("Alférez norte · nueve plazas, tres puntos de partida y la línea oblicua bajo la esquina delantera", () => {
  assert.equal(northCars.length, 9);
  for (const a of northCars)
    for (const b of [...northCars, ...terraceCars, ...palmCars])
      if (a !== b)
        assert.ok(hullDistance(a, cars[a.index], b, cars[b.index]) > 1);
  for (const [i, e] of [188667, 56414, -56416].entries()) {
    const start = approach(net, venues[49 + i].name)!;
    assert.equal(start.edge, e);
    const p = net.point(e, start.t, true);
    for (const [j, s] of cars.entries()) {
      const car = vehicle(j, p);
      assert.ok(!schoolCurb(car));
      for (const a of [...northCars, ...terraceCars])
        assert.ok(hullDistance(p, s, a, cars[a.index]) > 0.25);
      for (const t of [0.1, 0.45, 0.82]) {
        const v = net.point(188669, t, true);
        const corner = (sign: number) => {
          const { u, q } = frame(
            offset(v, s.length / 2, (sign * s.width) / 2),
            northSite,
          );
          return (
            (northLine(u) - q) / Math.hypot(1, northLine(1) - northLine(0)) -
            northWidth / 2
          );
        };
        near(
          northStopGap(v, s.length, s.width),
          Math.min(corner(1), corner(-1)),
        );
      }
    }
  }
});
test("Alférez norte · el tráfico espera 1,5 s ante el STOP y libera el paso de peatones", () => {
  for (const wet of [false, true])
    for (let slot = 0; slot < 8; slot++) {
      const tr = new Traffic(net, 1, 37, wet);
      const a = {
        ...net.point(188668, 0.05, true),
        edge: 188668,
        t: 0.05,
        next: 188669,
        slot,
        v: 4.85,
        target: 0.81,
        indicator: 0,
        braking: false,
        wait: 0,
        done: false,
      };
      tr.agents.push(a);
      const watch = northPoint(-8, 14),
        s = cars[trafficModel(slot)];
      let dwell = 0;
      for (let i = 0; i < 750 && a.edge !== -56414; i++) {
        tr.tick(1 / 30, i / 30, watch);
        if (a.edge === 188669 && !a.done) {
          const margin = northStopGap(a, s.length, s.width);
          assert.ok(margin > 0.4);
          if (a.v < 0.06) {
            dwell++;
            assert.ok(margin < 1.3);
          }
        }
      }
      assert.ok(dwell >= 44);
      assert.equal(a.edge, -56414);
    }
});

test("Alférez norte · el informe distingue una cola anterior, una parada ante la raya y un cruce ya registrado", () => {
  for (const s of cars) {
    const state = new NorthStop();
    const check = (e: number, t: number, v: number) =>
      state.check(e, net.point(e, t, true), s.length, s.width, v);
    assert.ok(!check(188668, 0.4, 0));
    assert.ok(!check(188669, 0.26, 11));
    assert.ok(check(188669, 0.82, 13));
    assert.ok(!check(188669, 0.86, 13));
    assert.ok(!check(-188669, 0.14, 13));
    assert.ok(!check(188669, 0.27, 0));
    assert.ok(!check(188669, 0.84, 8));
    assert.ok(!check(188670, 0.45, 10));
    assert.ok(!check(-56415, 0.44, 12));
    assert.ok(!check(188669, 0.3, 7));
    assert.ok(check(188669, 0.95, 10));
  }
});
