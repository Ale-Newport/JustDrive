import { checkRamp, rampEntry } from "./ramp-reference.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { distance, angle } from "../core/network.ts";
import { at } from "../core/light-frame.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { hullDistance, hullContact, trafficModel } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { schoolCrossing, schoolSetback } from "../core/saramago.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { approach } from "../core/venues.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { diegoPoint, diegoFrame, diegoWay } from "../core/diego.ts";
import { busBody, paradaPaths, line24 } from "../core/transit.ts";
import survey from "../core/mini.json";
import {
  miniCars,
  miniCentre,
  miniMarks,
  miniContact,
  miniRow,
  miniPavement,
  miniWay,
  miniNode,
  miniSlab,
  miniKerbs,
  miniWest,
  miniEast,
  crossU,
} from "../core/mini.ts";
import { miniLane, isMini } from "../core/mini-lanes.ts";
import { miniFront, miniScene } from "../apps/web/mini.ts";
import { Batch, type V } from "../apps/web/world.ts";

const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);
const entries = [56593, -56594, 56700, -188671];
const watch = diegoPoint(130, -27);
test("Sargento Provisional · círculo pisable, ocho radios y cuatro entradas", () => {
  assert.equal(survey.node, 1710195287);
  assert.ok(miniCentre.points > 250 && miniCentre.scatter < 0.05);
  assert.equal(miniCentre.rays.length, 8);
  assert.deepEqual(
    Object.values(survey.bars).map((a) => a.length),
    [3, 3, 4, 4],
  );
  assert.equal(miniRow.stripes.length, 10);
  assert.deepEqual(
    survey.flights.map((f) => f.bands.filter(Boolean).length),
    [10, 8, 9],
  );
  assert.ok(schoolCrossing(miniNode));
  for (const i of [56594, -56595]) {
    assert.equal(applies(net, i)?.[1], miniNode);
    assert.ok(schoolSetback(miniNode, i) > 2.7);
  }
  near(crossU - diegoFrame(net.node(net.to(56594))).u, 1.64, 0.01);
  const p = diegoPoint(miniCentre.u, miniCentre.q);
  assert.ok(miniPavement(diegoWay, p) && miniPavement(survey.streets[1], p));
  assert.equal(sackCurb(vehicle(0, p), diegoWay), undefined);
  for (const {
    a: [u, q],
    b: [U, Q],
  } of miniMarks) {
    const a = diegoPoint((u + U) / 2, (q + Q) / 2);
    const patch: Patch = { height: 0, material: "asphalt" };
    miniContact(a, a.yaw + Math.atan2(Q - q, U - u), patch, 0.06);
    assert.ok((patch.paintShare ?? 0) > 0.7, JSON.stringify({ u, q, patch }));
  }
});
test("Paso norte · fracción mojada en cada rueda, dos rampas y bordillo continuo", () => {
  const [a, b] = [miniMarks[7].a, miniMarks[7].b];
  const yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const [index, s] of cars.entries())
    for (const dir of [-1, 1])
      for (let j = 0; j < 4; j++)
        for (const f of [0, 0.5, 1]) {
          const p = diegoPoint((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5);
          p.yaw += yaw;
          const center = at(0, (1 - f) * miniMarks[7].width, p);
          if (dir < 0) center.yaw += Math.PI;
          const car = vehicle(
            index,
            at(
              (s.staticFront - Number(j < 2)) * s.base,
              ((j % 2 ? -1 : 1) * s.track) / 2,
              center,
            ),
          );
          car.tyres[j].steer = 0.23;
          const patch = net.contactPlane(car, dir > 0 ? 56594 : -56595, s)
            .patches![j];
          near(patch.paintShare ?? 0, f);
          near(patchGrip(patch, true), 0.61 - 0.17 * f);
        }
  for (const s of [-1, 1]) {
    const q = s > 0 ? miniEast : -miniWest;
    const check = (u: number) =>
      sackCurb(vehicle(0, diegoPoint(u, q - s * 0.84)), diegoWay);
    assert.equal(check(crossU), undefined);
    assert.ok(check(crossU - 4.1));
    for (const d of [0, 0.52, 1.52]) {
      const p = diegoPoint(crossU, q + s * d);
      const patch: Patch = { height: 0, material: "asphalt" };
      miniContact(p, p.yaw, patch, 0.2, 0.4, 1.2);
      near(patch.pavingShare!, d ? 1 : 0.5);
      checkRamp(
        patch.height,
        (q) => miniSlab(crossU, d + q) * rampEntry(d + q),
        0.4,
        0.2,
        1.2,
      );
    }
  }
  assert.ok(miniKerbs.every((x) => x.length > 0 && x.length < 0.35));
});
test("Miniglorieta · nueve itinerarios enlazan sin saltos ni cortes de la isleta", () => {
  const seen = new Set<string>();
  for (const [k, i] of entries.entries()) {
    assert.ok(miniWay(net.way(i)[0]));
    for (const n of net.choices(i)) {
      const l = miniLane(i, n)!;
      seen.add(l.mini);
      const [a, b] = l.edges;
      assert.ok(l.hold > 3 && l.release > l.hold + 6);
      const join = (
        p: ReturnType<typeof net.point>,
        q: ReturnType<typeof net.point>,
      ) => {
        assert.ok(distance(p, q) < 0.012);
        near(angle(p.yaw - q.yaw), 0, 0.04);
      };
      join(
        a.position(0),
        net.point([56592, -56595, 56699, -188672][k], 1, true),
      );
      join(a.position(1), b.position(0));
      join(
        b.position(1),
        net.point(
          n === 56594 ? 56595 : n === -56593 ? -56592 : 188672,
          0,
          true,
        ),
      );
      for (const edge of [a, b])
        for (let d = 0.05; d < edge.length; d += 0.16) {
          const p = edge.position(d / edge.length);
          for (const side of [-1, 1])
            for (const x of [-2.81, 0, 2.81]) {
              const c = at(x, side * 1.04, p);
              const { u, q } = diegoFrame(c);
              if (u >= 114) assert.ok(miniPavement(net.way(i)[0], c));
              assert.ok(
                Math.hypot(u - miniCentre.u, q - miniCentre.q) >
                  miniCentre.radius + miniCentre.width / 2 + 0.24,
              );
            }
          for (const car of miniCars)
            assert.ok(hullDistance(p, cars[9], car, cars[car.index]) > 0.5);
        }
    }
  }
  assert.deepEqual([...seen].sort(), [
    "EN",
    "ES",
    "NE",
    "NS",
    "SE",
    "SN",
    "WE",
    "WN",
    "WS",
  ]);
  assert.equal(miniLane(56593, -56700), undefined);
});
test("Miniglorieta · las dos salidas y la guagua caben en la calle con los coches detenidos", () => {
  for (const s of ["norte", "sur"]) {
    const start = approach(
      net,
      "Diego Betancor Suárez · Miniglorieta desde el " + s,
    )!;
    assert.equal(start.edge, s === "norte" ? -56595 : 56593);
    const pos = net.point(start.edge, start.t, true);
    const tr = new Traffic(net, 2, 43);
    tr.populate(pos);
    const bus = tr.service.actors.find((a) => a.bus === line24)!;
    assert.ok(distance(bus, pos) >= 14);
  }
  const path = paradaPaths(net)[0];
  const junction = path.crossings.findIndex((c) => c.edge === -56595);
  assert.ok(junction >= 0);
  for (
    let d = path.crossings[junction].station - 16;
    d < path.crossings[junction + 1].station;
    d += 0.125
  ) {
    const p = path.at(d);
    for (const car of miniCars)
      assert.ok(hullDistance(p, busBody, car, cars[car.index]) > 0.95);
    for (const s of [-1, 1])
      for (let j = 0; j <= 20; j++) {
        const x = at(
          (j / 20 - 0.5) * busBody.length,
          (s * busBody.width) / 2,
          p,
        );
        const { u, q } = diegoFrame(x);
        if (u < 114 || u > 162.35) continue;
        assert.ok(miniPavement(diegoWay, x), JSON.stringify({ u, q, d }));
        assert.ok(
          Math.hypot(u - miniCentre.u, q - miniCentre.q) >
            miniCentre.radius + miniCentre.width / 2,
        );
      }
  }
});
test("Línea 24 · detención antes del paso norte, espera, giro y embarque en la parada 74", () => {
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 1, wet);
    tr.service.populate(watch, []);
    tr.school.tick(-5, watch, [], []);
    let hold = 0,
      passed = false,
      served = false;
    for (let j = 0; j < 1800; j++) {
      tr.tick(1 / 30, j / 30, watch);
      const bus = tr.service.actors.find((a) => a.bus === line24)!;
      const { u } = diegoFrame(bus);
      if (tr.school.miniOccupied) {
        assert.ok(diegoFrame(at(busBody.length * 0.5, 0, bus)).u > miniRow.hi);
        if (!bus.v) hold++;
      }
      if (u < 134 && u > 122) {
        assert.ok(bus.v < 4.6);
        passed = true;
      }
      if (bus.platform === 74 && bus.doors === 1) served = true;
    }
    assert.ok(hold > 100 && passed && served);
  }
});
test("Sargento Provisional · los cuatro accesos se vacían en los 48 encuentros", () => {
  for (const wet of [false, true])
    for (const a of net.choices(entries[0]))
      for (const b of net.choices(entries[1]))
        for (const c of net.choices(entries[2]))
          for (const d of net.choices(entries[3])) {
            const tr = new Traffic(net, 1, 1, wet);
            for (const [slot, edge] of entries.entries()) {
              const next = [a, b, c, d][slot],
                lane = miniLane(edge, next)!;
              const t = Math.max(0, lane.hold - 5) / lane.edges[0].length;
              tr.agents.push({
                ...lane.edges[0].position(t),
                slot,
                edge,
                next,
                t,
                lane,
                indicator: 0,
                braking: false,
                v: 0,
                wait: 0,
                target: 0.85,
                done: false,
              });
            }

            for (let n = 0; n < 1500; n++) {
              tr.tick(1 / 30, n / 30, watch, 0);
              for (let [i, x] of tr.agents.entries())
                for (let y of tr.agents.slice(0, i)) {
                  assert.ok(
                    !hullContact(
                      x,
                      cars[trafficModel(x.slot!)],
                      y,
                      cars[trafficModel(y.slot!)],
                    ),
                  );
                }
              if (tr.agents.every((a) => !isMini(a.lane))) break;
            }
            assert.ok(
              tr.agents.every((a) => !isMini(a.lane)),
              JSON.stringify({ wet, a, b, c, d }),
            );
          }
});
test("Diego Betancor Suárez · cuatro huellas de doce plantas y diez soportes fuera del asfalto", () => {
  const rows: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  );
  const f = (t: number, y: number, d = 0): V => [t, y, d];
  for (const item of survey.blocks) {
    const row = rows.find(
      (p) => p[1] === item.origin[0] && p[2] === item.origin[1],
    )!;
    near(row[0], item.storeys * 31);
    const b = new Batch();
    assert.ok(miniFront(b, row, 19, 37.2, -2, 1, f, true));
    assert.ok(b.xyz.every(Number.isFinite) && b.xyz.length > 3000);
  }
  const b = new Batch(),
    props = new Batch(),
    posts: Parameters<typeof miniScene>[4] = [];
  miniScene(b, props, net, () => true, posts, 0x47494c);
  assert.ok(b.xyz.every(Number.isFinite) && props.xyz.every(Number.isFinite));
  assert.equal(posts.filter((p) => p.fixture === "yield").length, 4);
  assert.equal(posts.filter((p) => p.fixture === "lamp").length, 6);
  for (const p of posts) assert.ok(!miniPavement(diegoWay, p));
});

