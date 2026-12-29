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
import {
  diegoPoint,
  diegoFrame,
  diegoWay,
  diegoSlab,
  diegoCars,
} from "../core/diego.ts";
import {
  paradaNode,
  paradaRow,
  paradaContact,
  paradaLip,
  paradaMarks,
  paradaKerbs,
  paradaPavement,
  paradaCars,
  paradaTrim,
  paradaStop,
  paradaRoof,
} from "../core/parada.ts";
import {
  Bus,
  busBody,
  paradaPaths,
  line24,
  lineDisplay,
} from "../core/transit.ts";
import survey from "../core/parada.json";
import { Batch } from "../apps/web/world.ts";
import { retailBuilding } from "../apps/web/parada.ts";
const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);

test("Parada 74 · el paso corto y las líneas conservan su perfil en los dos sentidos", () => {
  const [current, prior, old] = survey.flights;
  assert.equal(survey.street, diegoWay);
  assert.equal(paradaRow.stripes.length, 10);
  assert.ok(schoolCrossing(paradaNode));
  near(paradaRow.hi - paradaRow.lo, 3.862);
  for (const flight of [prior, old]) {
    assert.ok(flight.run[1] > 7.4);
    for (const [j, t] of paradaRow.stripes.entries())
      near(flight.bands[j][0], t.q, 0.2);
  }
  for (const i of [56592, -56593]) {
    assert.equal(applies(net, i)?.[1], paradaNode);
    const [x, width] = current.bars[i > 0 ? 1 : 0];
    const centre = diegoFrame(net.point(i, 1)).u;
    near(centre, paradaRow.u, 0.04);
    near(schoolSetback(paradaNode, i), Math.abs(x - centre) + width / 2);
  }
  assert.equal(paradaMarks.filter((m) => m.yellow).length, 4);
  for (const {
    a: [x, y],
    b: [X, Y],
  } of paradaMarks) {
    const p = diegoPoint((x + X) / 2, (y + Y) / 2);
    const patch: Patch = { height: 0, material: "asphalt" };
    paradaContact(p, p.yaw + Math.atan2(Y - y, X - x), patch, 0.06);
    assert.ok((patch.paintShare ?? 0) > 0.35);
  }
});

test("Parada 74 · una salida por sentido y continuidad en las tres uniones de la calle", () => {
  for (const dir of [-1, 1]) {
    const n = approach(
      net,
      "Diego Betancor Suárez · " +
        (dir === 1 ? "Parada 74" : "Desde Sargento Provisional"),
    )!;
    assert.equal(n.edge, dir === 1 ? 56592 : -56593);
    const p = net.point(n.edge, n.t, true);
    near(diegoFrame(p).u, dir > 0 ? 51 : 112.8, 0.015);
    for (const i of [56591, 56592]) {
      const a = net.point(i * dir, dir > 0 ? 1 : 0, true);
      const b = net.point((i + 1) * dir, dir > 0 ? 0 : 1, true);
      assert.ok(distance(a, b) < 0.01);
      near(angle(a.yaw - b.yaw), 0, 0.005);
    }
    const t = paradaTrim / net.len(56593);
    const pose = (z: number) =>
      net.point(56593 * dir, dir > 0 ? z : 1 - z, true);
    const a = pose(t - 0.0001),
      b = pose(t + 0.0001);
    assert.ok(distance(a, b) < 0.08);
    near(angle(a.yaw - b.yaw), 0, 0.003);
    const tr = new Traffic(net, 2, 41);
    tr.populate(p);
    const bus = tr.service.actors.filter((a) => a.bus === line24);
    assert.equal(bus.length, 1);
    assert.ok(distance(bus[0], p) > 14);
  }
});

test("Parada 74 · los doce vehículos conservan el contacto parcial en las cuatro ruedas al virar", () => {
  const { q, width } = paradaRow.stripes[7];
  for (const [index, s] of cars.entries())
    for (const dir of [-1, 1])
      for (let j = 0; j < 4; j++)
        for (const f of [0, 0.5, 1]) {
          const p = diegoPoint(paradaRow.u, q + (1 - f) * width);
          if (dir < 0) p.yaw += Math.PI;
          const car = vehicle(
            index,
            at(
              (s.staticFront - Number(j < 2)) * s.base,
              ((j % 2 ? -1 : 1) * s.track) / 2,
              p,
            ),
          );
          car.tyres[j].steer = 0.23;
          const patch = net.contactPlane(car, dir > 0 ? 56592 : -56593, s)
            .patches![j];
          near(patch.paintShare ?? 0, f);
          near(patch.height, 0.001 * f);
          near(patchGrip(patch, true), 0.61 - 0.17 * f);
        }
  for (const side of [-1, 1]) {
    for (const depth of [0, 0.52, 1.52]) {
      const p = diegoPoint(
        paradaRow.u,
        paradaLip(paradaRow.u, side) + side * depth,
      );
      const w: Patch = { height: 0, material: "asphalt" };
      paradaContact(p, p.yaw, w, 0.2, 0.4, 1.2);
      near(w.pavingShare!, depth ? 1 : 0.5);
      checkRamp(
        w.height,
        (q) => diegoSlab(0, depth + q) * rampEntry(depth + q),
        0.4,
        0.2,
        1.2,
      );
    }
    const check = (u: number) =>
      sackCurb(
        vehicle(0, diegoPoint(u, paradaLip(u, side) - side * 0.84)),
        diegoWay,
      );
    assert.equal(check(paradaRow.u), undefined);
    assert.ok(check(92)!.depth > 0.01);
  }
  for (const kerb of paradaKerbs)
    assert.ok(kerb.length > 0 && kerb.length < 0.65);
});

