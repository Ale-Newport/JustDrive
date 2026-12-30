import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { World, Batch } from "../apps/web/world.ts";
import { Horizon } from "../apps/web/horizon.ts";
import type { Network, Point } from "../core/network.ts";
import type { GroundPhoto } from "../apps/web/ground-photo.ts";

test("GC-23 · el apoyo de peatones conserva bordillos, diagonales y extremos, sin recorrer caras remotas", () => {
  const root = new T.Group();
  root.position.set(-46400, -140, -11680);
  const local = new Batch();
  local.tri(
    [46400, 140.2, 11680],
    [46400, 140.12, 11692],
    [46406, 140.11, 11680],
    0,
  );
  local.tri([46400, 145, 11680], [46400, 145, 11692], [46406, 145, 11680], 0);
  const mesh = local.mesh();
  const far = new Batch();
  far.tri([0, 140, 0], [1, 140, 0], [0, 140, 1], 0);
  const other = far.mesh();
  const surface = (
    World.prototype as unknown as { surface: (points: Point[]) => number[] }
  ).surface;
  const query = () =>
    surface.call(
      { root, height: () => 140 },
      [0, 1, 6, 7].map((n) => ({ x: 46400 + n, z: 11680 })),
    );
  const sector = new T.Group();
  root.add(sector);
  sector.add(mesh);
  const box = mesh.geometry.boundingBox;
  mesh.geometry.boundingBox = null;
  const expected = query();
  assert.ok(
    expected[0] > 140.19 &&
      expected[1] > 140.18 &&
      expected[2] > 140.1 &&
      expected[3] === 140,
  );
  mesh.geometry.boundingBox = box;
  sector.add(other);
  Object.defineProperty(other.geometry.attributes, "position", {
    get: () => assert.fail("consulta fuera de la acera"),
  });
  assert.deepEqual(query(), expected);
  for (const m of [mesh, other]) {
    m.geometry.dispose();
    m.material.dispose();
  }
});

test("Horizonte de la GC-23 · la preparación progresiva coincide con el salto directo incluso si cambia el relieve", () => {
  let count = 0;
  const relief = { revision: 0 };
  const net = {
    relief,
    groundHeight(x: number, z: number) {
      count++;
      return Math.sin(x * 0.013) + Math.cos(z * 0.009) + relief.revision;
    },
  } as unknown as Network;
  const terrain = () =>
    new Horizon(
      net,
      new T.Color(),
      new T.Vector3(),
      1,
      false,
      new T.Texture(),
      { uniforms: {} } as GroundPhoto,
      2,
    );
  const h = terrain();
  const run = (x: number, z: number) => {
    count = 0;
    h.update({ x, z });
    return count;
  };
  assert.equal(run(46500, 11500), 161 * 161);
  const g = h.mesh.geometry;
  const initial = g.attributes.position.array.slice();
  const lighting = g.attributes.normal.array.slice();
  for (let i = 0; i < 60; i++) {
    if (i === 14) relief.revision++;
    assert.ok(run(46420, 11590 + i * 0.5) <= 5 * 161);
  }
  assert.deepEqual(g.attributes.position.array, initial);
  assert.deepEqual(g.attributes.normal.array, lighting);
  assert.equal(run(46420, 11626), 0);
  function compare(x: number, z: number) {
    const ref = terrain();
    ref.update({ x, z });
    const direct = ref.mesh.geometry;
    // Independent reference for the complete grid, including strip
    // boundaries and the transition from 25 to 100 metre spacing.
    direct.computeVertexNormals();
    for (const key of ["position", "normal"])
      assert.deepEqual(g.attributes[key].array, direct.attributes[key].array);
    assert.deepEqual(g.boundingSphere, direct.boundingSphere);
  }
  compare(46420, 11626);
  for (let i = 0; i < 5; i++) run(46420, 11629);
  assert.ok(run(46374, 11624) > 0);
  compare(46374, 11624);
  run(45122, 11998);
  compare(45122, 11998);
});
