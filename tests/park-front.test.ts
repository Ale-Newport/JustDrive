import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net } from "./network-fixture.ts";
import { width } from "../core/network.ts";
import { parkApron } from "../apps/web/hoya.ts";
import { Batch } from "../apps/web/world.ts";
import { buildPark, parkBands, parkTerrain } from "../apps/web/parque.ts";
import { homeMask, bindHomePanel } from "../apps/web/home-mask.ts";
import { frame, at } from "../core/light-frame.ts";
import {
  parkAccess,
  homeSite,
  homeArea,
  homeStrokes,
  homeDrains,
  drainContact,
  homeKerb,
  droppedLip,
  homeLength,
  eastLip,
  westLip,
} from "../core/home.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { curbContact, hoyaBay, offset } from "../core/parking.ts";
import survey from "../core/park-plaza.json";
import crossing from "../core/hoya-crossing.json";

function close(a: number, b: number, tolerance = 1e-8) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} frente a ${b}`);
}
const pt = (u: number, q: number) => at(u, q, homeSite);
test("La malla de Juan Pablo II sube por ambas gradas y por el paso central", () => {
  const b = new Batch();
  buildPark(b, net, homeSite, true);
  const model = b.mesh();
  const ray = new T.Raycaster();
  const height = (u: number, q: number) => {
    const { x, z } = pt(u, q);
    ray.set(new T.Vector3(x, 207, z), new T.Vector3(0, -1, 0));
    const hits = ray.intersectObject(model, false);
    assert.ok(hits.length, `Sin suelo a ${u}, ${q}`);
    return hits[0].point.y;
  };
  const [base, top] = survey.levels;
  for (const [side, q] of [24, 36].entries()) {
    const borders = parkBands[side];
    assert.equal(borders.length, 10);
    for (const [i, t] of survey.stations[side].entries()) {
      assert.ok(t > borders[i] && t < borders[i + 1]);
      close(height(t, q), base + ((i + 1) * (top - base)) / 9, 1e-4);
    }
  }
  const a = parkBands[0][0],
    z = parkBands[0][9];
  for (let i = 0; i < 18; i++)
    close(
      height(a + ((i + 0.5) * (z - a)) / 18, 30.6),
      base + ((i + 1) * (top - base)) / 18,
      1e-4,
    );
  close(height(a - 0.19, 30.6), base, 1e-4);
  close(height(z + 0.06, 30.6), top, 1e-4);
  for (const q of [...survey.lozenges, survey.shaded])
    close(height(171.72, q), top + 0.0196, 0.003);
  model.geometry.dispose();
  model.material.dispose();
});
test("El recorte de terreno queda bajo la grada y respeta calzada y aceras", () => {
  for (let u = 0; u <= 220; u += 0.5)
    for (const q of [-9, -5, 0, 5, 9]) {
      const { x, z } = pt(u, q);
      assert.equal(parkTerrain(x, z, 178), 178);
    }
  for (const u of [155, 157, 160, 163, 165, 168])
    for (const q of [21.5, 31, 40]) {
      const { x, z } = pt(u, q);
      const y = net.height(x, z);
      assert.ok(parkTerrain(x, z, y) <= y);
      assert.ok(
        parkTerrain(x, z, y) < 170.5 + (Math.max(0, u - 160.6) * 4) / 7.42,
      );
    }
});
test("El atlas local contiene cada trazo de Hoya y cada imbornal en su canal", () => {
  const maps = [11200, 11360].map((z) => homeMask(z, 160));
  function read(map: T.DataTexture, u: number, q: number, channel: number) {
    const { width, height, data } = map.image;
    const origin = map.userData.bounds.x;
    const x = Math.floor((u - origin) * 22),
      y = Math.floor((q + 6.5) * 22);
    assert.ok(x >= 0 && x < width && y >= 0 && y < height);
    return data![(x + y * width) * 2 + channel];
  }
  assert.equal(homeStrokes.length, 264);
  assert.equal(homeDrains.length, 18);
  for (const [channel, marks] of [homeStrokes, homeDrains].entries()) {
    for (const {
      a: [u, q],
      b: [v, r],
    } of marks) {
      const U = (u + v) / 2,
        Q = (q + r) / 2;
      const p = pt(U, Q);
      const map = maps[p.z < 11360 ? 0 : 1];
      assert.ok(read(map, U, Q, channel) > 90, `Píxel vacío en ${U},${Q}`);
      assert.equal(read(map, U, Q, 1 - channel), 0);
      if (!channel) assert.ok(homeArea(p, p.yaw, 0.21) > 0);
    }
  }
  for (let u = 53; u < 59; u += 0.033)
    for (let q = -5.7; q < 5.7; q += 0.06)
      for (let c = 0; c <= 1; c++)
        assert.equal(read(maps[0], u, q, c), read(maps[1], u, q, c));
  for (const map of maps) {
    assert.ok(map.image.width <= 4096);
    assert.equal(map.format, T.RGFormat);
    map.dispose();
  }
});
test("Las coordenadas se calculan sobre el panel ya ajustado a sus dos bordillos", () => {
  const b = new Batch();
  const v = (u: number, q: number): [number, number, number] => {
    const p = pt(u, q);
    return [p.x, net.height(p.x, p.z), p.z];
  };
  b.quad(
    v(201, -eastLip(201)),
    v(204, -eastLip(204)),
    v(204, westLip(204)),
    v(201, westLip(201)),
    0x343b40,
  );
  bindHomePanel(b, 0, 11360, 160);
  const mesh = b.mesh();
  const attr = mesh.geometry.getAttribute("pavingType");
  assert.equal(attr.count, 6);
  for (let i = 0; i < 6; i++) {
    const { u, q } = frame({ x: b.xyz[3 * i], z: b.xyz[3 * i + 2] }, homeSite);
    assert.equal(attr.getX(i), -5);
    close(attr.getY(i), u, 0.00002);
    close(attr.getZ(i), q, 0.00002);
  }
  let disposed = 0;
  b.paint!.addEventListener("dispose", () => disposed++);
  mesh.material.dispose();
  mesh.geometry.dispose();
  assert.equal(disposed, 1);
});
test("La huella gira y se alarga al pisar las juntas de las 18 rejillas", () => {
  for (const {
    a: [u, q],
    b: [v],
  } of homeDrains) {
    const patchAt = (x: number, y: number, steer = 0, scale = 1, dir = 0) => {
      const patch: Patch = { material: "asphalt", height: 0 };
      drainContact(pt(x, y), homeSite.yaw + dir, patch, 0.2, steer, scale);
      return patch;
    };
    const middle = patchAt(u + 0.32, q);
    close(middle.rise!, -0.008);
    close(middle.height, -0.008);
    close(middle.grade!, 0);
    close(middle.bank!, 0);
    close(patchGrip(middle, false), 0.77);
    close(patchGrip(middle, true), 0.36);
    close(patchGrip({ ...middle, rain: 0.5 }, true), 0.565);
    assert.equal(patchAt(u - 0.35, q).drainShare, undefined);
    assert.equal(patchAt(u + 0.32, q + 0.29).drainShare, undefined);
    close(patchAt(u + 0.32, q + 0.17).drainShare!, 0.5);
    close(patchAt(u + 0.05, q, Math.PI / 2).drainShare!, 0.75);
    for (const scale of [0.7, 1, 1.3]) {
      close(
        patchAt(u + 0.04, q, 0, scale).drainShare!,
        0.5 + 0.04 / (0.14 * scale),
      );
      for (const steer of [-0.61, 0, 0.61]) {
        const a = patchAt(u, q, steer, scale);
        const b = patchAt(u, q, steer, scale, Math.PI);
        close(a.drainShare!, 0.5);
        close(a.grade!, -b.grade!);
        close(patchGrip(a, true), (0.61 + 0.36) * 0.5);
        assert.ok(a.grade! < 0 && patchAt(v, q, steer, scale).grade! > 0);
      }
    }
  }
});
test("La suspensión recibe la depresión solo en la rueda que pasa por el imbornal", () => {
  const bay = hoyaBay(net)!;
  for (const {
    a: [u, q],
  } of homeDrains)
    for (const [i, s] of cars.entries()) {
      const j = q > 0 ? 1 : 0;
      const centre = pt(u + 0.32, q);
      // Line up with the local taper so the rear wheel also clears the kerb.
      const lip = q > 0 ? westLip : eastLip;
      centre.yaw += Math.atan2(
        Math.sign(q) * (lip(u + 0.32) - lip(u + 0.32 - s.base)),
        s.base,
      );
      const c = vehicle(
        i,
        offset(centre, -(1 - s.staticFront) * s.base, (0.5 - j) * s.track),
      );
      const plane = net.contactPlane(c, -bay.edge, s);
      const patches = plane.patches!;
      assert.equal(patches.filter((p) => p.drainShare).length, 1);
      close(patches[j].drainShare!, 1);
      close(patches[j].rise!, -0.008);
      assert.equal(curbContact(c, bay), undefined);
    }
});
test("Los flancos del paso enlazan con el acceso oriental y con el bordillo occidental", () => {
  const bay = hoyaBay(net)!;
  for (const side of [-1, 1]) {
    close(homeKerb(crossing.fromU - 0.5, side), 0.082);
    close(homeKerb(crossing.toU + 0.5, side), side < 0 ? 0 : 0.082);
    close(homeKerb(208, side), 0.02);
    close(homeKerb(204, side), 0.144);
    close(homeKerb(homeLength - 1, side), side < 0 ? 0 : 0.144);
    const spec = cars[0];
    const c = vehicle(
      0,
      pt(
        212 - (1 - spec.staticFront) * spec.base,
        side * (5.33 - spec.track / 2 - 0.025),
      ),
    );
    assert.equal(!!curbContact(c, bay), side > 0);
    const patch: Patch = { height: 0, material: "asphalt" };
    droppedLip(pt(211, side * 5.61), homeSite.yaw, patch);
    assert.equal(patch.material, side > 0 ? "paving" : "asphalt");
    assert.equal(!!patch.pavingShare, side > 0);
  }
});

test("La barra de detención conserva el contacto aunque cambie la vía asociada en la entrada", () => {
  const edge = net.nearest(pt(homeLength, -1.56), 8).edge;
  const bay = hoyaBay(net)!;
  assert.equal(net.way(edge)[0], parkAccess);
  const next = net.nearest(pt(homeLength + 5, -1.56), 8).edge;
  assert.equal(net.way(next)[0], 32196776);
  const [from, to] = crossing.bars[1];
  for (const [i, spec] of cars.entries()) {
    for (const dir of [-1, 1]) {
      const contact = pt((from + to) / 2, -1.56);
      contact.yaw += dir < 0 ? Math.PI : 0;
      const c = vehicle(
        i,
        offset(contact, -(1 - spec.staticFront) * spec.base, spec.track * 0.5),
      );
      for (const e of [edge, -edge, bay.edge, -next]) {
        const ground = net.contactPlane(c, e, spec);
        const patch = ground.patches![0];
        assert.equal(patch.material, "paint");
        close(patch.paintShare!, 1);
        close(patchGrip(patch, true), 0.44);
      }
    }
    for (let k = 0; k < 20; k++) {
      const point = net.point(edge, (k + 0.5) / 20);
      assert.equal(curbContact(vehicle(i, point), bay), undefined);
    }
  }
});

test("El firme del acceso termina al alcanzar la calzada y deja la barra libre", () => {
  const b = new Batch();
  const edge = net.nearest(pt(homeLength, -1.56), 8).edge;
  const near = net.point(edge, 0);
  parkApron(
    b,
    net,
    (u, q, h) => {
      const { x, z } = offset(near, u, q);
      return [x, net.height(x, z) + h, z];
    },
    width(net.way(edge)) / 2,
    0x343b40,
  );
  assert.ok(b.xyz.every(Number.isFinite));
  for (let k = 0; k < b.xyz.length; k += 3) {
    const { q } = frame({ x: b.xyz[k], z: b.xyz[k + 2] }, homeSite);
    assert.ok(q <= -5.329);
  }
  const mesh = b.mesh();
  for (let k = 1; k < 24; k++) {
    const p = net.point(edge, (0.46 * k) / 24);
    const ray = new T.Raycaster(
      new T.Vector3(p.x, 220, p.z),
      new T.Vector3(0, -1, 0),
    );
    const hits = ray.intersectObject(mesh);
    assert.ok(hits.length > 0);
    close(hits[0].point.y, net.height(p.x, p.z), 0.075);
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
});
