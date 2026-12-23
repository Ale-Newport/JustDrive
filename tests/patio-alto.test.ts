import test from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { angle, distance, nameOf } from "../core/network.ts";
import {
  sackWay,
  sackLane,
  sackPoint,
  sackFrame,
  sackKerbs,
  sackCorners,
  sackLip,
  sackCars,
  sackPavement,
  discShare,
  covers,
  coverContact,
} from "../core/fondo-saco.ts";
import { approach, venues } from "../core/venues.ts";
import { at } from "../core/light-frame.ts";
import { sackCurb } from "../core/parking.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { hullDistance, bodyCenter, type Trunk } from "../core/contact.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import survey from "../core/patio-alto.json";
import { sportsHall } from "../apps/web/patio-alto.ts";
import { serviceScene } from "../apps/web/fondo-saco.ts";
import { Batch } from "../apps/web/world.ts";
const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);

test("Hoya · los dos campos de baloncesto, la pista y el pabellón conservan las aristas compartidas", () => {
  const layers = Object.values(net.palmas!.layers).flat();
  for (const [id, path] of Object.entries(survey.paths))
    assert.deepEqual(
      layers.find((p) => p[1] === Number(id))?.slice(2),
      path.flat(),
    );
  const { 1303693447: green, 1303693448: a, 1303693449: b } = survey.paths;
  assert.deepEqual([a[0], a[3], b[2]], [green[0], green[6], green[5]]);
  assert.deepEqual([a[2], a[3]], [b[0], b[3]]);
  const rows: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  );
  assert.deepEqual(rows.filter(sportsHall), [survey.hall]);
  assert.deepEqual(
    [b[1], b[2]],
    [survey.hall.slice(1, 3), survey.hall.slice(-2)],
  );
});
test("Hoya · las 22 posiciones de pintura exigen dos vuelos y se conservan los huecos de la escalera y de las tapas", () => {
  const positions = survey.lines.concat(survey.rows.flat());
  assert.equal(positions.length, 22);
  for (const [i, x] of positions.entries()) {
    const hits = survey.views
      .map((v) => [...v.lines, ...v.rows.flat()][i]?.[0])
      .filter((t) => t !== undefined)
      .sort((a, b) => a - b);
    assert.ok(hits.length >= 2);
    near(x, hits.length === 3 ? hits[1] : (hits[0] + hits[1]) / 2, 0.0011);
  }
  assert.deepEqual(
    survey.road.map((p) => p.bands.filter(Boolean).length),
    [8, 16, 13],
  );
  assert.equal(survey.bands.filter(Boolean).length, 14);
  assert.deepEqual(survey.road[2].lids, [null, null]);
  for (const [i, [x, z, r]] of covers.entries())
    for (const view of survey.road.slice(0, 2)) {
      const row = view.lids[i]!;
      near(x, row[0], 0.03);
      near(z, row[1], 0.01);
      near(r, row[2], 0.014);
    }
});
test("Hoya · el grafo mantiene sus tres nodos y ambos sentidos comparten el pasillo donde faltan carriles", () => {
  const line = [
    net.segment(56610).a,
    net.segment(56610).b,
    net.segment(56611).b,
  ];
  assert.deepEqual(
    line.map((p) => [Math.round(p.x * 10), Math.round(p.z * 10)]),
    survey.spine,
  );
  for (const [j, sign] of [1, -1].entries()) {
    const start = approach(net, venues[62 + j].name)!;
    assert.equal(start.edge, 56610 * sign);
    assert.equal(net.way(start.edge)[1], "");
    assert.match(nameOf(net.way(start.edge)), /Vía de servicio/);
    near(
      sackFrame(net.point(start.edge, start.t, true)).u,
      j ? 6.7 : 63,
      0.001,
    );
    for (let k = 0; k <= 80; k++) {
      const a = net.point(56610, k / 80, true),
        b = net.point(-56610, 1 - k / 80, true);
      near(distance(a, b), 0);
      near(Math.abs(angle(a.yaw - b.yaw)), Math.PI);
    }
  }
  for (const { side, path, last } of sackCorners) {
    const i = side < 0 ? 56589 : 56588;
    const { a, yaw } = net.segment(i);
    const p = at(side < 0 ? 3 : 24, -5.22, { ...a, yaw });
    near(distance(p, sackPoint(last.u, last.q)), 0);
    for (const t of path.slice(1, -1)) {
      assert.ok(sackPavement(sackWay, sackPoint(t.u, t.q - side * 0.04)));
      assert.ok(!sackPavement(sackWay, sackPoint(t.u, t.q + side * 0.04)));
    }
  }
});
test("Hoya · el área del disco al girar y variar la carga coincide con una integración independiente", () => {
  for (const [, , r] of covers)
    for (const yaw of [-1.34, 0.04, 0.79, Math.PI])
      for (const scale of [0.41, 1, 1.42]) {
        const width = 0.211,
          l = 0.7 * scale * width,
          n = 320;
        const x = 0.211,
          z = -0.075;
        let hits = 0;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const u = ((i + 0.5) / n - 0.5) * l,
              q = ((j + 0.5) / n - 0.5) * width;
            const a = x + Math.cos(yaw) * u - Math.sin(yaw) * q;
            const b = z + Math.sin(yaw) * u + Math.cos(yaw) * q;
            if (a * a + b * b <= r * r) hits++;
          }
        const f = discShare(x, z, yaw, width, scale, r);
        near(f, hits / (n * n), 0.0004);
        near(f, discShare(-x, -z, yaw + Math.PI, width, scale, r));
        near(discShare(0, 0, yaw, width, scale, r), 1);
        near(discShare(0.5, 0, yaw, width, scale, r), 0);
      }
});
test("Hoya · las cuatro ruedas distinguen el centro y el borde de cada tapa al pasar en ambas direcciones", () => {
  for (const [u, q, r] of covers)
    for (const [index, s] of cars.entries())
      for (const sign of [-1, 1]) {
        const p = sackPoint(u, q);
        if (sign < 0) p.yaw += Math.PI;
        for (let j = 0; j < 4; j++) {
          const c = vehicle(
            index,
            at(
              (s.staticFront - Number(j < 2)) * s.base,
              ((j % 2 ? -1 : 1) * s.track) / 2,
              p,
            ),
          );
          const plane = net.contactPlane(c, sign * 56611, s);
          const w = plane.patches![j];
          near(w.drainShare!, 1);
          near(w.height, -0.008);
          near(patchGrip(w, true), 0.36);
          assert.equal(plane.patches!.filter((t) => t.drainShare).length, 1);
        }
        const w: Patch = { height: 0, material: "asphalt" };
        coverContact(sackPoint(u + r, q), p.yaw, w, s.tread, 0.31, 1.17);
        assert.ok(w.drainShare! > 0.31 && w.drainShare! < 0.51);
        assert.ok(w.grade! * sign > 0);
        near(w.height, -0.008 * w.drainShare!);
        assert.ok(patchGrip(w, true) > 0.36 && patchGrip(w, true) < 0.61);
      }
});
test("Hoya · cada uno de los 26 coches cabe en el pavimento y las doce carrocerías pueden pasar", () => {
  assert.equal(sackCars.length, 26);
  for (const [i, t] of sackCars.entries()) {
    const s = cars[t.index];
    for (const a of [-1, 1])
      for (const d of [-1, 1])
        assert.ok(
          sackPavement(sackWay, at(s.length * 0.5 * a, s.width * 0.5 * d, t)),
        );
    for (const other of sackCars.slice(i + 1))
      assert.ok(hullDistance(t, s, other, cars[other.index]) > 0.15);
  }
  for (let u = 0; u <= 72; u += 0.5)
    for (const dir of [-1, 1])
      for (const [i, s] of cars.entries()) {
        const p = sackLane(u, dir);
        assert.equal(sackCurb(vehicle(i, p), sackWay), undefined);
        const b = bodyCenter(p, s);
        for (const t of sackCars)
          assert.ok(hullDistance(b, s, t, cars[t.index]) > 0.12);
      }
});
test("Hoya · el bordillo alto, la explanada y la conexión peatonal mantienen sus límites", () => {
  assert.ok(sackPavement(sackWay, sackPoint(-6, 10.8)));
  assert.ok(!sackPavement(sackWay, sackPoint(-6, 12.2)));
  for (const s of [-1, 1]) {
    const q = sackLip(35, s);
    const c = vehicle(0, sackPoint(35, q - s * 0.84));
    const hit = sackCurb(c, sackWay)!;
    assert.ok(hit.depth > 0.02 && hit.depth < 0.12 && hit.nz * s < -0.95);
  }
  const b = new Batch(),
    p = new Batch(),
    posts: Trunk[] = [];
  serviceScene(b, p, net, () => true, posts, 0x444444);
  assert.equal(posts.length, 3);
  for (const batch of [b, p]) {
    assert.ok(batch.xyz.length > 4000 && batch.xyz.every(Number.isFinite));
    assert.equal(batch.xyz.length, batch.rgb.length);
  }
  for (const k of sackKerbs) {
    near(k.tx * k.nx + k.tz * k.nz, 0);
    assert.ok(k.length > 0 && k.length < 1.1);
  }
});
