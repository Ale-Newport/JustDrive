import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net } from "./network-fixture.ts";
import survey from "../core/central-walk.json";
import {
  at,
  central,
  frame,
  signalMarks,
  centralAxis,
  centralLip,
  barHalf,
  signalArea,
} from "../core/lights.ts";
import {
  centralDrains,
  centralStrokes,
  centralBlue,
  drainContact,
  homeSite,
  homeArea,
  signalLevel,
  signalRamp,
  signalKerb,
  signalEntries,
  signalAccess,
} from "../core/home.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { centralCurb, offset } from "../core/parking.ts";
import { Batch } from "../apps/web/world.ts";
import { signalWalk, parkApron } from "../apps/web/hoya.ts";
import { signalPlaza } from "../apps/web/signal-plaza.ts";
import { privateFrontage } from "../apps/web/hoya-private.ts";
import { homeMask } from "../apps/web/home-mask.ts";
import { width } from "../core/network.ts";
function near(actual: number, wanted: number, e = 0.000001) {
  assert.ok(Math.abs(actual - wanted) < e, `${actual} frente a ${wanted}`);
}
const bare = (): Patch => ({ material: "asphalt", height: 0 });
test("Cada cambio de tangente de la calle conserva el punto importado y sus dos aceras", () => {
  for (let i = 20016; i <= 20020; i++) {
    const segment = net.segment(i);
    for (const point of [segment.a, segment.b, net.point(i, 0.5)]) {
      const { u, q } = frame(point);
      near(centralAxis(u), q, 0.000002);
      near(centralLip(u, 1) - q, 5.33, 0.000002);
      near(centralLip(u, -1) + q, 5.33, 0.000002);
    }
  }
  for (const u of signalEntries) {
    near(signalKerb(u, -1), 0);
    near(signalKerb(u, 1), 0.144);
    near(signalKerb(u + 3.2, -1), 0.144);
    for (const [i, spec] of cars.entries()) {
      const pose = at(u, centralAxis(u) - 5.33 + spec.track / 2);
      assert.equal(centralCurb(vehicle(i, pose)), undefined);
    }
  }
  for (const u of [-149, -66, -27, 22, 30]) {
    for (const side of [-1, 1]) {
      const car = vehicle(
        0,
        at(u, side * (centralLip(u, side) - cars[0].track * 0.5)),
      );
      const hit = centralCurb(car);
      assert.ok(hit && hit.depth > 0);
      assert.ok(hit.nx * side > 0.95);
    }
  }
});
test("Quince marcas observadas y cinco estimadas ocupan la huella de cada neumático", () => {
  assert.deepEqual(
    survey.dots.map((row) => row.filter((v) => v.seen).length),
    [10, 5],
  );
  assert.equal(survey.dashes.length, 37);
  assert.equal(survey.dashes.filter((v) => v.seen).length, 23);
  near(barHalf(central, 1), 0.245);
  near(barHalf(central, -1), 0.23);
  const marks = signalMarks(central).slice(0, 20);
  for (const [j, m] of marks.entries()) {
    const u = (m.lo + m.hi) / 2,
      q = (m.left + m.right) / 2;
    const point = at(u, q);
    for (const yaw of [point.yaw, point.yaw + 0.58, point.yaw + Math.PI]) {
      near(signalArea(central, point, yaw, 0.21), 1);
      near(homeArea(point, yaw, 0.21), 1);
      const side = at(u, m.left);
      near(homeArea(side, yaw, 0.21), 0.5);
      if (j % 10 < 9)
        near(
          homeArea(at(u, (m.right + marks[j + 1].left) * 0.5), yaw, 0.21),
          0,
        );
    }
  }
  for (const m of centralBlue) {
    const p = at((m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2, homeSite);
    for (const spec of cars) {
      const c = offset(p, -(1 - spec.staticFront) * spec.base, -spec.track / 2);
      const patch = net.contactPlane(c, 20018, spec).patches![1];
      assert.equal(patch.material, "paint");
      near(patch.paintShare!, 1);
      near(patchGrip(patch, true), 0.44);
    }
  }
});
test("El atlas tiene los 129 trazos blancos, tres fondos azules y trece rejillas en sus sectores", () => {
  const masks = [11040, 11200].map((z) => homeMask(z, 160));
  function read(map: T.DataTexture, u: number, q: number, ch: number) {
    const { width: w, height: h, data } = map.image;
    const x = Math.floor((u - map.userData.bounds.x) * 22),
      y = Math.floor((q + 6.5) * 22);
    assert.ok(x >= 0 && x < w && y >= 0 && y < h);
    return data![2 * (x + y * w) + ch];
  }
  assert.deepEqual(
    [centralStrokes.length, centralBlue.length, centralDrains.length],
    [129, 3, 13],
  );
  for (const [ch, marks] of [
    centralStrokes,
    [...centralDrains, ...centralBlue],
  ].entries()) {
    for (const { a, b } of marks) {
      const u = (a[0] + b[0]) / 2,
        q = (a[1] + b[1]) / 2;
      const p = at(u, q, homeSite);
      const map = masks[Number(p.z >= 11200)];
      assert.ok(read(map, u, q, ch) > 90, `Píxel vacío en ${u}, ${q}`);
      const patch = bare();
      drainContact(p, p.yaw, patch);
      if (centralDrains.some((d) => d.a === a)) {
        near(patch.drainShare!, 1);
        near(patch.rise!, -0.008);
        near(homeArea(p, p.yaw, 0.21), 0);
        near(patchGrip(patch, true), 0.36);
      } else {
        assert.equal(patch.drainShare, undefined);
        assert.ok(homeArea(p, p.yaw, 0.21) > 0);
      }
    }
  }
  for (let u = -109; u < -104; u += 0.041)
    for (let q = -5.85; q < 5.85; q += 0.06)
      for (const ch of [0, 1])
        assert.equal(read(masks[0], u, q, ch), read(masks[1], u, q, ch));
  for (const map of masks) {
    assert.ok(map.image.width <= 4096);
    map.dispose();
  }
});
test("La rampa del semáforo ofrece apoyo parcial, pendiente transversal y agarre por carga y giro", () => {
  for (const side of [-1, 1]) {
    const pt = (d: number) => at(1.15, side * (centralLip(1.15, side) + d));
    function support(d: number, yaw = 0, steer = 0, scale = 1) {
      const patch = bare();
      signalRamp(pt(d), central.yaw + yaw, patch, 0.2, steer, scale);
      return patch;
    }
    const half = support(0);
    near(half.pavingShare!, 0.5);
    near(patchGrip(half, true), 0.55);
    near(patchGrip(half, false), 0.895);
    assert.ok(half.bank! * side > 0.038);
    near(support(0.61).rise!, 0.02);
    const slope = support(2.3);
    near(slope.rise!, signalLevel(1.15, 2.3, 0.124), 0.001);
    near(side * slope.bank!, 0.034, 0.001);
    near(support(2.3, Math.PI / 2).grade!, slope.bank!);
    near(support(2.3, Math.PI).bank!, -slope.bank!);
    near(
      support(-0.04, 0.61).pavingShare!,
      support(-0.04, 0, 0.61).pavingShare!,
    );
    assert.ok(
      support(-0.04, 0, 1.19, 1.25).pavingShare! >
        support(-0.04, 0, 1.19, 0.76).pavingShare!,
    );
    assert.deepEqual(support(-0.41), bare());
    near(signalKerb(-1.8, side), 0.082);
    near(signalKerb(4.1, side), 0.082);
    for (const [i, spec] of cars.entries()) {
      const wheel = pt(0.42);
      const car = vehicle(
        i,
        offset(
          wheel,
          -(1 - spec.staticFront) * spec.base,
          (-side * spec.track) / 2,
        ),
      );
      const patch = net.contactPlane(car, 20019, spec).patches![
        side > 0 ? 1 : 0
      ];
      near(patch.rise!, 0.02);
      near(patch.pavingShare!, 1);
      assert.equal(patch.material, "paving");
    }
  }
});
test("La plaza conserva coordenadas locales en ambas diagonales y el itinerario táctil sube con la acera", () => {
  const b = new Batch(),
    props = new Batch();
  signalPlaza(b, props, net, central);
  const f = (u: number, q: number, h: number): [number, number, number] => {
    const p = at(u, q);
    return [p.x, h, p.z];
  };
  for (const side of [-1, 1]) signalWalk(b, f, -4, 6, 5.33 * side, 0);
  assert.ok([...b.xyz, ...props.xyz].every(Number.isFinite));
  const mesh = b.mesh(),
    uv = mesh.geometry.getAttribute("pavingType");
  const count = new Map<number, number>();
  for (let i = 0; i < uv.count; i++) {
    const id = uv.getX(i);
    if (![-7, -8, -3].includes(id)) continue;
    count.set(id, (count.get(id) ?? 0) + 1);
    const { u, q } = frame({ x: b.xyz[i * 3], z: b.xyz[i * 3 + 2] });
    near(uv.getY(i), u, 0.00001);
    near(uv.getZ(i), id === -7 ? q : Math.abs(q) - 5.33, 0.00001);
    if (id === -3) near(b.xyz[i * 3 + 1], 0.02);
    if (id === -8) near(b.xyz[i * 3 + 1], uv.getZ(i) > 2 ? 0.123 : 0.02);
  }
  assert.ok(count.get(-7)! > 2400);
  assert.equal(count.get(-8), 12);
  assert.equal(count.get(-3), 36);
  mesh.geometry.dispose();
  mesh.material.dispose();
});
test("Los dos accesos asfaltados respetan el límite del carril y la calle privada queda fuera del grafo", () => {
  const edge = 221937;
  assert.equal(net.way(edge)[0], signalAccess);
  const start = net.point(edge, 0);
  const b = new Batch();
  parkApron(
    b,
    net,
    (u, q, h) => {
      const p = offset(start, u, q);
      return [p.x, net.height(p.x, p.z) + h, p.z];
    },
    width(net.way(edge)) / 2,
    0x47494c,
    true,
  );
  privateFrontage(b, net, () => true, 0x47494c);
  assert.ok(b.xyz.every(Number.isFinite));
  for (let i = 0; i < b.xyz.length; i += 3) {
    const { u, q } = frame({ x: b.xyz[i], z: b.xyz[i + 2] });
    assert.ok(q < -centralLip(u, -1) + 0.01);
  }
  const mesh = b.mesh();
  for (const u of signalEntries)
    for (const q of [-6.6, -8.5, -9.6]) {
      const p = at(u, q);
      const ray = new T.Raycaster(
        new T.Vector3(p.x, 220, p.z),
        new T.Vector3(0, -1, 0),
      );
      const hits = ray.intersectObject(mesh);
      assert.ok(hits.length > 0);
      near(hits[0].point.y, net.height(p.x, p.z), 0.14);
    }
  assert.equal(net.nearest(at(-47.5, -26), 6).edge, 0);
  mesh.geometry.dispose();
  mesh.material.dispose();
});
