import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync, gunzipSync } from "fflate";
import * as T from "three";
import { TrafficCars } from "../apps/web/traffic-cars.ts";
import { trafficModel } from "../core/contact.ts";
import { ParkedFleet } from "../apps/web/fleet.ts";
import { decodeDetail, RowModels, surfacesOf } from "../apps/web/row-models.ts";
import { cars } from "../core/vehicle.ts";
import { dispose } from "../apps/web/car.ts";

const bytes = readFileSync("apps/web/parked-detail.bin");
const name = "Fila de aparcamiento";
const travel = [0.06, -0.032, 0.023, 0.012];
test("cada carrocería conserva su pintura y las cuatro huellas en pendiente con dos recorridos distintos", () => {
  const detail = decodeDetail(bytes),
    rows = new RowModels(detail),
    fleet = new ParkedFleet();
  const world = new T.Group();
  world.position.set(271, -36, 1800);
  for (const index of cars.keys()) {
    let last: T.Mesh[] | undefined;
    for (const serial of [1, 2]) {
      const g = fleet.create(
        index,
        serial,
        serial === 1 ? travel : travel.map((n) => -n),
      );
      g.position.set(-283, 31, -1720);
      g.rotation.set(0.122 * serial, -1.23 * serial, -0.043, "YXZ");
      world.add(g);
      world.updateMatrixWorld(true);
      const full = surfacesOf(g);
      rows.attach(g, index);
      rows.attach(g, index);
      world.updateMatrixWorld(true);
      const low = g.getObjectByName(name)!;
      assert.equal(g.children.filter((o) => o.name === name).length, 1);
      const models = low.children as T.Mesh[];
      if (last) {
        assert.equal(last[0].geometry, models[0].geometry);
        assert.notEqual(last[0].material, models[0].material);
        assert.equal(last[1].geometry.index, models[1].geometry.index);
        assert.equal(
          last[1].geometry.attributes.normal,
          models[1].geometry.attributes.normal,
        );
        assert.notEqual(
          last[1].geometry.attributes.position,
          models[1].geometry.attributes.position,
        );
      }
      last = models;
      const a = new T.Vector3(),
        b = new T.Vector3();
      let offset = 0,
        count = 0,
        source = 0,
        error = 0;
      for (const [j, mesh] of full.entries()) {
        if (j === 1) offset = 0;
        const target = models[j === 0 ? 0 : 1];
        if (j < 2) assert.equal(target.material, mesh.material);
        const selection = detail[index][j];
        assert.equal(selection.count, mesh.geometry.index!.count);
        count += selection.indices.length;
        source += selection.count;
        for (const id of selection.indices) {
          const k = target.geometry.index!.getX(offset++);
          a.fromBufferAttribute(
            mesh.geometry.attributes.position,
            mesh.geometry.index!.getX(id),
          ).applyMatrix4(mesh.matrixWorld);
          b.fromBufferAttribute(
            target.geometry.attributes.position,
            k,
          ).applyMatrix4(target.matrixWorld);
          error = Math.max(error, a.distanceTo(b));
        }
        if (j === 0 || j === 5)
          assert.equal(offset, target.geometry.index!.count);
      }
      assert.ok(error < 0.00001, `modelo ${index}, desviación ${error}`);
      assert.ok(count < source * 0.4);
    }
  }
  dispose(world);
});
test("Preparar el tráfico no cambia la numeración, las ruedas ni el acabado de los coches ya aparcados y de los que vienen después", async () => {
  const models = decodeDetail(bytes);
  const old = new ParkedFleet(),
    next = new ParkedFleet(),
    rows = new RowModels(models);
  const parked = cars.map((_, i) => old.create(i, i, travel));
  const moving = new TrafficCars(true, () => {});
  await moving.prepare(async () => {});
  const compact = new Set<number>();
  for (let slot = 0; slot < 8; slot++) {
    const i = trafficModel(slot);
    const car = moving.create(slot);
    const paint = car.children.find(
      (o) => o instanceof T.Mesh && o.material.name === "paint",
    ) as T.Mesh;
    assert.ok(paint.geometry.index);
    assert.equal(paint.geometry.index.count, models[i][0].count);
    assert.notEqual(paint.geometry, surfacesOf(parked[i])[0].geometry);
    compact.add(i);
  }
  assert.equal(compact.size, 8);
  for (const [i, previous] of parked.entries()) {
    const current = next.create(i, i, travel);
    const before = surfacesOf(previous),
      after = surfacesOf(current);
    for (const [k, part] of before.entries()) {
      assert.equal(part.geometry.index, null);
      assert.equal(part.geometry.attributes.position.count, models[i][k].count);
      assert.equal(after[k].geometry.index, null);
      assert.equal(
        after[k].geometry.attributes.position.count,
        models[i][k].count,
      );
      assert.deepEqual(
        after[k].geometry.attributes.position.array,
        part.geometry.attributes.position.array,
      );
    }
    for (const car of [previous, current]) {
      rows.attach(car, i);
      assert.ok(car.getObjectByName(name));
    }
  }
});
test("Aparcamiento · los índices detallados reconstruyen todos los atributos y conservan la malla de origen", () => {
  const models = decodeDetail(bytes),
    rows = new RowModels(models),
    fleet = new ParkedFleet();
  const scene = new T.Group();
  for (const index of cars.keys()) {
    const raw = fleet.create(index, 24, travel),
      close = fleet.create(index, 87, travel),
      kept = fleet.create(index, 91, travel);
    scene.add(raw, close, kept);
    rows.closeOnly(close, index);
    rows.closeOnly(close, index);
    rows.attach(kept, index);
    const original = surfacesOf(raw),
      shared = surfacesOf(kept);
    for (const [j, m] of surfacesOf(close).entries()) {
      const src = original[j].geometry,
        dst = m.geometry,
        ids = dst.index!;
      assert.equal(src.index, null);
      assert.equal(dst, shared[j].geometry);
      const full = ids.count,
        unique = dst.attributes.position.count;
      assert.equal(src.attributes.position.count, full);
      assert.ok(unique < 0.45 * full);
      assert.deepEqual(
        Object.keys(src.attributes),
        Object.keys(dst.attributes),
      );
      for (const [key, a] of Object.entries(src.attributes)) {
        const attr = dst.attributes[key];
        assert.equal(attr.normalized, a.normalized);
        assert.equal(attr.itemSize, a.itemSize);
        assert.equal(attr.array.constructor, a.array.constructor);
        for (let i = 0; i < full; i++) {
          const from = ids.getX(i) * a.itemSize;
          for (let k = 0; k < a.itemSize; k++)
            if (!Object.is(a.array[i * a.itemSize + k], attr.array[from + k]))
              assert.fail([index, j, key, i, k].join(" "));
        }
      }
    }
    const low = kept.getObjectByName(name)!;
    assert.equal(
      (low.children[0] as T.Mesh).geometry.attributes.position,
      shared[0].geometry.attributes.position,
    );
    assert.equal(close.getObjectByName(name), undefined);
    rows.update(190, 400, new T.Vector3());
    assert.ok(low.visible && surfacesOf(close).every((m) => m.visible));
  }
  dispose(scene);
});

