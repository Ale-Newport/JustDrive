import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net } from "./network-fixture.ts";
import { sectors } from "../core/valeriano.ts";
import { Batch } from "../apps/web/world.ts";
import { buildPalms, palmSurvey } from "../apps/web/palms.ts";
import { groundCover } from "../apps/web/valeriano.ts";
import survey from "../core/palms.json";

test("Los radios y pies de Valeriano y Diego se corresponden con dieciséis nodos distintos", () => {
  const points = new Map([...palmSurvey.keys()].map((id) => [id, 0]));
  for (const tile of Object.values(net.palmas!.layers)) {
    for (const [kind, id] of tile) {
      if (points.has(id)) {
        assert.equal(kind, "tree");
        points.set(id, points.get(id)! + 1);
      }
    }
  }
  assert.equal(points.size, 16);
  for (const [id, count] of points) assert.equal(count, 1, String(id));
  for (const list of [survey.island, survey.hoya]) {
    assert.equal(list.length, 8);
    for (const { node, radii } of list) {
      const valid = radii
        .filter((x): x is number => x !== null)
        .sort((a, b) => a - b);
      assert.equal(radii.length, 3);
      assert.ok(valid.length >= 1);
      const { island, radius } = palmSurvey.get(node)!;
      assert.equal(island, list === survey.island);
      assert.ok(
        Math.abs(
          radius -
            (valid.length === 3 ? valid[1] : (valid[0] + valid.at(-1)!) / 2),
        ) < 0.001,
      );
    }
  }
});

test("El parterre cierra la junta del anillo e interpola las 96 direcciones", () => {
  assert.equal(survey.beds.rows.length, 34);
  for (const [i, row] of survey.beds.rows.entries()) {
    assert.match(row, /^[0-9a-f]{96}$/);
    assert.equal(groundCover(0, i), groundCover(sectors, i));
    for (let j = 0; j < sectors; j += 2) {
      assert.equal(groundCover(j, i), parseInt(row[j / 2], 16) / 15);
      assert.ok(
        Math.abs(
          groundCover(j + 1, i) -
            (groundCover(j, i) + groundCover(j + 2, i)) * 0.5,
        ) < 1e-6,
      );
    }
  }
});

test("Troncos y foliolos conservan escala, orientación y sombra en cada calidad", () => {
  const trees = [...palmSurvey.keys()].map((node, i) => ({
    node,
    x: i * 10,
    y: 15,
    z: 100,
  }));
  const sizes = [];
  for (let q = 0; q < 3; q++) {
    const batch = new Batch(),
      group = new T.Group();
    buildPalms(group, batch, trees, q, new T.Uniform(new T.Vector3()));
    assert.equal(group.children.length, 1);
    const mesh = group.children[0] as T.InstancedMesh;
    assert.equal(mesh.count, 16);
    assert.equal(mesh.castShadow, q > 0);
    assert.equal(!!mesh.customDepthMaterial, q > 0);
    assert.ok(batch.xyz.length > 0 && batch.xyz.every(Number.isFinite));
    const g = mesh.geometry;
    const n = g.getAttribute("position").count;
    for (const attr of ["vein", "flex", "color", "position", "normal"]) {
      const v = g.getAttribute(attr);
      assert.equal(v.count, n);
      assert.ok(v.array.every(Number.isFinite));
    }
    assert.ok(g.index!.array.every((i) => i < n));
    sizes.push(g.index!.count);
    const matrix = new T.Matrix4();
    for (const [i, p] of trees.entries()) {
      mesh.getMatrixAt(i, matrix);
      const { height, radius } = palmSurvey.get(p.node)!;
      assert.ok(Math.abs(matrix.elements[13] - p.y - height) < 0.001);
      assert.ok(
        Math.abs(new T.Vector3().setFromMatrixScale(matrix).x - radius) < 0.001,
      );
    }
    mesh.dispose();
    g.dispose();
  }
  assert.ok(sizes[0] < sizes[2]);
});

test("La caché distingue fachadas y suelo y conserva el jardín en lotes mixtos", () => {
  const make = (architecture: boolean, paved: boolean) => {
    const b = new Batch();
    b.architecture = architecture;
    b.tri([0, 0, 0], [1, 0, 0], [1, 0, 1], 0x47494c);
    if (paved) b.pavement.add(0, 9, -10, 0, 0);
    const mesh = b.mesh(),
      m = mesh.material;
    const shader = {
      ...T.ShaderLib.lambert,
      uniforms: {},
    } as unknown as Parameters<typeof m.onBeforeCompile>[0];
    m.onBeforeCompile(shader, {} as T.WebGLRenderer);
    const key = m.customProgramCacheKey();
    mesh.geometry.dispose();
    m.dispose();
    return { key, src: shader.fragmentShader };
  };
  const road = make(false, false),
    wall = make(true, false),
    mix = make(true, true);
  assert.notEqual(wall.key, road.key);
  assert.doesNotMatch(wall.src, /vec2 bed=gcPosition/);
  assert.match(road.src, /vec2 bed=gcPosition/);
  assert.match(mix.src, /vec2 bed=gcPosition/);
  assert.deepEqual(mix, make(false, true));
});
