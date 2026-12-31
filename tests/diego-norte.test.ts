import { checkRamp } from "./ramp-reference.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { at } from "../core/light-frame.ts";
import { distance } from "../core/network.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import {
  hullDistance,
  hullContact,
  trafficModel,
  trunkContact,
} from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { schoolCrossing, schoolSetback } from "../core/saramago.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { footstep } from "../core/walker-motion.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { approach, venues } from "../core/venues.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { busBody, paradaPaths, line24 } from "../core/transit.ts";
import survey from "../core/diego-norte.json";
import {
  doblePoint,
  dobleFrame,
  doblePavement,
  dobleCars,
  dobleRows,
  dobleMarks,
  dobleContact,
  main,
  aisle,
  lip,
  midQ,
  opening,
  sign,
  slab,
  stations,
} from "../core/diego-norte.ts";
import { parkingLane } from "../core/diego-lanes.ts";
import { miniFront } from "../apps/web/mini.ts";
import { dobleScene } from "../apps/web/diego-norte.ts";
import { Batch, type V } from "../apps/web/world.ts";

const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);
test("Paso doble · dos controles distintos, treinta bandas y tres salidas sobre vías conectadas", () => {
  for (const [j, row] of dobleRows.entries()) {
    assert.equal(row.stripes.length, 15);
    const widths = survey.flights.map((f) => f.rows[j].run[1]);
    assert.ok(widths[1] > 6 && widths[2] > 6);
    assert.equal(widths[0] < 5, !!j);
    for (const [k, s] of row.stripes.entries()) {
      near(s.q, survey.flights[1].rows[j].bands[k]![0], 0.17);
      assert.ok(s.width > 0.4 && s.width < 0.7);
    }
    assert.ok(schoolCrossing(row.node));
  }
  for (const edge of [56597, -56598, 56713]) {
    const node = edge === 56713 ? aisle.node : main.node;
    assert.equal(applies(net, edge)?.[1], node);
    assert.ok(schoolSetback(node, edge) > 3);
  }
  const entries = venues.filter((v) => v.name.includes("Doble paso"));
  assert.deepEqual(
    entries.map((v) => approach(net, v.name)?.edge),
    [-56598, 56596, 56713],
  );
  for (const v of entries) {
    const n = approach(net, v.name)!;
    const p = net.point(n.edge, n.t, true);
    assert.ok(doblePavement(p));
    const tr = new Traffic(net, 2, 43);
    tr.populate(p);
    assert.ok(
      distance(
        tr.service.actors.find((a) => a.bus === line24)!,
        p,
      ) >= 14,
    );
  }
});
test("Diego norte · cada rueda integra la pintura a ambos lados del refugio", () => {
  for (const [index, s] of cars.entries())
    for (const edge of [56597, -56598, 56713])
      for (let j = 0; j < 4; j++)
        for (const f of [0, 0.5, 1]) {
          const row = edge === 56713 ? aisle : main;
          const { q, width } = row.stripes[edge === 56713 ? 6 : 8];
          // The service stripes are wider than the intervening asphalt. Centre the fully unpainted probe in the gap.
          const p = doblePoint(row.u, q + (f === 0 ? 0.5 : (1 - f) * width));
          if (edge !== 56597) p.yaw += Math.PI;
          const c = vehicle(
            index,
            at(
              (s.staticFront - Number(j < 2)) * s.base,
              ((j % 2 ? -1 : 1) * s.track) / 2,
              p,
            ),
          );
          c.tyres[j].steer = 0.23;
          const patch = net.contactPlane(c, edge, s).patches![j];
          near(patch.paintShare ?? 0, f);
          near(patchGrip(patch, true), 0.61 - 0.17 * f);
        }
  for (const {
    a: [u, q],
    b: [U, Q],
  } of dobleMarks) {
    const p = doblePoint((u + U) / 2, (q + Q) / 2);
    const a: Patch = { height: 0, material: "asphalt" };
    dobleContact(p, p.yaw + Math.atan2(Q - q, U - u), a, 0.06);
    assert.ok((a.paintShare ?? 0) > 0.7, JSON.stringify({ u, q, a }));
  }
});
test("Diego norte · cuatro rebajes y dos accesos sin bordillo transversal", () => {
  for (let j = 0; j < 4; j++) {
    const { u } = j < 2 ? aisle : main;
    const q = lip(u, j);
    const wheel = (a: number) =>
      sackCurb(
        vehicle(0, doblePoint(a, lip(a, j) - sign(j) * 0.84)),
        j < 2 ? 158895487 : 158895455,
      );
    assert.equal(wheel(u), undefined);
    assert.ok(wheel(u - 4.9));
    const a: Patch = { height: 0, material: "asphalt" };
    const p = doblePoint(u, q + sign(j) * 0.3);
    dobleContact(p, p.yaw, a);
    checkRamp(a.rise!, (delta, du) =>
      slab(u + du, 0.3 + delta + sign(j) * (q - lip(u + du, j)), j),
    );
    assert.equal(a.material, "paving");
  }
  for (const edge of [224699, 224763]) {
    for (let d = 0; d < Math.min(net.len(edge), 15.46); d += 0.14) {
      const p = net.point(edge, d / net.len(edge), true);
      assert.ok(doblePavement(p));
      assert.equal(sackCurb(vehicle(0, p), net.way(edge)[0]), undefined);
    }
  }
  for (const u of stations)
    if (!opening(u, 1)) {
      if (opening(u - 0.001, 1) || opening(u + 0.001, 1))
        near(lip(u, 1), lip(u, 2));
      else assert.ok(lip(u, 1) < lip(u, 2));
    }
  for (let d = 0; d <= 8; d += 0.05) {
    const p = net.point(-56596, 1 - d / net.len(56596), true);
    assert.equal(net.way(net.nearest(p, 12, false, 56596).edge)[0], 158895455);
  }
});
test("Refugio de Diego · el peatón espera a la segunda calzada y libera la primera", () => {
  for (const dir of [1, -1]) {
    const school = new SchoolCrossings();
    const observer = doblePoint(256, dir === 1 ? -24 : 16);
    const row = dir === 1 ? main : aisle;
    const blocked = doblePoint(row.u, dir === 1 ? 3 : -14.5);
    let last,
      waiting = 0,
      done = false;
    for (let j = 0; j < 1500; j++) {
      school.tick(j / 30, observer, j < 720 ? [blocked] : [], []);
      const person = school.walkers[0];
      if (!person) continue;
      assert.ok(school.requested.size <= 1);
      if (last) assert.ok(distance(last, person) < 0.05);
      last = person;
      const shown = footstep(person, 3);
      if (person.walking && person.progress !== 0.5 && person.progress !== 1) {
        assert.ok(shown.progress > person.progress);
        assert.ok(shown.progress <= (person.progress < 0.5 ? 0.5 : 1));
        assert.ok(distance(person, shown) < 0.038);
      }
      if (j >= 570 && j < 720) {
        assert.equal(shown, person);
        assert.ok(!person.walking && school.requested.has(row.node));
        near(person.progress, 0.5);
        const { u, q } = dobleFrame(person);
        near(q, midQ(u));
        assert.equal(school.dobleOccupied, undefined);
        near(person.elevation!, 0.019);
        waiting++;
      }
      if (person.progress === 1) {
        done = true;
        break;
      }
    }
    assert.equal(waiting, 150);
    assert.ok(done);
  }
});
test("Línea 24 · mantiene la detención hasta el refugio, atraviesa Sargento y abre en la 74", () => {
  const path = paradaPaths(net)[0];
  assert.deepEqual(
    path.crossings.slice(0, 2).map((c) => c.edge),
    [-56601, -56598],
  );
  for (let d = 1; d < path.crossings[1].station + 78; d += 0.11) {
    const bus = path.at(d);
    for (const a of dobleCars)
      if (Math.abs(bus.z - a.z) < 10)
        assert.ok(hullDistance(bus, busBody, a, cars[a.index]) > 0.74);
  }
  for (const wet of [false, true])
    for (const hz of [30, 60, 120]) {
      const p = doblePoint(256, 16),
        tr = new Traffic(net, 1, 1, wet);
      tr.service.populate(p, []);
      let held = 0,
        cleared = false,
        arrived = false;
      for (let n = 0; n < 65 * hz; n++) {
        tr.tick(1 / hz, n / hz, p);
        const a = tr.service.actors.find((b) => b.bus === line24)!;
        const { u } = dobleFrame(a);
        const w = tr.school.walkers[0];
        if (w)
          assert.ok(!hullContact(a, busBody, w, { length: 0.54, width: 0.54 }));
        if (tr.school.dobleOccupied === main.node && n < 20 * hz) {
          assert.ok(u - busBody.length / 2 > 260.75);
          if (a.v < 0.01) held++;
        }
        if (tr.school.dobleOccupied === aisle.node && u < 245) cleared = true;
        if (a.platform === 74 && a.doors === 1) {
          arrived = true;
          break;
        }
      }
      assert.ok(held > hz * 7 && cleared && arrived);
    }
});
test("Aparcamiento de Diego · enlace continuo, espera en la salida oblicua y giro desde el este", () => {
  for (const [i, next] of [
    [56715, 56716],
    [56717, 56718],
    [-224699, 56597],
  ]) {
    const [a, b] = parkingLane(i, next)!.edges;
    near(distance(a.position(1), b.position(0)), 0);
    assert.ok(net.choices(i).includes(next));
  }
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 1, wet),
      p = doblePoint(245, -24);
    for (const [i, t] of [
      [56713, 0.15],
      [-224699, 0.28],
    ])
      tr.agents.push({
        ...net.point(i, t, true),
        edge: i,
        next: 0,
        t,
        v: 5,
        braking: false,
        wait: 0,
        target: 0.89,
        done: false,
        indicator: 0,
        slot: tr.agents.length,
      });
    let stop = 0,
      west = false,
      east = false;
    for (let j = 0; j <= 30 * 49; j++) {
      tr.tick(1 / 30, j / 30, p);
      const [a, b] = tr.agents;
      if (a.v < 0.07 && a.edge === 56716) stop++;
      if (a.edge === -56595) west = true;
      if (b.edge === 56598) east = true;
      for (const actor of tr.agents) {
        const { u, q } = dobleFrame(actor);
        if (u < 163 || u > 296 || q > 19) continue;
        const k = trafficModel(actor.slot!);
        assert.equal(
          sackCurb(vehicle(k, actor), net.way(actor.edge)[0]),
          undefined,
        );
        for (const parked of dobleCars)
          if (Math.abs(parked.z - actor.z) < 8)
            assert.ok(
              hullDistance(actor, cars[k], parked, cars[parked.index]) > 0.55,
            );
      }
    }
    assert.ok(stop >= 44 && west && east);
  }
});
test("Diego norte · plantas de diez fincas, contenedores, luminarias y estacionamiento", () => {
  const rows: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  );
  const f = (t: number, y: number, d = 0): V => [t, y, d];
  for (const item of survey.blocks) {
    const raw = rows.find(
      (p) => p[1] === item.origin[0] && p[2] === item.origin[1],
    )!;
    near(raw[0], item.storeys * 31);
    const b = new Batch();
    assert.ok(miniFront(b, raw, 19, raw[0] / 10, -2, 1, f, true));
    assert.ok(b.xyz.every(Number.isFinite) && b.xyz.length > 3000);
  }
  const b = new Batch(),
    props = new Batch(),
    posts: Parameters<typeof dobleScene>[4] = [];
  dobleScene(b, props, net, () => true, posts, 0x47494c);
  assert.ok(b.xyz.every(Number.isFinite) && props.xyz.every(Number.isFinite));
  assert.equal(posts.filter((p) => p.fixture === "bin").length, 34);
  assert.equal(posts.filter((p) => p.fixture === "lamp").length, 18);
  assert.equal(dobleCars.length, 73);
  for (const [i, a] of dobleCars.entries()) {
    for (const p of posts) assert.ok(!trunkContact(vehicle(a.index, a), p));
    for (const b of dobleCars.slice(i + 1))
      assert.ok(hullDistance(a, cars[a.index], b, cars[b.index]) > 0.4);
    for (const sign of [-1, 1])
      for (const dir of [-1, 1])
        assert.ok(
          doblePavement(
            at(
              (dir * cars[a.index].length) / 2,
              (sign * cars[a.index].width) / 2,
              a,
            ),
          ),
        );
  }
});
