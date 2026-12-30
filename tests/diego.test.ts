import { checkRamp, rampEntry } from "./ramp-reference.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { distance, angle } from "../core/network.ts";
import { at } from "../core/light-frame.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { trafficModel, bodyCenter, hullDistance } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { sackCorners, sackPoint, sackCars } from "../core/fondo-saco.ts";
import { schoolCrossing, schoolSetback } from "../core/saramago.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { approach, venues } from "../core/venues.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import {
  diegoNode,
  diegoPoint,
  diegoFrame,
  diegoWay,
  diegoRow,
  diegoSetback,
  diegoLane,
  diegoLip,
  diegoOpening,
  diegoPavement,
  diegoCars,
  diegoContact,
  diegoSlab,
  diegoKerbs,
  diegoMarks,
} from "../core/diego.ts";
import { diegoWalls, diegoRoof, diegoScene } from "../apps/web/diego.ts";
import { Batch } from "../apps/web/world.ts";
import { Pedestrian } from "../apps/web/pedestrian.ts";
import survey from "../core/diego.json";
import * as T from "three";
const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);

test("Diego · la fila nueva conserva el nodo, los dos perfiles y las dos líneas de detención", () => {
  const [current, prior, old] = survey.flights;
  assert.equal(current.bands.filter(Boolean).length, 14);
  assert.equal(prior.bands.filter(Boolean).length, 15);
  assert.equal(old.bands.filter(Boolean).length, 13);
  assert.equal(diegoRow.stripes.length, 15);
  assert.equal(diegoMarks.length, 55);
  assert.ok(schoolCrossing(diegoNode));
  for (const i of [56589, -56590]) {
    assert.equal(applies(net, i)?.[1], diegoNode);
    assert.equal(applies(net, i)?.[2], "crossing");
    near(distance(net.point(i, 1), diegoPoint(0, 0)), 0);
    const [u, width] = current.bars[i > 0 ? 1 : 0];
    near(schoolSetback(diegoNode, i), Math.abs(u) + width / 2);
  }
  for (const [i, t] of diegoRow.stripes.entries()) {
    assert.ok(t.hi - t.lo > 4 && t.hi - t.lo < 4.08);
    if (i) near(t.q, diegoRow.stripes[i - 1].q + 1, 0.081);
    near(t.q, prior.bands[i]![0], 0.14);
    if (i) assert.deepEqual(current.bands[i], [t.q, t.width]);
  }
  for (const flight of [prior, old])
    assert.ok(flight.runs.every(([, w]) => w > 6 && w < 6.12));
});

test("Diego · dos salidas, cuatro tramos continuos y giro hacia el STOP sin saltar de vía al seguir recto", () => {
  for (const dir of [-1, 1]) {
    const n = approach(
      net,
      "Diego Betancor Suárez · Desde el " + (dir > 0 ? "sur" : "norte"),
    )!;
    assert.ok(venues.some((v) => v.way === diegoWay));
    assert.equal(n.edge, dir > 0 ? 56588 : -56591);
    near(diegoFrame(net.point(n.edge, n.t, true)).u, dir > 0 ? -35 : 34, 0.004);
    for (const a of [56587, 56588, 56589, 56590, 56591]) {
      const p = net.point(a * dir, dir > 0 ? 1 : 0, true);
      const b = net.point((a + 1) * dir, dir > 0 ? 0 : 1, true);
      assert.ok(distance(p, b) < 0.012);
      near(angle(p.yaw - b.yaw), 0, 0.005);
    }
    let edge = n.edge;
    for (let i = 0; i < 945; i++) {
      const u = dir > 0 ? -52.25 + i * 0.1 : 42.25 - i * 0.1;
      const p = diegoLane(u, dir);
      edge = net.nearest(p, 12, false, edge).edge;
      assert.equal(net.way(edge)[0], diegoWay);
    }
  }
  assert.equal(
    net.nearest(net.point(224772, 0.52), 12, false, 56590).edge,
    224772,
  );
  assert.equal(applies(net, -224773)?.[1], 12078341724);
  for (const { path } of sackCorners) {
    const last = path.at(-1)!;
    const { u, q } = diegoFrame(sackPoint(last.u, last.q));
    near(diegoLip(u, -1), q);
  }
  assert.ok(diegoOpening(-24.7, -1) && diegoOpening(23.62, 1));
});

