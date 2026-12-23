import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  barryReserve,
  barryRoute,
  barryTurns,
  barryLane,
} from "../core/barry-lanes.ts";
import {
  barryAxis,
  barryCars,
  barryGap,
  barryMarks,
  barryStop,
  barryWalks,
  BarryStop,
} from "../core/barry.ts";
import { at, frame } from "../core/light-frame.ts";
import { pilarContact, pilarPoint } from "../core/pilar.ts";
import { reinaLand, reinaSlab } from "../core/reina.ts";
import { schoolCrossing, schoolSetback } from "../core/saramago.ts";
import { angle, distance } from "../core/network.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { approach, venues } from "../core/venues.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { applies, Traffic } from "../core/traffic.ts";
import { sackCurb } from "../core/parking.ts";
import type { Patch } from "../core/surface.ts";
import survey from "../core/barry.json";
import { courtLines, lotCover, lotHeight } from "../apps/web/barry.ts";
import type { V } from "../apps/web/world.ts";

test("Barry · las once líneas de la pista siguen los dos vuelos recientes sin afectar a los neumáticos", () => {
  const marks = survey.flights.map(({ court }) => [
    ...court.along,
    ...court.across,
    ...court.boxes.flat(),
  ]);
  assert.equal(courtLines.length, 11);
  for (const [i, [pos, score]] of marks[0].entries()) {
    assert.ok(score > 8 && marks[1][i][1] > 4);
    assert.ok(Math.abs(pos - marks[1][i][0]) < 0.21);
  }
  for (const [[x, z], [u, v]] of courtLines) {
    const patch: Patch = { material: "asphalt", height: 0 };
    pilarContact(pilarPoint((u + x) / 2, (v + z) / 2), 0, patch, 0.1);
    assert.equal(patch.paintShare ?? 0, 0);
  }
});

test("Barry · los sectores dividen las matas sin duplicarlas y conservan la diagonal del terreno", () => {
  const terrain = (x: number, z: number): V => [x, (x * z) / 25, z];
  assert.equal(lotHeight(1, 3, terrain), 0.2);
  assert.equal(lotHeight(3, 1, terrain), 0.2);
  assert.equal(lotHeight(5, 5, terrain), 1);
  function pieces(q: number, filter: (x: number, z: number) => boolean) {
    let count = 0;
    lotCover(
      {
        tri: () => {
          count++;
        },
      },
      filter,
      (x, z) => [x, net.height(x, z) - 0.48, z],
      q,
    );
    return count;
  }
  const counts = [0, 1].map((q) => {
    let grouped = 0;
    for (const i of [287, 288])
      for (const j of [62, 63]) {
        const n = pieces(
          q,
          (x, z) => Math.floor(x / 160) === i && Math.floor(z / 160) === j,
        );
        grouped += n;
      }
    assert.equal(
      grouped,
      pieces(q, () => true),
    );
    return grouped;
  });
  assert.ok(counts[0] > 0 && counts[0] < counts[1] / 4 && counts[1] < 15000);
});

