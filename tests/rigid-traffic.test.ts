import test from "node:test";
import assert from "node:assert/strict";
import {
  Mesh,
  BufferGeometry,
  InstancedBufferAttribute,
  Float32BufferAttribute,
  DynamicDrawUsage,
} from "three";
import { vehicleMesh } from "../apps/web/car.ts";
import { Crowd } from "../apps/web/crowd.ts";
import { indexRigid } from "../apps/web/pack-panels.ts";
import { trafficModel } from "../core/contact.ts";

test("Flota · al compartir esquinas conserva todos los valores de la carrocería, ópticas y ruedas", (t) => {
  let before = 0,
    after = 0,
    parts = 0;
  for (let i = 0; i < 8; i++) {
    const car = vehicleMesh(
      trafficModel(i),
      true,
      true,
      1000 + i,
      undefined,
      true,
    );
    car.traverse((o) => {
      if (!(o instanceof Mesh) || o.name === "occupied") return;
      const g: BufferGeometry = o.geometry;
      if (g.index) return;
      const raw = g.clone();
      before += raw.attributes.position.count;
      indexRigid(g);
      after += g.attributes.position.count;
      if (!g.index) return;
      parts++;
      const flat = g.toNonIndexed();
      for (const [name, attr] of Object.entries(raw.attributes))
        assert.deepEqual(flat.attributes[name].array, attr.array);
      const packed = g.index;
      indexRigid(g);
      assert.equal(g.index, packed);
    });
  }
  t.diagnostic(JSON.stringify({ before, after, parts }));
  assert.ok(parts >= 8 && after < before * 0.85);
});
test("Paseo · se conservan las articulaciones y la ropa cuando dos vértices coinciden", (t) => {
  const g = new BufferGeometry();
  const xyz = new Float32Array(150 * 3),
    parts = new Float32Array(150 * 2);
  for (let i = 0; i < 150; i++) {
    xyz[i * 3] = i % 3;
    parts[i * 2] = (i % 5) - 2;
    parts[i * 2 + 1] = i % 2;
  }
  g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  g.setAttribute("part", new Float32BufferAttribute(parts, 2));
  indexRigid(g);
  assert.equal(g.attributes.position.count, 30);
  assert.deepEqual(g.toNonIndexed().attributes.part.array, parts);
  const crowd = new Crowd();
  const model = crowd.mesh.geometry;
  t.diagnostic(
    JSON.stringify({
      before: model.index!.count,
      after: model.attributes.position.count,
    }),
  );
  assert.ok(model.attributes.position.count * 3 < model.index!.count);
  assert.equal(model.index!.count % 3, 0);
  assert.equal(model.attributes.part.count, model.attributes.position.count);
  assert.ok(model.attributes.gait instanceof InstancedBufferAttribute);
  assert.equal(model.attributes.gait.usage, DynamicDrawUsage);
  crowd.begin();
  for (let j = 0; j < 23; j++)
    crowd.add({ x: j, yaw: 0, z: 30 }, 0, j, 0.87, j);
  crowd.end();
  assert.equal(crowd.mesh.count, 23);
});