test("Parque Atlántico · dos edificios, una planta parcial y tres lucernarios cotejados con 2021", () => {
  const [ma, prior] = survey.flights;
  assert.equal(survey.retail.upper.length, 10);
  for (const [i, t] of ma.lights.entries()) {
    const [u, q, w, d] = t!,
      [x, z, r, h] = prior.lights[i]!;
    assert.ok(Math.hypot(u - x, q - z) < 0.3);
    near(w, r, 0.17);
    near(d, h, 0.17);
  }
  const blocks: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  );
  let found = 0;
  for (const raw of blocks) {
    const b = new Batch();
    if (!retailBuilding(b, raw, 170, 164, true)) continue;
    found++;
    assert.ok(b.xyz.every(Number.isFinite));
    const high = Math.max(...b.xyz.filter((_, j) => j % 3 === 1));
    assert.ok(raw[1] === 461931 ? high > 173.1 : high > 170.3 && high < 171);
  }
  assert.equal(found, 2);
  near(diegoFrame(paradaStop).q, paradaRoof[1][0], 0.1);
});

test("Línea 24 · los voladizos libran los bordillos, la parada y los coches en batería", () => {
  assert.equal(survey.route, 7908208);
  assert.deepEqual(lineDisplay(line24), { line: "24", destination: "Puerto" });
  const [path] = paradaPaths(net);
  assert.ok(path);
  assert.deepEqual(
    path.stops.map((s) => s.ref),
    [76, 74],
  );
  for (const [i, a] of path.edges.entries()) {
    assert.equal(net.way(a)[0], diegoWay);
    if (i) assert.ok(net.choices(path.edges[i - 1]).includes(a));
  }
  assert.equal(paradaCars.length, 14);
  for (const [i, p] of paradaCars.entries()) {
    const spec = cars[p.index];
    for (const a of [-1, 1])
      for (const s of [-1, 1])
        assert.ok(
          paradaPavement(
            diegoWay,
            at((a * spec.length) / 2, (s * spec.width) / 2, p),
          ),
        );
    for (const b of paradaCars.slice(i + 1))
      assert.ok(hullDistance(p, spec, b, cars[b.index]) > 0.5);
  }
  for (let d = 15; d < path.stops[1].station + 90; d += 0.1) {
    const p = path.at(d);
    for (const side of [-1, 1])
      for (let j = 0; j <= 26; j++) {
        const { u, q } = diegoFrame(
          at((j / 26 - 0.5) * busBody.length, (side * busBody.width) / 2, p),
        );
        if (u < 42.5 || u > 113.97) continue;
        assert.ok(
          (paradaLip(u, side) - q) * side > 0.04,
          JSON.stringify({ d, side, u, q }),
        );
      }
    for (const a of [...diegoCars, ...paradaCars])
      if (Math.abs(p.z - a.z) < 10)
        assert.ok(hullDistance(p, busBody, a, cars[a.index]) > 1.3);
  }
});

test("Línea 24 · da paso al peatón antes de la línea, abre en parado, se inclina y vuelve a salir", () => {
  const [path] = paradaPaths(net);
  for (const wet of [false, true]) {
    const observer = diegoPoint(98, 12);
    const t = new Traffic(net, 1, 1, wet);
    const run = new Bus(path, path.stops[1].station - 60, 6);
    t.service.runs.push(run);
    t.school.tick(-3, observer, [], []);
    let hold = 0,
      opened = false,
      left = false;
    for (let j = 0; j < 1350; j++) {
      t.tick(1 / 30, j / 30, observer);
      const a = run.actor;
      if (t.school.paradaOccupied) {
        const nose = diegoFrame(at(busBody.length * 0.5, 0, a));
        assert.ok(nose.u > survey.flights[0].bars[0][0] + 0.242);
        if (a.v === 0) hold++;
      }
      if (a.v > 0) assert.equal(a.doors + a.kneel, 0);
      if (a.doors === 1) {
        assert.equal(a.platform, 74);
        assert.equal(a.kneel, 1);
        opened = true;
        const { u, q } = diegoFrame(at(4.1, busBody.width * 0.5, a));
        assert.ok(q - paradaLip(u, -1) > 0.25 && q - paradaLip(u, -1) < 0.39);
      }
      if (opened && a.indicator === -1 && a.doors === 0) left = true;
    }
    assert.ok(hold > 100 && opened && left && diegoFrame(run.actor).u < 20);
  }
});

test("Línea 24 · la cola de la salida comercial se disuelve antes del regreso al carril con la semilla 41", () => {
  const watch = diegoPoint(paradaRow.u, -18);
  for (const wet of [false, true]) {
    const t = new Traffic(net, 3, 41, wet);
    let open = false;
    for (let j = 0; j < 1050; j++) {
      if (j % 30 === 0) t.populate(watch);
      t.tick(1 / 30, j / 30, watch);
      const bus = t.service.actors.find((p) => p.bus === line24)!;
      if (bus.doors === 1) open = true;
      for (const a of t.agents)
        if (distance(a, bus) < 10)
          assert.ok(!hullContact(bus, busBody, a, cars[trafficModel(a.slot!)]));
    }
    assert.ok(
      open &&
        diegoFrame(t.service.actors.find((p) => p.bus === line24)!).u < 39,
    );
  }
});
