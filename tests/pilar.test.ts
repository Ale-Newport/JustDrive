import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { approach, venues } from "../core/venues.ts";
import { angle, distance } from "../core/network.ts";
import { trafficModel, hullDistance } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import survey from "../core/pilar.json";
import {
  pilarCentre,
  pilarPoint,
  pilarContact,
  donanteStop,
  pilarCars,
  pilarKerbs,
} from "../core/pilar.ts";
import { pilarRoute, pilarTurns } from "../core/pilar-lanes.ts";
test("Virgen del Pilar · tres vuelos, tres ramales y cinco puntos de partida", () => {
  assert.deepEqual(
    survey.flights.map((f) => f.rays.length),
    [8, 16, 16],
  );
  assert.ok(
    survey.flights.every(
      (f) =>
        f.samples > 210 && f.scatter < 0.05 && Math.abs(f.radius - 3.4) < 0.03,
    ),
  );
  assert.deepEqual(
    Object.values(survey.lines)
      .map((l) => l.length)
      .sort((a, b) => a - b),
    [7, 8, 19],
  );
  assert.equal(applies(net, 56669)?.[1], donanteStop.node);
  assert.equal(applies(net, 56669)?.[2], "stop");
  assert.equal(applies(net, -56670), undefined);
  const origin = venues.filter((v) =>
    /Hacia Virgen del Pilar|Virgen del Pilar · Hacia|Guillermo Santana Rivero · Hacia|Donante Altruista · STOP/.test(
      v.name,
    ),
  );
  assert.deepEqual(
    origin.map((v) => approach(net, v.name)?.edge),
    [-224660, 56607, 224665, -76363, 56668],
  );
  for (const v of origin) {
    const { edge, t } = approach(net, v.name)!;
    for (const [i] of cars.entries())
      assert.equal(
        sackCurb(vehicle(i, net.point(edge, t, true)), v.way),
        undefined,
      );
  }
});
test("Disco pintado · el borde reparte el contacto y el interior deja asfalto entre los radios", () => {
  const { x, z, radius } = pilarCentre;
  for (const [r, lo, hi] of [
    [2, 0, 0],
    [radius, 0.96, 1],
    [radius + 0.15, 0.42, 0.55],
  ]) {
    const patch: Patch = { material: "asphalt", height: 0 };
    pilarContact(pilarPoint(x + r, z), Math.PI / 2, patch);
    const f = patch.paintShare ?? 0;
    assert.ok(f >= lo && f <= hi);
    assert.equal(patch.material, f >= 0.5 ? "paint" : "asphalt");
    assert.equal(patch.height, 0.001 * f);
    assert.ok(Math.abs(patchGrip(patch, true) - (0.61 - 0.17 * f)) < 1e-6);
  }
});
test("Miniglorieta de Diego · seis enlaces legales, tangentes y continuos", () => {
  assert.equal(new Set(pilarTurns).size, 6);
  for (const key of pilarTurns) {
    const { edges, hold, release, length, position } = pilarRoute(key);
    assert.ok(hold > 7 && hold < release && release < length);
    for (const [i, e] of edges.entries()) {
      assert.ok(e.length > 0);
      if (!i) continue;
      const before = edges[i - 1];
      assert.ok(net.choices(before.edge).includes(e.edge));
      assert.ok(distance(before.position(1), e.position(0)) < 1e-6);
    }
    for (let s = 0.1; s < length; s += 0.1) {
      const a = position(s - 0.1),
        b = position(s);
      assert.ok(distance(a, b) < 0.102);
      assert.ok(Math.abs(angle(b.yaw - a.yaw)) < 0.035);
      assert.ok(
        distance(b, pilarPoint(pilarCentre.x, pilarCentre.z)) >
          pilarCentre.radius + 1,
      );
    }
  }
});
const player = { ...pilarPoint(-42, 45), index: 10, v: 0 };
const params = {
  slot: 0,
  t: 0,
  v: 2.4,
  indicator: 0,
  target: 0.89,
  done: false,
  braking: false,
  wait: 0,
};
test("La miniglorieta cede al jugador y recupera las seis salidas al despejarse", () => {
  for (const key of pilarTurns) {
    const tr = new Traffic(net, 0, 1, true),
      lane = pilarRoute(key),
      e = lane.edges[0];
    const a: Traffic["agents"][number] = {
      ...params,
      ...e.position(0),
      edge: e.edge,
      next: e.next!,
      lane,
    };
    tr.agents.push(a);
    for (let n = 0; n < 45 * 30 && a.lane; n++) {
      const blocked = n < 360;
      tr.tick(
        1 / 30,
        n / 30,
        blocked
          ? { ...player, ...pilarPoint(-0.55, -5.7), yaw: Math.PI }
          : player,
        blocked ? -224668 : 0,
      );
      if (blocked)
        assert.ok(distance(a, pilarPoint(pilarCentre.x, pilarCentre.z)) > 9.5);
      if (n === 359) assert.ok(a.v < 0.05);
    }
    assert.equal(a.lane, undefined);
    assert.ok(net.choices(lane.edges.at(-1)!.edge).includes(a.edge));
  }
});
test("Donante Altruista · parada completa y enlace con Diego antes del ceda", () => {
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 0, 1, wet);
    const a = {
      ...params,
      ...net.point(56669, 0, true),
      edge: 56669,
      next: 56670,
    };
    tr.agents.push(a);
    let stop = 0;
    const seen = new Set<number>();
    for (let n = 0; n < 600 && a.edge !== 56609; n++) {
      seen.add(a.edge);
      tr.tick(1 / 30, n / 30, player, 0);
      if (a.edge === 56669 && a.v < 0.05) stop++;
      assert.equal(sackCurb(vehicle(0, a), net.way(a.edge)[0]), undefined);
    }
    assert.ok(stop >= 30);
    assert.deepEqual([...seen], [56669, 56670, 56608]);
    assert.equal(a.edge, 56609);
  }
});
test("Diego hacia Guillermo · completa el giro con otro vehículo esperando en el sentido opuesto", () => {
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 0, 17, wet);
    const spawn = (
      key: "SE" | "EW",
      slot: number,
      j: number,
      d: number,
      v: number,
    ): Traffic["agents"][number] => {
      const lane = pilarRoute(key);
      lane.index = j;
      const e = lane.edges[j],
        t = (lane.hold - d - lane.offsets[j]) / e.length;
      assert.ok(t >= 0 && t < 1);
      return {
        ...params,
        ...e.position(t),
        edge: e.edge,
        slot,
        t,
        v,
        next: e.next!,
        lane,
      };
    };
    const a = spawn("SE", 9, 0, 4.31, 2.4),
      b = spawn("EW", 14, 1, 3.54, 0);
    tr.agents.push(a);
    let margin = Infinity;
    for (let n = 0; n < 45 * 30; n++) {
      if (n === 35) tr.agents.push(b);
      tr.tick(1 / 30, n / 30, player, 0);
      if (n >= 35 && a.lane && b.lane)
        margin = Math.min(
          margin,
          hullDistance(a, cars[trafficModel(9)], b, cars[trafficModel(14)]),
        );
      if (n >= 35 && !a.lane && !b.lane) break;
    }
    assert.equal(a.lane, undefined);
    assert.equal(b.lane, undefined);
    assert.ok(Number.isFinite(margin) && margin > 1.7);
  }
});
test("Las cincuenta y nueve carrocerías aparcadas quedan fuera de los bordillos modelados", () => {
  assert.equal(pilarCars.length, 59);
  for (const a of pilarCars)
    for (const k of pilarKerbs) {
      const center = {
        x: k.x + k.tx * k.length * 0.5,
        z: k.z + k.tz * k.length * 0.5,
        yaw: Math.atan2(k.tz, k.tx),
      };
      assert.ok(
        hullDistance(a, cars[a.index], center, {
          length: k.length,
          width: 0.01,
        }) > 0.25,
      );
    }
});
test("Diego · si ya salen coches del pasillo se conserva la vía principal", () => {
  for (const edge of [0, 188710, 188711, 188712]) {
    const tr = new Traffic(net, 0, 45, true);
    const a = {
      ...params,
      ...net.point(56608, 0, true),
      edge: 56608,
      next: -188712,
    };
    tr.agents.push(a);
    if (edge)
      tr.agents.push({
        ...params,
        slot: 1,
        ...net.point(edge, 0.5, true),
        t: 0.5,
        edge,
        next: net.choices(edge)[0],
      });
    tr.tick(1 / 30, 0, player, 0);
    assert.equal(a.next, edge ? 56609 : -188712);
    assert.ok(net.choices(a.edge).includes(a.next));
  }
});
test("Guillermo · la salida lateral espera antes de invadir el giro desde Diego", () => {
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 0, 71, wet);
    const lane = pilarRoute("SE"),
      e = lane.edges[0];
    const a: Traffic["agents"][number] = {
      ...params,
      ...e.position(0.71),
      edge: e.edge,
      slot: 6,
      t: 0.71,
      v: 3.02,
      next: e.next!,
      lane,
    };
    const b = {
      ...params,
      ...net.point(56631, 0, true),
      edge: 56631,
      slot: 5,
      v: 2.15,
      next: 56632,
    };
    tr.agents.push(a, b);
    let stopped = false,
      margin = Infinity;
    for (let n = 0; n < 40 * 30; n++) {
      tr.tick(1 / 30, n / 30, player, 0);
      if (b.v < 0.05 && b.edge === 56631) stopped = true;
      margin = Math.min(
        margin,
        hullDistance(a, cars[trafficModel(6)], b, cars[trafficModel(5)]),
      );
      if (a.edge === 76364 && b.edge === 76364) break;
    }
    assert.ok(stopped);
    assert.equal(a.edge, 76364);
    assert.equal(b.edge, 76364);
    assert.ok(margin > 0.4, String(margin));
  }
});
