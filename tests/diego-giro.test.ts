import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { schoolCrossing, schoolSetback } from "../core/saramago.ts";
import { approach, venues } from "../core/venues.ts";
import { busBody, paradaPaths, line24 } from "../core/transit.ts";
import {
  doblePoint,
  dobleFrame,
  doblePavement,
  dobleCars,
  giroLane,
  paso76,
  line76,
  lip,
} from "../core/diego-norte.ts";
import { parkingLane, parkingChoice, giroGuide } from "../core/diego-lanes.ts";
import survey from "../core/diego-giro.json";
import { distance } from "../core/network.ts";
import { hullDistance, hullContact } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";

test("Parada 76 · catorce franjas, dos barras, seis fincas y tres salidas sobre el tramo esperado", () => {
  const [photo, prev, old] = survey.flights;
  assert.equal(paso76.stripes.length, 14);
  assert.equal(survey.blocks.length, 6);
  assert.ok(photo.run[1] < 4.1 && prev.run[1] > 6 && old.run[1] > 6);
  for (let i = 0; i < 12; i++) {
    const offsets = survey.flights.map((f) => f.bands[i]![0]);
    assert.ok(Math.max(...offsets) - Math.min(...offsets) < 0.24);
  }
  for (const [u, q] of photo.centre) assert.equal(line76(u), q);
  for (const [j, edge] of [-56601, 56600].entries()) {
    const [u, w] = photo.bars[j]!;
    assert.equal(applies(net, edge)?.[1], paso76.node);
    assert.ok(schoolCrossing(paso76.node));
    assert.ok(
      Math.abs(
        schoolSetback(paso76.node, edge) - Math.abs(u - survey.cross.u) - w / 2,
      ) < 0.00001,
    );
  }
  const entries = venues.filter(
    (v) =>
      v.name.includes("Parada 76") ||
      v.name.includes("Giro al aparcamiento norte"),
  );
  assert.deepEqual(
    entries.map((v) => approach(net, v.name)?.edge),
    [-56601, 56600, -56600],
  );
  for (const v of entries) {
    const { edge, t } = approach(net, v.name)!;
    const p = net.point(edge, t, true);
    assert.ok(doblePavement(p));
    const tr = new Traffic(net, 2, 43);
    tr.populate(p);
    const bus = tr.service.actors.find((a) => a.bus === line24);
    assert.ok(bus && distance(p, bus) >= 14);
  }
});
test("Acceso norte · intermitente a la derecha y giro continuo hasta la vía de servicio", () => {
  assert.ok(!parkingChoice(56599, 56712) && parkingChoice(-56600, 56712));
  const { edges } = parkingLane(-56600, 56712)!;
  assert.deepEqual(
    edges.map((e) => e.edge),
    [-56600, 56712, 56713],
  );
  for (const [j, e] of edges.slice(1).entries()) {
    assert.ok(net.choices(edges[j].edge).includes(e.edge));
    assert.ok(distance(edges[j].position(1), e.position(0)) < 0.001);
  }
  const guide = giroGuide();
  for (let s = 0; s < guide.lengthMetres; s += 0.24) {
    const p = guide(s);
    assert.ok(doblePavement(p));
    for (const [i, spec] of cars.entries()) {
      assert.equal(sackCurb(vehicle(i, p), survey.arm), undefined);
      for (const a of dobleCars) {
        if (Math.abs(p.z - a.z) > 8) continue;
        assert.ok(hullDistance(p, spec, a, cars[a.index]) > 0.35);
      }
    }
  }
  const observer = doblePoint(351, 17);
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 1, wet);
    const edge = -56600,
      t = 0.18;
    tr.agents.push({
      ...net.point(edge, t, true),
      edge,
      t,
      next: 56712,
      slot: 1,
      v: 4,
      target: 0.89,
      done: false,
      braking: false,
      wait: 0,
      indicator: 0,
    });
    let blinking = false,
      turning = false;
    for (let j = 0; j < 600; j++) {
      tr.tick(1 / 30, j / 30, observer);
      const a = tr.agents[0];
      if (a.edge === edge && a.indicator === 1) blinking = true;
      if (a.edge === 56712) {
        assert.ok(blinking);
        turning = true;
      }
    }
    assert.ok(turning && tr.agents[0].edge === 56713);
  }
});
test("Paso de la 76 · un coche sobre cada carril mantiene al peatón en la acera", () => {
  for (const dir of [-1, 1]) {
    const w = new SchoolCrossings(),
      obs = doblePoint(351, 17),
      p = giroLane(paso76.u, dir);
    for (let n = 0; n < 680; n++) {
      w.tick(n / 30, obs, n < 240 ? [p] : [], []);
      if (n < 240) assert.ok(!w.giroOccupied);
      if (n === 214) assert.ok(w.requested.has(paso76.node));
      if (n === 325) assert.ok(w.giroOccupied);
    }
    assert.equal(w.giroOccupied, false);
  }
});
test("Línea 24 · abre primero en la 76, deja pasar al peatón y vuelve a abrir en la 74", () => {
  const [path] = paradaPaths(net);
  assert.equal(path.edges.length, 16);
  const observer = doblePoint(351, 17);
  for (const wet of [false, true])
    for (const hz of [30, 60, 120]) {
      const tr = new Traffic(net, 1, 1, wet);
      tr.service.populate(observer, []);
      const opened = new Set<number>();
      let clear = false;
      for (let j = 0; j < 81 * hz; j++) {
        tr.tick(1 / hz, j / hz, observer);
        const bus = tr.service.actors.find((a) => a.bus === line24)!;
        const { u, q } = dobleFrame(bus);
        if (tr.school.giroOccupied && j < 21 * hz) {
          assert.ok(u - busBody.length / 2 > paso76.hi);
          assert.ok(
            !hullContact(bus, busBody, tr.school.walkers[0], {
              width: 0.54,
              length: 0.54,
            }),
          );
        }
        if (bus.doors > 0) assert.equal(bus.v, 0);
        if (bus.doors === 1) {
          opened.add(bus.platform!);
          if (bus.platform === 76) {
            const gap = q - busBody.width / 2 - lip(u, 0);
            assert.ok(gap > 0.24 && gap < 0.65 && bus.kneel === 1);
          }
        }
        if (u < 340) clear = true;
      }
      assert.deepEqual([...opened], [76, 74]);
      assert.ok(clear);
    }
});
test("Parada 76 · con el jugador detenido al norte la guagua espera y recupera la parada al despejarse el carril", () => {
  const v = venues.find((v) => v.name.endsWith("Parada 76 desde el norte"))!;
  const entry = approach(net, v.name)!;
  const start = net.point(entry.edge, entry.t, true),
    pavement = doblePoint(392, 14);
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 1, wet);
    tr.service.populate(start, []);
    let held = 0,
      opened = false;
    for (let j = 0; j < 1350; j++) {
      const player = j < 420 ? start : pavement;
      tr.tick(1 / 30, j / 30, player, 0);
      const a = tr.service.actors.find((a) => a.bus === line24)!;
      if (j < 420) {
        assert.ok(hullDistance(start, cars[0], a, busBody) > 1.5);
        assert.equal(a.doors, 0);
        if (a.v < 0.01) held++;
      }
      if (a.doors === 1 && a.platform === 76) opened = true;
    }
    assert.ok(held > 90 && opened);
  }
});
