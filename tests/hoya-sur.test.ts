import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, Raycaster, Vector3 } from "three";
import { Batch } from "../apps/web/world.ts";
import plan from "../core/hoya-sur.json";
import { buildSouth, southBuilding } from "../apps/web/hoya-sur.ts";
import { ContactShade } from "../apps/web/contact-shade.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { busBody } from "../core/transit.ts";
import { approach } from "../core/venues.ts";
import { net, binary } from "./network-fixture.ts";

test("En Los Tarahales se conservan seis huellas, la pista y el acceso desde Hoya", () => {
  const rows = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_11")),
  ) as number[][];
  assert.equal(rows.filter(southBuilding).length, 6);
  for (const { ring } of [
    ...plan.homes,
    plan.hall,
    plan.annex,
    plan.school[0],
  ]) {
    assert.ok(southBuilding(ring));
    const changed = ring.slice();
    changed[4] += 1;
    assert.ok(!southBuilding(changed));
  }
  assert.deepEqual(
    plan.school.map((r) => r.ring[0] / 31),
    [1, 2, 2, 2, 4, 3],
  );
  assert.equal(
    plan.school.reduce((n, r) => n + r.dots.length / 2, 0),
    170,
  );
  const pitch = Object.values(net.palmas!.layers)
    .flat()
    .find((r) => r[0] === "pitch" && r[1] === plan.court.id);
  assert.deepEqual(pitch?.slice(2), plan.court.ring.slice(1));
  const start = approach(
    net,
    "Hoya del Enamorado · Frente al IES Los Tarahales",
  )!;
  assert.ok(start.edge === 20021 && Math.abs(start.t - 0.71) < 0.001);
});
test("Las dos filas de diez bandas y las tres cumbreras sobresalen de las cubiertas sin triángulos degenerados", () => {
  for (const debug of [false, true]) {
    const b = new Batch();
    buildSouth(b, net, debug);
    assert.ok(b.xyz.every(Number.isFinite));
    assert.ok(b.xyz.length === b.rgb.length && b.xyz.length < 19000 * 9);
    const count = (hex: number) => {
      const { r, g, b: blue } = b.color.setHex(hex);
      let n = 0;
      for (let i = 0; i < b.rgb.length; i += 9)
        if (r === b.rgb[i] && g === b.rgb[i + 1] && blue === b.rgb[i + 2]) n++;
      return n;
    };
    assert.equal(plan.lights.length, 10);
    assert.equal(count(0xd1e4df), 40);
    assert.equal(count(0xc1cfcd), 340);
    assert.equal(count(0xc36142), 12);
    for (let i = 0; i < b.xyz.length; i += 9) {
      const [a, c, d] = [i, i + 3, i + 6].map((k) =>
        new Vector3().fromArray(b.xyz, k),
      );
      assert.ok(c.sub(a).cross(d.sub(a)).length() > 1e-6);
    }
    const mesh = b.mesh();
    const roof = (x: number, z: number) => {
      const ray = new Raycaster(new Vector3(x, 225, z), new Vector3(0, -1, 0));
      return ray.intersectObject(mesh)[0]?.point.y;
    };
    for (const { ring, ridge } of plan.homes) {
      const yaw = Math.atan2(ring[4] - ring[2], ring[3] - ring[1]);
      const at = (d: number) =>
        roof(
          ring[1] / 10 + 4 * Math.cos(yaw) - d * Math.sin(yaw),
          ring[2] / 10 + 4 * Math.sin(yaw) + d * Math.cos(yaw),
        );
      assert.ok(at(ridge) > at(1) + 1.2 && at(ridge) > at(12) + 1.2);
    }
    for (let j = 0; j <= 60; j++) {
      const { x, z } = net.point(209387, j / 60, true);
      assert.equal(roof(x, z), undefined);
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});
test("La sombra de apoyo sigue la rasante bajo todas las carrocerías con balanceo, cabeceo, desnivel y cambios de nivel", () => {
  for (const edge of [20021, 20022, 7892, 64211])
    for (const body of [...cars, busBody]) {
      const p = net.point(edge, 0.5, true),
        group = new Group(),
        shade = new ContactShade(body, body === cars[1]);
      group.position.set(p.x, net.roadHeight(p, edge) + 0.24, p.z);
      group.rotation.set(0.16, -p.yaw - Math.PI / 2, -0.12, "YXZ");
      group.scale.set(body.width / 1.8, 1.3, body.length / 4.27);
      group.add(shade);
      shade.project(net, p, edge, vehicle(1, p).tyres);
      group.updateMatrixWorld(true);
      const a = shade.geometry.getAttribute("position");
      for (let i = 0; i < a.count; i++) {
        const v = new Vector3()
          .fromBufferAttribute(a, i)
          .applyMatrix4(shade.matrixWorld);
        const y = net.roadHeight(v, edge) + net.liftAt(v, edge);
        assert.ok(
          Math.abs(v.y - y - (body === cars[1] ? 0.008 : 0.048)) < 0.00001,
        );
      }
      shade.geometry.dispose();
      shade.material.dispose();
    }
});
