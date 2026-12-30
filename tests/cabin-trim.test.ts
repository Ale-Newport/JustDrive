import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { box } from "../apps/web/car.ts";
import { compactTrim, leather } from "../apps/web/cockpit.ts";
import { glowPairs } from "../apps/web/lighting.ts";

test("Cabina · el volante conserva la posición, la normal y el grano local en cada pieza", () => {
  const root = new T.Group(),
    wing = new T.Group(),
    mat = leather(0x171b21, 2);
  root.rotation.x = -0.19;
  wing.position.x = -0.115;
  wing.rotation.z = -0.07;
  root.add(wing);
  const a = box(wing, mat, 0.029, 0.004, 0.023, 0.027, 0.035, 0.01, 0.004);
  const b = box(root, mat, 0.033, -0.106, 0, 0.029, 0.142, 0.019, 0.008);
  b.rotation.z = 0.29;
  b.scale.z = 0.8;
  const label = box(
    wing,
    new T.MeshBasicMaterial({ transparent: true }),
    0,
    0,
    0,
    1,
    1,
    1,
  );
  root.rotation.z = 1.8;
  root.updateMatrixWorld();
  const parts = [a, b].map((m) => ({
    matrix: m.matrixWorld.clone(),
    geometry: m.geometry,
  }));
  compactTrim(root);
  root.updateMatrixWorld();
  const trim = root.children.at(-1) as T.Mesh<
    T.BufferGeometry,
    T.MeshStandardMaterial
  >;
  assert.equal(wing.children.length, 1);
  assert.equal(label.parent, wing);
  assert.deepEqual(root.children, [wing, trim]);
  assert.equal(trim.material.defines?.BAKED_HIDE, 1);
  assert.equal(mat.defines?.BAKED_HIDE, undefined);
  assert.equal(trim.material.onBeforeCompile, mat.onBeforeCompile);
  const attr = trim.geometry.attributes;
  const point = (
    a: T.BufferAttribute | T.InterleavedBufferAttribute,
    i: number,
  ) => new T.Vector3().fromBufferAttribute(a, i);
  let k = 0;
  for (const { geometry, matrix } of parts) {
    const axes = new T.Matrix3().getNormalMatrix(matrix);
    for (let i = 0; i < geometry.attributes.position.count; i++, k++) {
      const before = point(geometry.attributes.position, i);
      assert.ok(point(attr.hidePosition, k).equals(before));
      assert.ok(
        point(attr.position, k)
          .applyMatrix4(trim.matrixWorld)
          .distanceTo(before.applyMatrix4(matrix)) < 1e-7,
      );
      assert.ok(
        point(attr.normal, k)
          .transformDirection(trim.matrixWorld)
          .distanceTo(
            point(geometry.attributes.normal, i).applyNormalMatrix(axes),
          ) < 1e-6,
      );
    }
  }
  assert.equal(k, attr.position.count);
});

test("Cabina · los índices de las piezas y los ejes de las manetas son independientes", () => {
  const dark = leather(0x151d27, 0);
  const parts = [new T.Group(), new T.Group()];
  for (const g of parts) {
    for (const x of [-1, 1]) box(g, dark, x, 0, 0, 1, 1, 1);
    compactTrim(g);
    assert.equal(g.children.length, 1);
    const mesh = g.children[0] as T.Mesh;
    assert.equal(mesh.material, dark);
    assert.equal(mesh.geometry.index?.count, 72);
    assert.equal(mesh.geometry.attributes.position.count, 48);
    assert.ok(!mesh.geometry.hasAttribute("hidePosition"));
  }
  parts[0].rotation.z = 0.34;
  assert.equal(parts[1].rotation.z, 0);
});

test("Halos · las siete lecturas lineales reproducen los trece pesos incluso en los bordes", () => {
  assert.equal(glowPairs.length, 3);
  for (const length of [1, 2, 6, 13, 269, 270, 480]) {
    const source = Array.from({ length }, (_, i) =>
      i === 0 ? 3.25 : Math.sin(i * 3.4) ** 2,
    );
    const pixel = (i: number) => source[Math.max(0, Math.min(length - 1, i))];
    function linear(u: number) {
      const x = Math.floor(u);
      return pixel(x) + (pixel(x + 1) - pixel(x)) * (u - x);
    }
    for (let p = 0; p < length; p++) {
      let sum = 0;
      for (let i = -6; i <= 6; i++)
        sum += pixel(p + i) * 0.158 * Math.exp(-0.077 * i * i);
      const paired = glowPairs.reduce(
        (value, { offset, weight }) =>
          value + weight * (linear(p + offset) + linear(p - offset)),
        0.158 * pixel(p),
      );
      assert.ok(Math.abs(sum - paired) < 1e-12);
    }
  }
});
