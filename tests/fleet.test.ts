import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Box3,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  Color,
  BackSide,
  FrontSide,
  DoubleSide,
  type BufferGeometry,
} from "three";
import { carGlass } from "../apps/web/glass-faces.ts";
import { TrafficCars } from "../apps/web/traffic-cars.ts";
import {
  animateCar,
  dispose,
  trafficColor,
  vehicleMesh,
} from "../apps/web/car.ts";
import { ParkedFleet } from "../apps/web/fleet.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { fondosParking, hoyaBay } from "../core/parking.ts";
import { net } from "./network-fixture.ts";

const part = (g: Group, name: string) => {
  const o = g.children.find(
    (o) => o instanceof Mesh && o.material.name === name,
  ) as Mesh;
  assert.ok(o && o.material instanceof MeshStandardMaterial, name);
  return o as Mesh<typeof o.geometry, MeshStandardMaterial>;
};
const pose = { x: 0, z: 0, yaw: 0 };
test("La luz central solo se enciende al frenar. Pilotos, marcha atrás, intermitentes y catadióptricos de las doce carrocerías", () => {
  for (const index of cars.keys())
    for (const lite of [false, true]) {
      const g = vehicleMesh(index, lite, true);
      const c = vehicle(index, pose);
      const value = (n: string) => part(g, n).material.emissiveIntensity;
      const brake = part(g, "brake"),
        stop = part(g, "stop");
      for (const lamp of [
        brake,
        stop,
        part(g, "reverse"),
        part(g, "reflector"),
      ]) {
        lamp.geometry.computeBoundingBox();
        assert.ok(lamp.geometry.boundingBox!.min.z > 1.3);
      }
      assert.ok(
        brake.geometry.boundingBox!.min.x < -0.8 &&
          brake.geometry.boundingBox!.max.x > 0.8,
      );
      assert.ok(stop.geometry.boundingBox!.min.y > 1);
      animateCar(g, c, false, true, 0);
      assert.equal(value("stop"), 0);
      assert.equal(value("brakeGuide"), 0);
      const steady = value("brake");
      assert.equal(value("reverse"), 0);
      c.gear = -1;
      animateCar(g, c, true, true, -1);
      assert.ok(value("brakeGuide") > steady);
      assert.ok(value("brake") > steady && value("stop") > steady);
      assert.ok(value("left") > 0 && value("right") === 0);
      assert.ok(value("reverse") > 0);
      assert.equal(part(g, "reflector").material.emissive.getHex(), 0);
      c.on = false;
      animateCar(g, c, false, false, 2);
      assert.ok(value("brake") < steady && !value("stop") && !value("reverse"));
      assert.ok(value("right") > 0 && value("right") === value("left"));
      dispose(g);
    }
});

test("Al agrupar las llantas se conservan el radio y los cuatro centros con dirección y recorrido independientes", () => {
  for (const [index, s] of cars.entries()) {
    const c = vehicle(index, pose);
    const g = vehicleMesh(index);
    for (const [j, t] of c.tyres.entries()) {
      t.steer = j < 2 ? 0.36 : 0;
      t.angle = 0.73 * j;
    }
    const rest = [-0.027, 0.011, 0.036, -0.02];
    animateCar(g, c, false, false, 0, rest);
    g.updateMatrixWorld(true);
    for (const j of [0, 1, 2, 3]) {
      const axle = g.getObjectByName("tyre" + j)!;
      const center = new Vector3(
        ((j % 2 ? 1 : -1) * s.track) / 2,
        s.wheel - 0.017 + rest[j],
        ((j < 2 ? -1 : 1) * s.base) / 2,
      );
      let high = 0,
        count = 0;
      axle.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        count++;
        const v = new Vector3(),
          p = o.geometry.getAttribute("position");
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i)
            .applyMatrix4(o.matrixWorld)
            .sub(center)
            .applyAxisAngle(new Vector3(0, 1, 0), c.tyres[j].steer);
          high = Math.max(high, Math.hypot(v.y, v.z));
          assert.ok(Math.abs(v.x) < 0.17);
        }
      });
      assert.ok(count <= 5);
      assert.ok(Math.abs(high - s.wheel) < 0.00001);
    }
    dispose(g);
  }
});