test("Diego · las doce carrocerías leen pintura entera y parcial en las cuatro ruedas, en ambos sentidos", () => {
  const { q, width } = diegoRow.stripes[11];
  for (const [index, s] of cars.entries())
    for (const dir of [-1, 1])
      for (let j = 0; j < 4; j++)
        for (const f of [0, 0.5, 1]) {
          const p = diegoPoint(0, q + (1 - f) * width);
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
          const w = net.contactPlane(car, dir > 0 ? 56589 : -56590, s).patches![
            j
          ];
          near(w.paintShare ?? 0, f);
          near(w.height, 0.001 * f);
          near(patchGrip(w, true), 0.61 - 0.17 * f);
        }
  for (const mark of diegoMarks) {
    const p = diegoPoint(
      (mark.a[0] + mark.b[0]) / 2,
      (mark.a[1] + mark.b[1]) / 2,
    );
    const w: Patch = { height: 0, material: "asphalt" };
    diegoContact(p, p.yaw, w, 0.054);
    near(w.paintShare!, 1);
  }
});

test("Diego · los dos rebajes comparten el perfil de las baldosas y el resto del bordillo retiene la rueda", () => {
  for (const s of [-1, 1]) {
    const lip = diegoLip(0, s);
    for (const d of [0, 0.52, 1.52]) {
      const p = diegoPoint(0, lip + s * d),
        patch: Patch = { height: 0, material: "asphalt" };
      diegoContact(p, p.yaw, patch, 0.2, 0.4, 1.2);
      near(patch.pavingShare!, d ? 1 : 0.5);
      checkRamp(
        patch.height,
        (q) => diegoSlab(0, d + q) * rampEntry(d + q),
        0.4,
        0.2,
        1.2,
      );
      if (d < 1) assert.ok(patch.bank! * s > 0);
      near(patchGrip(patch, true), d ? 0.49 : 0.55);
    }
    const car = vehicle(0, diegoPoint(0, lip - s * 0.84));
    assert.equal(sackCurb(car, diegoWay), undefined);
    const c = vehicle(0, diegoPoint(9, diegoLip(9, s) - s * 0.84));
    assert.ok(sackCurb(c, diegoWay)!.depth > 0.01);
  }
  for (const panel of diegoKerbs) {
    near(panel.nx * panel.tx + panel.nz * panel.tz, 0);
    assert.ok(panel.length > 0 && panel.length < 0.75);
  }
});

test("Diego · 36 turismos fuera del carril, del acceso al patio y de las trayectorias del paso", () => {
  assert.equal(diegoCars.length, 36);
  for (const [j, p] of diegoCars.entries()) {
    const s = cars[p.index];
    for (const a of [-1, 1])
      for (const d of [-1, 1]) {
        const corner = at(s.length * 0.5 * a, s.width * 0.5 * d, p);
        assert.ok(diegoPavement(diegoWay, corner));
        assert.ok(Math.abs(diegoFrame(corner).u) > 3.4);
      }
    for (const other of [...diegoCars.slice(j + 1), ...sackCars])
      assert.ok(hullDistance(p, s, other, cars[other.index]) > 0.5);
  }
  for (let u = -48; u <= 39; u += 0.5)
    for (const dir of [-1, 1]) {
      const p = diegoLane(u, dir);
      for (const [index, s] of cars.entries()) {
        const c = vehicle(index, p);
        assert.ok(!sackCurb(c, diegoWay));
        for (const a of diegoCars)
          if (Math.abs(a.z - p.z) < 10)
            assert.ok(
              hullDistance(bodyCenter(c, s), s, a, cars[a.index]) > 1.2,
            );
      }
    }
});

test("Diego · el peatón espera a quien entra por cualquiera de los lados y vuelve en sentido contrario", () => {
  for (const dir of [1, -1]) {
    const school = new SchoolCrossings(),
      watch = diegoPoint(0, -16);
    const fast = { ...diegoLane(-24 * dir, dir), v: 12 };
    school.tick(0, watch, [], []);
    for (const t of [4, 5, 6]) {
      school.tick(t, watch, [fast], []);
      assert.ok(school.requested.has(diegoNode) && !school.diegoOccupied);
      assert.equal(school.walkers.length, 1);
      near(diegoFrame(school.walkers[0]).q, diegoLip(0, 1) + 0.82);
      near(school.walkers[0].elevation!, diegoSlab(0, 0.82));
    }
    school.tick(7, watch, [], []);
    assert.ok(school.diegoOccupied);
    school.tick(21, watch, [], []);
    near(diegoFrame(school.walkers[0]).q, diegoLip(0, -1) - 0.82);
    school.tick(22, watch, [], []);
    assert.equal(school.walkers.length, 0);
    assert.ok(!school.requested.has(diegoNode));
    school.tick(110, watch, [], []);
    assert.ok(school.diegoOccupied);
    near(diegoFrame(school.walkers[0]).q, diegoLip(0, -1) - 0.82);
  }
});

