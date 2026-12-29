import { checkRamp, rampEntry } from "./ramp-reference.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { schoolCrossing, schoolSetback } from "../core/saramago.ts";
import { approach, venues } from "../core/venues.ts";
import {
  doblePoint,
  doblePavement,
  dobleContact,
} from "../core/diego-norte.ts";
import {
  penichetRow,
  penichetMarks,
  penichetLine,
  penichetPoint,
  penichetLane,
  penichetCars,
  westCars,
  penichetStop,
  eastLip,
  westLip,
  penichetSlab,
  apronBounds,
} from "../core/penichet.ts";
import { parkingLane, parkingChoice } from "../core/diego-lanes.ts";
import survey from "../core/penichet.json";
import { at } from "../core/light-frame.ts";
import { distance } from "../core/network.ts";
import { hullDistance } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
const near = (x: number, y: number) =>
  assert.ok(Math.abs(x - y) < 1e-5, `${x} frente a ${y}`);

test("Pacuco Penichet · sentidos, eje, paso y cuatro salidas del selector", () => {
  const row = penichetRow;
  assert.deepEqual(
    survey.flights.map((f) => f.bands.filter(Boolean).length),
    [10, 9, 8],
  );
  assert.ok(survey.angles.every((a) => Math.abs(a - survey.angle) < 0.003));
  for (const [u, q] of survey.centre) near(penichetLine(u), q);
  for (const [i, edge] of [-56606, 56605].entries()) {
    const [u, w] = survey.flights[0].bars[i];
    assert.equal(applies(net, edge)?.[1], row.node);
    assert.ok(schoolCrossing(row.node));
    near(schoolSetback(row.node, edge), Math.abs(u) + w / 2);
  }
  assert.equal(applies(net, 56638)?.[1], penichetStop);
  assert.equal(applies(net, 56638)?.[2], "stop");
  assert.equal(applies(net, -56638), undefined);
  const entries = venues.filter((v) =>
    /Paso de las palmeras desde|Pacuco Penichet/.test(v.name),
  );
  assert.deepEqual(
    entries.map((v) => approach(net, v.name)?.edge),
    [-56606, 56604, 56602, 56637],
  );
  for (const v of entries) {
    const { edge, t } = approach(net, v.name)!;
    const p = net.point(edge, t, true);
    assert.ok(doblePavement(p));
    for (let i = 0; i < cars.length; i++)
      assert.equal(sackCurb(vehicle(i, p), v.way), undefined);
  }
});
test("Paso de las palmeras · contacto parcial, rebajes y adherencia de los dos márgenes", () => {
  const row = penichetRow;
  for (const [i, s] of cars.entries())
    for (const edge of [56605, -56606])
      for (let j = 0; j < 4; j++)
        for (const share of [0, 0.5, 1]) {
          const { q, width } = row.stripes[4];
          const p = penichetPoint(
            row.u,
            q + (share === 0 ? 0.5 : (1 - share) * width),
          );
          if (edge < 0) p.yaw += Math.PI;
          const c = vehicle(
            i,
            at(
              (s.staticFront - Number(j < 2)) * s.base,
              ((j % 2 ? -1 : 1) * s.track) / 2,
              p,
            ),
          );
          c.tyres[j].steer = 0.23;
          const patch = net.contactPlane(c, edge, s).patches![j];
          near(patch.paintShare ?? 0, share);
          near(patchGrip(patch, true), 0.61 - 0.17 * share);
        }
  for (const {
    a: [u, q],
    b: [U, Q],
  } of penichetMarks) {
    const p = doblePoint((u + U) / 2, (q + Q) / 2);
    const patch: Patch = { height: 0, material: "asphalt" };
    dobleContact(p, p.yaw + Math.atan2(Q - q, U - u), patch, 0.06);
    assert.ok((patch.paintShare ?? 0) > 0.7, JSON.stringify({ u, q, patch }));
  }
  for (const lip of [westLip, eastLip]) {
    const p = penichetPoint(row.u, lip + Math.sign(lip) * 0.27);
    const patch: Patch = { height: 0, material: "asphalt" };
    dobleContact(p, p.yaw, patch);
    checkRamp(
      patch.height,
      (q) => penichetSlab(row.u, 0.27 + q) * rampEntry(0.27 + q, 0.195),
    );
    near(patchGrip(patch, true), 0.49);
  }
  const right = apronBounds(454)[1];
  for (const [q, grip] of [
    [right - 0.16, 0.47],
    [right, 0.54],
    [right + 0.16, 0.61],
  ]) {
    const p = doblePoint(454, q),
      patch: Patch = { height: 0, material: "asphalt" };
    dobleContact(p, p.yaw, patch);
    near(patchGrip(patch, true), grip);
  }
});
test("Pacuco y Alférez · dos giros tangentes sin golpear el bordillo ni los estacionados", () => {
  const parked = [...penichetCars, ...westCars];
  for (const [j, p] of parked.entries())
    for (const b of parked.slice(j + 1))
      assert.ok(hullDistance(p, cars[p.index], b, cars[b.index]) > 0.18);
  assert.ok(parkingChoice(56639, 56603) && !parkingChoice(56603, 188647));
  for (const [i, next, tail] of [
    [56638, 56639, 56604],
    [-56604, 188647, 188648],
  ]) {
    const { edges } = parkingLane(i, next)!;
    for (const [j, e] of edges.entries()) {
      const out = edges[j + 1];
      assert.ok(net.choices(e.edge).includes(out?.edge ?? tail));
      assert.ok(
        distance(
          e.position(1),
          out ? out.position(0) : net.point(tail, 0, true),
        ) < 0.035,
      );
      for (let k = 0; k < 60; k++) {
        const p = e.position(k / 60);
        assert.ok(doblePavement(p));
        for (const [index, s] of cars.entries()) {
          assert.equal(
            sackCurb(vehicle(index, p), net.way(e.edge)[0]),
            undefined,
          );
          for (const b of parked)
            if (Math.abs(p.z - b.z) < 9)
              assert.ok(hullDistance(p, s, b, cars[b.index]) > 0.35);
        }
      }
    }
  }
});
test("Paso de las palmeras · espera en ambos sentidos y cruce tras el despeje", () => {
  for (const dir of [-1, 1]) {
    const w = new SchoolCrossings(),
      obs = doblePoint(462, -8),
      p = penichetLane(480.6, dir);
    for (let n = 0; n < 680; n++) {
      w.tick(n / 30, obs, n < 240 ? [p] : [], []);
      if (n < 240) assert.ok(!w.penichetOccupied);
      if (n === 214) assert.ok(w.requested.has(penichetRow.node));
      if (n === 325) assert.ok(w.penichetOccupied);
    }
    assert.ok(!w.penichetOccupied);
  }
});
test("STOP de Pacuco · un coche bloquea el giro después de la detención y luego lo libera", () => {
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 1, wet);
    const edge = 56637,
      t = 0.74;
    tr.agents.push({
      ...net.point(edge, t, true),
      edge,
      t,
      next: 56638,
      v: 4,
      slot: 1,
      target: 0.9,
      done: false,
      braking: false,
      wait: 0,
      indicator: 0,
    });
    let stopped = 0,
      turned = false;
    for (let n = 0; n < 640; n++) {
      tr.tick(
        1 / 30,
        n / 30,
        n < 300 ? penichetLane(439, 1) : doblePoint(462, -8),
      );
      const a = tr.agents[0];
      if (n < 300) {
        assert.ok(a.edge === 56637 || a.edge === 56638);
        if (a.edge === 56638 && a.v < 0.05) stopped++;
      }
      if (a.edge === 56639) {
        assert.equal(a.indicator, 1);
        turned = true;
      }
    }
    assert.ok(
      stopped > 90 && turned,
      JSON.stringify({ stopped, turned, edge: tr.agents[0].edge }),
    );
  }
});