test("Lunas · las caras interior y exterior conservan orden, geometría y materiales en cada coche", () => {
  const fleet = new ParkedFleet();
  const traffic = new TrafficCars(true, () => {});
  for (const [index] of cars.entries()) {
    const player = vehicleMesh(index);
    carGlass(player);
    carGlass(player);
    const parked = fleet.create(index, 100, [0, 0, 0, 0]);
    const second = fleet.create(index, 101, [0, 0, 0, 0]);
    const actor = traffic.create(index);
    const panes = (g: Group) =>
      g.children.filter(
        (o): o is Mesh<BufferGeometry, MeshStandardMaterial> =>
          o instanceof Mesh && o.material.name === "glazing",
      );
    for (const car of [player, parked, second, actor]) {
      const pair = panes(car);
      assert.equal(pair.length, 2);
      const [back, front] = pair;
      assert.equal(back.id + 1, front.id);
      assert.equal(back.geometry, front.geometry);
      assert.deepEqual(back.matrix, front.matrix);
      assert.equal(back.renderOrder, front.renderOrder);
      assert.equal(back.layers.mask, front.layers.mask);
      assert.equal(back.receiveShadow, front.receiveShadow);
      assert.equal(back.material.side, BackSide);
      assert.equal(front.material.side, FrontSide);
      assert.equal(back.material.opacity, front.material.opacity);
      assert.ok(back.material.transparent && front.material.transparent);
      assert.ok(!back.material.depthWrite && !front.material.depthWrite);
    }
    for (const i of [0, 1])
      assert.equal(panes(parked)[i].material, panes(second)[i].material);
    const untouched = vehicleMesh(index, true, true);
    assert.equal(panes(untouched).length, 1);
    assert.equal(panes(untouched)[0].material.side, DoubleSide);
    traffic.discard(actor);
    fleet.discard(parked);
    dispose(second);
    dispose(player);
    dispose(untouched);
  }
});

test("Cada fila conserva pintura y apoyos propios al compartir el modelo y los acabados del coche aparcado", () => {
  const fleet = new ParkedFleet();
  const seen = new Set(),
    variants = new Set();
  const group = new Group();
  const row = [...hoyaBay(net)!.parked, ...fondosParking(net)];
  assert.equal(row.length, 91);
  for (const [i, p] of row.entries()) {
    const serial = Math.round(p.x * 11 + p.z * 23);
    const travel = [0.01, 0.012, -0.003, -0.019].map((x) => x * Math.sin(i));
    const car = fleet.create(p.index, serial, travel);
    const base = fleet.create(p.index, serial + 1, [0, 0, 0, 0]);
    const fixed = part(car, "parked").geometry;
    assert.equal(fixed, part(base, "parked").geometry);
    assert.equal(
      fixed.getAttribute("finish").count,
      fixed.getAttribute("position").count,
    );
    assert.ok(fixed.getAttribute("finish").normalized);
    seen.add(fixed);
    const paint = part(car, "paint");
    assert.notEqual(paint.material, part(base, "paint").material);
    const color = new Color(
      trafficColor(p.index, Math.abs(31 * serial + 73 * p.index)),
    );
    assert.ok(color.equals(paint.material.color));
    variants.add(color.getHex());
    const box = new Box3().setFromObject(car);
    assert.ok(box.min.y > -0.06 && box.max.y < cars[p.index].height + 0.16);
    for (let j = 0; j < 4; j++) {
      const a = car.getObjectByName("tyre" + j)!,
        b = base.getObjectByName("tyre" + j)!;
      assert.notEqual(a, b);
      assert.ok(
        Math.abs((a.position.y - b.position.y) * car.scale.y - travel[j]) <
          1e-6,
      );
    }
    group.add(car, base);
  }
  assert.equal(seen.size, new Set(row.map((p) => p.index)).size);
  assert.ok(variants.size > 12);
  dispose(group);
});