test("distancia al conductor y al ojo de la cámara con histéresis y cristal continuo", () => {
  const rows = new RowModels(decodeDetail(bytes)),
    g = new ParkedFleet().create(3, 202, travel);
  const eye = new T.Vector3(0, 8, 0);
  rows.attach(g, 3);
  const full = surfacesOf(g),
    low = g.getObjectByName(name)!;
  const glass = g.children.find(
    (o) => o instanceof T.Mesh && o.material.name === "glazing",
  )!;
  g.position.set(580, 4, 311);
  function at(driver: number, cam: number, reduced: boolean) {
    eye.x = driver - cam;
    rows.update(580 - driver, 311, eye);
    assert.equal(low.visible, reduced);
    for (const obj of [
      full[0],
      full[1],
      ...Array.from({ length: 4 }, (_, j) => g.getObjectByName("tyre" + j)!),
    ]) {
      assert.equal(obj.visible, !reduced);
    }
    assert.equal(glass.visible, true);
  }
  at(37, 49, false);
  rows.preview(543, 311);
  assert.ok(low.visible && !full[0].visible && glass.visible);
  rows.finishPreview();
  assert.ok(!low.visible && full[0].visible);
  rows.preview(575, 311);
  assert.ok(!low.visible && full[0].visible);
  rows.finishPreview();
  at(43, 38, false);
  at(39, 44, true);
  at(34, 36, true);
  at(77, 32, false);
  at(35, 51, false);
  at(70, 98, true);
  at(29, 91, false);
  dispose(g);
});
test("rechaza datos truncados o fuera de rango y conserva el modelo completo si cambia la malla", () => {
  const blob = gunzipSync(bytes);
  for (const length of [0, 5, blob.length - 2])
    assert.throws(() => decodeDetail(gzipSync(blob.slice(0, length))));
  const words = new Uint16Array(
    blob.buffer,
    blob.byteOffset,
    blob.byteLength / 2,
  );
  const start = 4 + words[3];
  const saved = words[start];
  words[start] = 1;
  assert.throws(() => decodeDetail(gzipSync(blob)));
  words[start] = saved;
  words[4] = words[2];
  assert.throws(() => decodeDetail(gzipSync(blob)));
  const detail = decodeDetail(bytes);
  detail[0][1].count++;
  const g = new ParkedFleet().create(0, 0, travel),
    rows = new RowModels(detail);
  rows.attach(g, 0);
  rows.update(0, 200, new T.Vector3());
  assert.equal(g.getObjectByName(name), undefined);
  assert.ok(surfacesOf(g).every((o) => o.visible));
  dispose(g);
});