test("Sargento Provisional · se cede al jugador en el anillo antes de entrar desde el oeste", () => {
  const edge = 56700,
    next = 56594;
  const lane = miniLane(edge, next)!;
  const player = miniLane(-56594, 188671)!.edges[0].position(0.9);
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 1, wet);
    const driver = {
      ...lane.edges[0].position(0),
      edge,
      next,
      lane: { ...lane },
      slot: 0,
      t: 0,
      indicator: 0,
      braking: false,
      v: 1,
      wait: 0,
      target: 0.85,
      done: false,
    };
    tr.agents.push(driver);
    for (let n = 0; n < 180; n++) {
      tr.tick(1 / 30, n / 30, player);
      assert.equal(driver.edge, edge);
      assert.ok(
        driver.t * lane.edges[0].length + cars[trafficModel(0)].length / 2 <
          lane.hold,
      );
    }
    assert.equal(driver.v, 0);
    for (let n = 180; n < 660 && driver.edge === edge; n++)
      tr.tick(1 / 30, n / 30, watch);
    assert.equal(driver.edge, next);
  }
});

test("Parque Atlántico · el vehículo que sigue hacia el sur sale antes que el que gira a la izquierda", () => {
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 44, wet);
    const pair = [
      [56591, -188717],
      [-56592, -56591],
    ].map(([edge, next], slot) => {
      const t = 1 - 3.1 / net.len(edge);
      return {
        ...net.point(edge, t, true),
        slot,
        edge,
        next,
        t,
        indicator: 0,
        braking: true,
        v: 0,
        wait: 0,
        target: 0.8,
        done: false,
      };
    });
    tr.agents.push(...pair);
    const [left, through] = pair;
    let first = 0;
    for (let j = 0; j < 390; j++) {
      tr.tick(1 / 30, j / 30, watch);
      if (!first) {
        if (through.edge === -56591) first = 1;
        else if (left.edge === -188717) first = 2;
      }
      assert.ok(
        !hullContact(
          left,
          cars[trafficModel(0)],
          through,
          cars[trafficModel(1)],
        ),
      );
      if (left.edge === -188717 && through.edge === -56591) break;
    }
    assert.equal(first, 1);
    assert.equal(left.edge, -188717);
  }
});
