import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { approach, venues } from "../core/venues.ts";
import { trafficModel, hullDistance, bodyCenter } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import survey from "../core/pilar-west.json";
import {
  pilarContact,
  pilarCars,
  pilarPoint,
  pilarLocal,
  pilarKerbs,
} from "../core/pilar.ts";
import {
  westNode,
  westYield,
  westWalk,
  westSlab,
  westSetback,
} from "../core/pilar-west.ts";

test("Virgen del Pilar · los tres vuelos distinguen el cambio de anchura y el ceda es unidireccional", () => {
  assert.deepEqual(
    survey.flights.map((f) => f.bands.length),
    [12, 12, 12],
  );
  assert.deepEqual(
    survey.flights.map(({ extent: [a, b] }) => +(b - a).toFixed(2)),
    [4, 5.05, 5.4],
  );
  for (const i of [224661, -224662]) {
    assert.equal(applies(net, i)?.[1], westNode);
    assert.equal(applies(net, i)?.[2], "crossing");
    assert.ok(westSetback(i) > 3.8 && westSetback(i) < 4.2);
  }
  assert.equal(applies(net, 224662)?.[1], westYield);
  assert.equal(applies(net, 224662)?.[2], "give_way");
  assert.equal(applies(net, -224663), undefined);
  assert.equal(westWalk.u, -98.08);
  assert.equal(survey.north.length, 10);
  assert.equal(survey.south.length, 6);
});
test("Dos salidas a la altura de la pista · doce modelos, holgura frente a coches y bordillos", () => {
  const origins = venues.filter((v) =>
    v.name.startsWith("Virgen del Pilar · Paso desde"),
  );
  assert.deepEqual(
    origins.map((v) => approach(net, v.name)?.edge),
    [224660, -224663],
  );
  for (const v of origins) {
    const { edge, t } = approach(net, v.name)!;
    const p = net.point(edge, t, true);
    for (const [i, spec] of cars.entries()) {
      const c = vehicle(i, p);
      assert.equal(sackCurb(c, v.way), undefined);
      for (const a of pilarCars)
        assert.ok(
          hullDistance(bodyCenter(c, spec), spec, a, cars[a.index]) > 0.5,
        );
    }
  }
});
test("Huellas sobre las doce bandas, sus once huecos y las dos rampas peatonales", () => {
  function grip(q: number) {
    const patch: Patch = { material: "asphalt", height: 0 };
    pilarContact(pilarPoint(westWalk.u, q), 0, patch);
    return +patchGrip(patch, true).toFixed(5);
  }
  for (const [i, [, , q]] of survey.flights[0].bands.entries()) {
    assert.equal(grip(q), 0.44);
    if (i < 11) assert.equal(grip(q + 0.5), 0.61);
  }
  const kerbs = pilarKerbs.filter(
    (k) => Math.abs(pilarLocal(k)[0] - westWalk.u) < 1.5,
  );
  assert.ok(kerbs.length > 10);
  assert.ok(kerbs.every((k) => Math.abs(k.height - 0.019) < 0.00001));
  assert.ok(westSlab(westWalk.u, 0.8) > 0.08);
  assert.equal(westSlab(westWalk.u + 3, 0), 0.134);
});
const watch = { ...pilarPoint(-85, 12), index: 10, v: 0 };
function car(edge: number, t: number, next: number, slot: number, v = 7) {
  return {
    ...net.point(edge, t, true),
    edge,
    t,
    next,
    v,
    slot,
    target: 0.91,
    indicator: 0,
    braking: false,
    wait: 0,
    done: false,
  };
}
test("Los dos sentidos esperan tras la línea y recuperan la marcha cuando termina el cruce", () => {
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 527, wet);
    tr.school.tick(-3, watch, [], []);
    const east = car(224660, 0.61, 224661, 0),
      west = car(-224663, 0.125, -224662, 1);
    tr.agents.push(east, west);
    let walking = 0,
      both = 0;
    for (let n = 0; n < 18 * 30; n++) {
      tr.tick(1 / 30, n / 30, watch, 0);
      const w = tr.school.walkers.find((p) => p.crossingNode === westNode);
      assert.equal(!!w?.walking, tr.school.westOccupied);
      if (!w?.walking) continue;
      walking++;
      assert.ok(tr.school.requested.has(westNode));
      assert.ok(
        pilarLocal(east)[0] + cars[trafficModel(0)].length / 2 <
          survey.bar[0] - 0.65,
      );
      assert.ok(
        pilarLocal(west)[0] - cars[trafficModel(1)].length / 2 >
          survey.flights[0].extent[1] + 1.8,
      );
      if (east.v < 0.03 && west.v < 0.03) both++;
    }
    assert.ok(walking >= 310 && both > 120);
    assert.ok(
      east.v > 5 &&
        west.v > 5 &&
        pilarLocal(east)[0] > -71 &&
        pilarLocal(west)[0] < -117,
    );
  }
});
test("El peatón aplaza el paso ante un coche comprometido y luego vuelve a cruzar en sentido inverso", () => {
  const tr = new Traffic(net, 0, 9, true),
    block = car(224661, 0.83, 224662, 0, 3);
  tr.school.tick(0, watch, [], []);
  tr.school.tick(5, watch, [block], []);
  assert.ok(tr.school.requested.has(westNode));
  assert.equal(tr.school.westOccupied, false);
  tr.school.tick(5.1, watch, [], []);
  const first = tr.school.walkers.find((p) => p.crossingNode === westNode)!;
  assert.ok(first.walking && first.elevation! > 0.07);
  tr.school.tick(16, watch, [], []);
  tr.school.tick(139, watch, [], []);
  const last = tr.school.walkers.find((p) => p.crossingNode === westNode)!;
  assert.ok(last.walking && last.elevation! > 0.07);
  assert.ok(first.z - last.z > 13);
  tr.school.tick(140, pilarPoint(19, 5), [], []);
  assert.ok(!tr.school.westOccupied && !tr.school.requested.has(westNode));
});
test("Pablo Rada · la cabecera rayada de la salida oeste queda transitable", () => {
  assert.equal(applies(net, 160790)?.[1], 13591443816);
  assert.equal(applies(net, 160790)?.[2], "stop");
  assert.equal(applies(net, -160791), undefined);
  // Reproduce the tangent and lateral drift of the wet downhill drive.
  for (let k = 0; k <= 130; k++) {
    const p = {
      ...pilarPoint(-102 - 0.1 * k, -11.76 - 0.001 * k),
      yaw: 3.1467,
    };
    for (const i of cars.keys())
      assert.equal(sackCurb(vehicle(i, p), 1300774484), undefined);
  }
  for (const i of [160790, -160790, 160791, -160791]) {
    for (let j = 0; j <= 20; j++) {
      const p = net.point(
        i,
        i === 160790 ? 1 - j * 0.006 : i === -160790 ? j * 0.006 : j * 0.05,
        true,
      );
      for (const model of [0, 10])
        assert.equal(sackCurb(vehicle(model, p), 394228320), undefined);
    }
  }
});