test("Barry · dos pasos, perfiles parciales y STOP con dirección independiente de la pintura", () => {
  assert.equal(applies(net, -57014)?.[1], barryStop);
  assert.equal(applies(net, 57013), undefined);
  assert.deepEqual(
    survey.flights.map((f) => f.bar.profiles),
    [
      [23, 0],
      [23, 0],
      [23, 1],
    ],
  );
  assert.deepEqual(
    survey.flights.map((f) => f.crossings.map((c) => c.stripes.length)),
    [
      [9, 6],
      [9, 6],
      [9, 6],
    ],
  );
  const measured = survey.flights[0].crossings;
  assert.deepEqual(
    measured.map((c) => c.stripes.filter((s) => s[2]).length),
    [5, 4],
  );
  assert.deepEqual(
    measured[1].bars.map((b) => b.count),
    [11, 7],
  );
  const ink = (p: ReturnType<typeof pilarPoint>) => {
    const patch: Patch = { material: "asphalt", height: 0 };
    pilarContact(p, p.yaw, patch, 0.1);
    return patch.paintShare ?? 0;
  };
  for (const [j, w] of barryWalks.entries()) {
    assert.ok(schoolCrossing(w.node));
    for (const e of j ? [57014, -57015] : [89703, -89704]) {
      assert.equal(applies(net, e)?.[1], w.node);
      assert.ok(schoolSetback(w.node, e) > 2.7);
    }
    for (const [q] of measured[j].stripes)
      assert.ok(ink(at(w.u, Number(q), w.axis)) > 0.99);
    for (const side of [-1, 1]) {
      const [x, z] = w.at(w.u, side * w.half);
      assert.ok(reinaSlab(reinaLand(x, z), 0) < 0.021);
    }
  }
  for (const { a, b } of barryMarks.slice(0, 18)) {
    const c = pilarPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    c.yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    assert.ok(ink(c) > 0.99);
  }
  assert.equal(ink(at(3.65, -1.56, barryAxis)), 0);
  assert.equal(ink(at(0, 1.56, barryAxis)), 0);
  assert.ok(ink(at(3.65, 1.56, barryAxis)) > 0.99);
});
test("Barry · el parachoques cruza la barra después del nodo, sin validar una parada en cola", () => {
  for (const s of cars) {
    const check = new BarryStop();
    const point = (d: number) => at(3.45 - s.length / 2 - d, 1.56, barryAxis);
    const event = (edge: number, d: number, v: number) =>
      check.check(edge, point(d), s.length, s.width, v);
    assert.ok(!event(-57014, 4, 0));
    assert.ok(!event(-57013, 0.4, 8));
    assert.ok(event(-57013, -0.1, 8));
    assert.ok(!event(-57013, -0.3, 9));
    assert.ok(!event(57013, 1, 6));
    assert.ok(!event(57013, -1, 6));
    assert.ok(!event(-57014, 1.4, 0));
    assert.ok(!event(-57013, -0.2, 7));
    const tilted = point(0.4);
    tilted.yaw += 0.15;
    assert.ok(barryGap(tilted, s.length, s.width) < 0.35);
    const p = net.point(-57014, 1, true);
    assert.ok(barryGap(p, s.length, s.width) > 0);
    assert.ok(frame(p, barryAxis).q > 1);
  }
});
test("Barry · seis movimientos continuos, sin cambiar el sentido del grafo y con las cuatro ruedas apoyadas", () => {
  for (const turn of barryTurns) {
    const r = barryRoute(net, turn);
    const prev = turn[0] === "W" ? -57014 : turn[0] === "E" ? 89703 : -228909;
    const first = r.edges[0];
    assert.equal(
      barryLane(net, first.edge, first.next!, () => (turn === "EW" ? 0 : 1))
        ?.barry,
      turn,
    );
    let p = net.point(prev, 1, true);
    for (const e of r.edges) {
      assert.ok(net.choices(e.edge).includes(e.next!));
      assert.ok(distance(p, e.position(0)) < 1e-6);
      assert.ok(Math.abs(angle(p.yaw - e.position(0).yaw)) < 1e-5);
      p = e.position(1);
      for (let d = 0; d < e.length; d += 0.3) {
        const pose = e.position(d / e.length);
        for (const i of [1, 10]) {
          const plane = net.contactPlane(pose, e.edge, cars[i]);
          assert.ok(
            Math.abs(plane.twist) < 0.005 && Math.abs(plane.bank) < 0.04,
          );
          assert.equal(
            sackCurb(vehicle(i, pose), net.way(e.edge)[0]),
            undefined,
          );
        }
      }
    }
    assert.ok(distance(p, net.point(r.exit, 0, true)) < 1e-6);
    assert.ok(Math.abs(angle(p.yaw - net.point(r.exit, 0, true).yaw)) < 1e-5);
  }
});
test("Barry · los doce modelos caben en cada inicio con los estacionados presentes", () => {
  const sites = venues.filter((v) =>
    /Doctor Julio Barry|Paso de los portales/.test(v.name),
  );
  assert.deepEqual(
    sites.map((v) => approach(net, v.name)?.edge),
    [-57015, 89703],
  );
  for (const v of sites) {
    const { edge, t } = approach(net, v.name)!;
    const p = net.point(edge, t, true);
    for (const [i, spec] of cars.entries()) {
      const c = vehicle(i, p);
      assert.equal(sackCurb(c, v.way), undefined);
      for (const q of barryCars)
        assert.ok(
          hullDistance(bodyCenter(c, spec), spec, q, cars[q.index]) > 0.42,
        );
    }
  }
});
test("Barry · al girar desde el STOP se espera a quien acelera desde los portales o se acerca por la curva", () => {
  const lane = barryRoute(net, "WE");
  const driver = {
    ...lane.position(0.33),
    v: 0,
    slot: 6,
    edge: -57013,
    t: 0,
    wait: 2,
    done: true,
  };
  const gap = (p: ReturnType<typeof net.point>, v: number) =>
    barryReserve(driver, lane, [driver, { ...p, v }], 1 / 30);
  const east = net.point(89703, 0.1, true),
    south = net.point(-228912, 0.4, true);
  for (const p of [east, south]) {
    assert.equal(gap(p, 0), Infinity);
    assert.ok((gap(p, 1.8) ?? Infinity) < 4);
    assert.equal(gap({ ...p, yaw: p.yaw + Math.PI }, 4), Infinity);
  }
  assert.ok((gap(net.point(89703, 0.65, true), 3.2) ?? Infinity) < 4);
  for (const turn of ["WS", "WE"] as const) {
    const route = barryRoute(net, turn);
    for (const edge of [-228915, -228914, -228913]) {
      const coach = { ...net.point(edge, 0.3, true), edge, bus: -1, v: 0 };
      const next = at(10, 0, coach);
      assert.equal(barryReserve(driver, route, [coach], 1 / 30), Infinity);
      assert.ok(
        (barryReserve(driver, route, [{ ...coach, v: 1.2 }], 1 / 30) ??
          Infinity) < 4,
      );
      assert.ok(
        (barryReserve(driver, route, [coach, next], 1 / 30) ?? Infinity) < 4,
      );
      assert.equal(
        barryReserve(
          driver,
          route,
          [coach, { ...next, yaw: next.yaw + Math.PI }],
          1 / 30,
        ),
        Infinity,
      );
    }
    for (const v of [0, 0.16, 3.8]) {
      const coach = { ...south, v, edge: -228912, bus: -1 };
      const reserve = (a: typeof coach) =>
        barryReserve(driver, route, [a], 1 / 30);
      assert.ok((reserve(coach) ?? Infinity) < 4);
      assert.equal(reserve({ ...coach, yaw: coach.yaw + Math.PI }), Infinity);
      assert.equal(
        reserve({ ...net.point(-89703, 0.97, true), v, edge: -89703, bus: -1 }),
        Infinity,
      );
    }
  }
  const queued = net.point(89703, 0.6, true);
  const hold = new Set([barryWalks[0].node]);
  assert.ok(
    (barryReserve(driver, lane, [{ ...queued, v: 0 }], 1 / 30, hold) ??
      Infinity) < 4,
  );
  for (let n = 0; n < 6; n++)
    assert.ok((gap(queued, 0.03 * n) ?? Infinity) < 4);
  for (let n = 0; n < 24; n++) gap(queued, 0);
  assert.equal(gap(queued, 0), Infinity);
});

test("Barry · la parada del tráfico se produce ante la barra en seco y con agua", () => {
  for (const wet of [false, true])
    for (const slot of [0, 5]) {
      const tr = new Traffic(net, 0, 527, wet);
      const player = { ...pilarPoint(-274, -27), index: 10, v: 0 };
      const t = 1 - 25 / net.len(-57015);
      const a = {
        ...net.point(-57015, t, true),
        edge: -57015,
        t,
        next: -57014,
        slot,
        v: 6.6,
        target: 0.91,
        wait: 0,
        indicator: 0,
        braking: false,
        done: false,
      };
      const spec = cars[trafficModel(slot)];
      tr.agents.push(a);
      let stop = 0;
      for (let n = 0; n < 570; n++) {
        tr.tick(1 / 30, n / 30, player, 0);
        if (a.edge === -57013 && a.v < 0.06) {
          const d = barryGap(a, spec.length, spec.width);
          assert.ok(d > 0.35 && d < 1.17);
          stop++;
        }
      }
      assert.ok(stop >= 44 && a.edge !== -57013 && a.edge !== -57014);
    }
});