test("Diego · las dos colas esperan en pendiente con cuatro modelos y arrancan al liberarse el paso", () => {
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 1, wet),
      watch = diegoPoint(0, -16);
    tr.tick(1 / 30, 0, watch);
    for (const dir of [-1, 1]) {
      const edge = dir > 0 ? 56588 : -56591,
        next = dir > 0 ? 56589 : -56590;
      for (const station of [32, 41]) {
        const t = 1 - (station - net.len(next)) / net.len(edge);
        tr.agents.push({
          ...net.point(edge, t, true),
          edge,
          t,
          next,
          slot: tr.agents.length,
          v: 7,
          target: 0.91,
          indicator: 0,
          braking: false,
          wait: 0,
          done: false,
        });
      }
    }
    const queue = tr.agents.slice(),
      dwell = [0, 0, 0, 0];
    for (let j = 0; j < 705; j++) {
      tr.tick(1 / 30, 4 + j / 30, watch);
      if (!tr.school.requested.has(diegoNode)) continue;
      for (const [k, p] of queue.entries()) {
        const s = cars[trafficModel(k)],
          dir = k < 2 ? -1 : 1;
        const margin =
          -dir * diegoFrame(p).u - diegoSetback(dir) - s.length * 0.5;
        assert.ok(margin > 0.74);
        if (p.v < 0.07) dwell[k]++;
        if (k % 2 === 1)
          assert.ok(
            hullDistance(p, s, queue[k - 1], cars[trafficModel(k - 1)]) > 1.24,
          );
      }
    }
    assert.ok(dwell.every((t) => t > 155));
    for (const [k, p] of queue.entries())
      assert.ok(diegoFrame(p).u * (k < 2 ? -1 : 1) > 2);
  }
});

test("Diego · la cubierta recortada coincide con la huella escolar y se conservan todos los tramos del muro", () => {
  const layers = Object.values(net.palmas!.layers).flat();
  for (let i = 1; i < diegoWalls.length; i++)
    assert.ok(
      layers.some(
        ([kind, id, ...coords]) =>
          kind === "wall" &&
          id === 1302953189 &&
          coords.join() === [...diegoWalls[i - 1], ...diegoWalls[i]].join(),
      ),
    );
  const rows: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  );
  const raw = rows.find((p) => p[1] === 461857 && p[2] === 106624)!;
  const shape = Array.from(
    { length: (raw.length - 1) / 2 },
    (_, i) => new T.Vector2(raw[1 + i * 2] / 10, raw[2 + i * 2] / 10),
  );
  const b = new Batch();
  assert.ok(
    diegoRoof(
      b,
      raw,
      T.ShapeUtils.triangulateShape(shape.slice(), []),
      177,
      false,
    ),
  );
  const palette = new Set([0xf9f8ee, 0xb5c6cf, 0xa44b3b, 0xe9ce99, 0x57595a]);
  const color = new T.Color(),
    count = new Set<number>();
  let area = 0;
  for (let j = 0; j < b.xyz.length; j += 9) {
    const [x, y, z, a, Y, c, m, H, n] = b.xyz.slice(j, j + 9);
    const c0 = color.fromArray(b.rgb, j).getHex();
    if (!palette.has(c0)) continue;
    count.add(c0);
    assert.ok(Math.min(y, Y, H) >= 177 && Math.max(y, Y, H) <= 178.12);
    area += Math.abs((a - x) * (n - z) - (c - z) * (m - x)) / 2;
  }
  assert.deepEqual(count, palette);
  near(area, Math.abs(T.ShapeUtils.area(shape)), 1e-5);
  const p = new Batch(),
    scene = new Batch(),
    posts: { x: number; z: number; radius: number }[] = [];
  diegoScene(scene, p, net, () => true, posts, 0x47494c);
  assert.equal(posts.length, 5);
  for (const mesh of [b, p, scene]) {
    assert.ok(mesh.xyz.length > 400 && mesh.xyz.every(Number.isFinite));
    assert.equal(mesh.xyz.length, mesh.rgb.length);
  }
});

test("Diego · la preparación en vacío incluye la prenda sin dibujar un peatón invisible en los faros", () => {
  const person = new Pedestrian(0);
  const torso = person.mesh.children[0] as T.Mesh;
  person.prepare(true);
  person.standby();
  assert.ok(person.mesh.visible && torso.visible);
  assert.equal(person.mesh.count, 1);
  assert.ok(person.mesh.instanceColor && person.mesh.position.y < -1000);
  assert.equal(torso.geometry.drawRange.count, 3);
  person.prepare(false);
  assert.ok(!person.mesh.visible && !torso.visible && !person.mesh.count);
  person.prepare(true);
  person.standby();
  assert.equal(torso.frustumCulled, false);
  person.move(diegoPoint(0, 0), 172, 5);
  assert.ok(person.mesh.count > 0 && torso.visible && !torso.frustumCulled);
  person.prepare(false);
  assert.ok(torso.visible && torso.frustumCulled);
  assert.equal(torso.geometry.drawRange.count, Infinity);
  person.standby();
  assert.ok(!person.mesh.visible && !torso.visible);
  assert.equal(person.mesh.count, 0);
});
