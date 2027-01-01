import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { packPanels } from "../apps/web/pack-panels.ts";
import { divideStreet } from "../apps/web/street-bounds.ts";
import { Batch } from "../apps/web/world.ts";

test("Fachadas · conserva todos los valores de la diagonal y separa los cambios de normal, color, vidrio y revoco", () => {
  const b = new Batch();
  for (let i = 0; i < 512; i++) {
    const start = b.xyz.length;
    b.wallQuad(
      [i, 0, 2],
      [i + 1, 0, 2],
      [i + 1, 2, 2],
      [i, 2, 2],
      0x835122,
      i % 2 ? 1 : -1,
    );
    if (i % 2) b.glazing.pane(start, 1, 0, 7, i % 32, i % 5);
    else b.plaster.add(start, b.xyz.length, 0, 1, 0, 2, 0, 3, i);
  }
  const mesh = b.mesh(),
    g = mesh.geometry;
  const before = Object.entries(g.attributes);
  for (const [i, [, a]] of before.entries()) {
    const k = 6 * i + (i % 2 ? 3 : 5);
    a.array[a.itemSize * k + 1] += a.array instanceof Float32Array ? 0.001 : 1;
  }
  packPanels(g);
  assert.ok(g.index?.array instanceof Uint16Array);
  assert.equal(g.index.count, 6 * 512);
  assert.equal(g.attributes.position.count, 4 * 512 + 2 * before.length);
  for (const [name, old] of before) {
    const attr = g.attributes[name];
    assert.equal(attr.array.constructor, old.array.constructor);
    assert.equal(attr.normalized, old.normalized);
    assert.equal(attr.itemSize, old.itemSize);
    const n = attr.itemSize;
    for (let i = 0; i < g.index.count; i++)
      for (let j = 0; j < n; j++)
        assert.ok(attr.array[g.index.getX(i) * n + j] === old.array[i * n + j]);
  }
  const index = g.index;
  packPanels(g);
  assert.equal(g.index, index);
  g.dispose();
  mesh.material.dispose();
});

test("Celdas de la calle · reparte índices de 32 bits sin repetir triángulos ni mover esquinas", () => {
  const b = new Batch();
  const count = 18000;
  for (let i = 0; i < count; i++) {
    const x = (i % 3) * 120,
      z = Math.floor(i / 3) * 0.001;
    b.quad([x, 0, z], [x + 1, 0, z], [x + 1, 1, z], [x, 1, z], 0x554433);
  }
  const m = b.mesh(undefined, undefined, false, true),
    g = m.geometry;
  const src = g.attributes.position;
  packPanels(g);
  assert.ok(g.index?.array instanceof Uint32Array);
  assert.equal(g.attributes.position.count, 4 * count);
  divideStreet(m);
  assert.equal(m.children.length, 2);
  assert.ok(
    m.children.every(
      (o) =>
        o.userData.streetPart &&
        o.userData.streetFade &&
        !o.userData.streetBatch,
    ),
  );
  const hits = new Uint8Array(count * 2),
    pt = new T.Vector3();
  for (const mesh of [m, ...m.children] as T.Mesh[]) {
    const part = mesh.geometry,
      ids = part.index!;
    assert.equal(part.attributes.position, g.attributes.position);
    for (let i = 0; i < ids.count; i += 3) {
      const a = ids.getX(i);
      const tri = 2 * Math.floor(a / 4) + Number(a % 4 === 2);
      hits[tri]++;
      for (let j = 0; j < 3; j++) {
        pt.fromBufferAttribute(part.attributes.position, ids.getX(i + j));
        assert.ok(part.boundingBox!.containsPoint(pt));
        assert.ok(
          pt.equals(new T.Vector3().fromBufferAttribute(src, 3 * tri + j)),
        );
      }
    }
    part.dispose();
  }
  assert.ok(hits.every((x) => x === 1));
  m.material.dispose();
});
