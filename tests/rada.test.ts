import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { angle, distance } from "../core/network.ts";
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
import {
  radaBar,
  radaCars,
  radaIslands,
  radaStop,
} from "../core/pablo-rada.ts";
import {
  radaRoute,
  radaTurns,
  radaLane,
  type RadaTurn,
} from "../core/rada-lanes.ts";
import survey from "../core/pablo-rada.json";
import type { Patch } from "../core/surface.ts";

test("Pablo Rada · la pintura y el contacto siguen la barra del vuelo de máxima actualidad", () => {
  assert.equal(applies(net, 160790)?.[1], radaStop);
  assert.equal(applies(net, -160791), undefined);
  assert.deepEqual(
    survey.flights.map((f) => f.west.length),
    [8, 8, 6],
  );
  assert.ok(
    survey.flights.every(
      (f) =>
        f.residual < 0.23 &&
        f.stopBar[0] <= -13.2 &&
        f.stopBar[1] >= -13.2 &&
        f.lotBar[1] < f.stopBar[0] - 2,
    ),
  );
  const ink = (x: number, z: number) => {
    const p: Patch = { material: "asphalt", height: 0 };
    pilarContact(pilarPoint(x, z), 1.52, p);
    return p.material;
  };
  assert.equal(ink(-114.38, radaBar + 0.2), "paint");
  assert.equal(ink(-114.38, radaBar - 0.44), "asphalt");
  assert.equal(ink(-114.38, radaBar + 0.9), "asphalt");
  assert.equal(ink(-136, -16.2), "paint");
});
test("Dos entradas y 36 estacionados · ni los coches ni los pedestales se solapan", () => {
  const stops = venues.filter((x) => x.name.startsWith("Pablo Rada"));
  assert.deepEqual(
    stops.map((v) => approach(net, v.name)?.edge),
    [160790, -160790],
  );
  for (const v of stops) {
    const { edge, t } = approach(net, v.name)!;
    for (const [index, spec] of cars.entries()) {
      const c = vehicle(index, net.point(edge, t, true));
      assert.equal(sackCurb(c, v.way), undefined);
      for (const a of radaCars)
        assert.ok(
          hullDistance(bodyCenter(c, spec), spec, a, cars[a.index]) > 1,
        );
    }
  }
  assert.equal(radaCars.length, 36);
  for (const [i, a] of radaCars.entries()) {
    const model = cars[a.index];
    for (const b of [...pilarCars, ...radaCars.slice(0, i)])
      assert.ok(hullDistance(a, model, b, cars[b.index]) > 0.4);
    for (const [x, z] of radaIslands)
      assert.ok(
        hullDistance(a, model, pilarPoint(x, z), {
          length: 1.04,
          width: 1.48,
        }) > 1,
      );
    for (const k of pilarKerbs) {
      if (Math.abs(k.x - a.x) > 5 || Math.abs(k.z - a.z) > 5) continue;
      const center = {
        x: k.x + k.tx * k.length * 0.5,
        z: k.z + k.tz * k.length * 0.5,
        yaw: Math.atan2(k.tz, k.tx),
      };
      assert.ok(
        hullDistance(a, model, center, { length: k.length, width: 0.01 }) > 0.3,
      );
    }
  }
});
test("Los cuatro giros conectan las tangentes del grafo y cada conductor conserva su propio tramo", () => {
  assert.equal(radaLane(net, 160790, 160791, () => 0.9)?.rada, "NE");
  assert.equal(radaLane(net, 160790, 160791, () => 0.2)?.rada, "NW");
  for (const key of radaTurns) {
    const lane = radaRoute(net, key);
    const start = lane.edges[0],
      end = lane.edges[2];
    for (const [edge, t] of [
      [start, 0],
      [end, 1],
    ] as const) {
      const p = edge.position(t),
        q = net.point(edge.edge, t, true);
      assert.ok(
        distance(p, q) < 1e-5 && Math.abs(angle(p.yaw - q.yaw)) < 0.003,
      );
    }
    for (let j = 1; j < lane.edges.length; j++) {
      const a = lane.edges[j - 1],
        b = lane.edges[j];
      assert.ok(net.choices(a.edge).includes(b.edge));
      assert.ok(distance(a.position(1), b.position(0)) < 1e-6);
      assert.ok(Math.abs(angle(a.position(1).yaw - b.position(0).yaw)) < 1e-6);
    }
    for (let s = 0.25; s < lane.length; s += 0.25)
      assert.ok(
        Math.abs(angle(lane.position(s).yaw - lane.position(s - 0.25).yaw)) <
          0.06,
      );
    lane.index++;
    assert.equal(radaRoute(net, key).index, 0);
  }
});
const watch = { ...pilarPoint(-83, 12), index: 10, v: 0 };
function car(key: RadaTurn, slot: number) {
  const lane = radaRoute(net, key),
    first = lane.edges[0],
    t = Math.max(0, 1 - 25 / first.length);
  return {
    ...first.position(t),
    edge: first.edge,
    t,
    lane,
    next: lane.edges[1].edge,
    v: 4,
    slot,
    target: 0.89,
    done: false,
    braking: false,
    indicator: 0,
    wait: 0,
  };
}
test("El STOP y el giro a la izquierda ceden ante la vía ocupada y reanudan la marcha", () => {
  for (const wet of [false, true])
    for (const key of ["NW", "NE", "WN"] as const) {
      const tr = new Traffic(net, 0, 527, wet),
        a = car(key, 1),
        block = { ...pilarPoint(-111, -11), yaw: Math.PI, index: 10, v: 0 };
      tr.agents.push(a);
      for (let n = 0; n < 360; n++) {
        tr.tick(1 / 30, n / 30, block, 0);
        if (n < 225) continue;
        assert.equal(a.v, 0);
        assert.equal(a.indicator, key === "NW" ? 1 : -1);
        if (key !== "WN") {
          const margin =
            radaBar -
            pilarLocal(a)[1] -
            cars[trafficModel(a.slot)].length * 0.5;
          assert.ok(margin > 0.74 && margin < 0.99);
          assert.ok(a.wait > 1.5);
        } else assert.ok(pilarLocal(a)[0] < -122);
      }
      for (let n = 360; n < 660; n++) tr.tick(1 / 30, n / 30, watch, 0);
      assert.ok(a.v > 4 && a.indicator === 0);
      const [x, z] = pilarLocal(a);
      assert.ok(key === "NW" ? x < -138 : key === "NE" ? x > -96 : z < -30);
    }
});
test("El giro desde el paso libra al jugador detenido en el STOP y espera ante una invasión de su salida", () => {
  for (const wet of [false, true])
    for (const block of [false, true]) {
      const tr = new Traffic(net, 0, 527, wet),
        a = car("EN", 5);
      const driver = {
        ...pilarPoint(block ? -111.17 : -114.4, -16.52),
        yaw: 1.5242,
        index: 10,
        v: 0,
      };
      tr.agents.push(a);
      for (let n = 0; n < 390; n++) {
        tr.tick(1 / 30, n / 30, driver, 160790);
        assert.ok(
          hullDistance(
            a,
            cars[trafficModel(a.slot)],
            bodyCenter(driver, cars[10]),
            cars[10],
          ) > 0.45,
        );
      }
      if (block) {
        assert.ok(a.v === 0 && pilarLocal(a)[1] > -15);
        for (let n = 390; n < 735; n++) tr.tick(1 / 30, n / 30, watch, 0);
      }
      assert.ok(pilarLocal(a)[1] < -35);
    }
});
test("La superficie del enlace limita la torsión y el salto de pendiente de las cuatro ruedas", () => {
  for (const key of radaTurns) {
    for (const model of [cars[0], cars[10]]) {
      let last: number | undefined;
      for (const e of radaRoute(net, key).edges)
        for (let s = 0; s < e.length; s += 0.25) {
          const plane = net.contactPlane(
            e.position(s / e.length),
            e.edge,
            model,
          );
          assert.ok(Math.abs(plane.twist) < 0.011);
          assert.ok(Math.abs(plane.grade) < 0.09);
          if (last !== undefined)
            assert.ok(Math.abs(last - plane.grade) < 0.004);
          last = plane.grade;
        }
    }
  }
});
test("Dos giros a la izquierda · el STOP respeta al coche inmóvil a la espera de un hueco", () => {
  const tr = new Traffic(net, 0, 527, false);
  const a = car("NE", 5),
    b = car("WN", 6);
  const front = { ...pilarPoint(-111, -11), yaw: Math.PI, index: 10, v: 0 };
  tr.agents.push(a, b);
  let north = Infinity,
    west = Infinity,
    gap = Infinity;
  for (let n = 0; n < 845; n++) {
    tr.tick(1 / 30, n / 30, n < 360 ? front : watch, 0);
    if (pilarLocal(a)[1] > -13.4) north = Math.min(north, n);
    if (pilarLocal(b)[1] < -11.4) west = Math.min(west, n);
    gap = Math.min(
      gap,
      hullDistance(
        a,
        cars[trafficModel(a.slot)],
        b,
        cars[trafficModel(b.slot)],
      ),
    );
  }
  assert.ok(west > 360 && west < north && north < 740);
  assert.ok(gap > 0.75);
});
