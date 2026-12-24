import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Batch } from "../apps/web/world.ts";
import { StreetWalls, wallLayout } from "../apps/web/street-wall.ts";
import { buildingHeight } from "../apps/web/skyline.ts";
import { net } from "./network-fixture.ts";

test("Fachadas · los vértices comparten el mismo origen, sin triángulos duplicados ni pintar la cubierta", () => {
  const b = new Batch();
  b.architecture = true;
  b.quad([0, 5, 0], [12, 5, 0], [12, 5, 3], [0, 5, 3], 0xe9dab6);
  b.quad([0, -1, 0], [12, -1, 0], [12, 5, 0], [0, 5, 0], 0xe9dab6);
  b.walls.add(18, 36, 12, 6, 4.7, 5.1);
  const mesh = b.mesh(),
    geometry = mesh.geometry;
  const walls = geometry.getAttribute("front"),
    xyz = geometry.getAttribute("position");
  assert.equal(xyz.count, 12);
  assert.ok(
    walls.array instanceof Uint16Array &&
      walls.array.byteLength === 8 * xyz.count,
  );
  for (let i = 0; i < 6; i++) assert.equal(walls.getZ(i), 0);
  for (let i = 6; i < 12; i++) {
    assert.equal(walls.getX(i), Math.round(100 * xyz.getX(i)));
    assert.equal(walls.getY(i), Math.round(100 * (5 - xyz.getY(i))));
    assert.equal(walls.getZ(i), 1200);
    assert.equal(walls.getW(i), 47 * 32 + 2);
  }
  const blank = new StreetWalls();
  for (const [end, w, h] of [
    [9, 6, 3],
    [36, 9, 3],
    [18, 3000, 6],
    [18, 5, 300],
    [18, 2, 0],
  ])
    blank.add(0, end, w, 12, h, h);
  assert.equal(blank.bind(new T.BufferGeometry()), false);
  const shader = {
    ...T.ShaderLib.lambert,
    uniforms: {},
  } as T.WebGLProgramParametersWithUniforms;
  mesh.material.onBeforeCompile(shader, {} as T.WebGLRenderer);
  assert.ok(shader.vertexShader.includes("attribute vec4 front"));
  assert.ok(
    shader.fragmentShader.indexOf("outgoingLight+=gcInterior;") >
      shader.fragmentShader.indexOf("vec3 outgoingLight"),
  );
  assert.match(mesh.material.customProgramCacheKey(), /street-walls/);
  const plain = new Batch();
  plain.architecture = true;
  plain.quad([0, 5, 0], [12, 5, 0], [12, 5, 3], [0, 5, 3], 0xe9dab6);
  const plainMesh = plain.mesh();
  assert.equal(plainMesh.geometry.getAttribute("front"), undefined);
  assert.notEqual(
    plainMesh.material.customProgramCacheKey(),
    mesh.material.customProgramCacheKey(),
  );
});
test("Fachadas · huecos completos y zócalos en la muestra de edificios de Mimosa y Hoya", (t) => {
  const layouts = new Set<number>();
  let count = 0,
    minSill = Infinity,
    low = Infinity;
  for (let x = 284; x < 290; x++)
    for (let z = 61; z < 69; z++) {
      const rows = net.palmas!.city.additions[x * 512 + z] ?? [];
      for (const raw of rows) {
        const nominal = buildingHeight(raw, net);
        for (let i = 1; i < raw.length; i += 2) {
          const j = i + 2 < raw.length ? i + 2 : 1,
            w = Math.hypot(raw[i] - raw[j], raw[i + 1] - raw[j + 1]) * 0.1;
          const { bays, height, pitch, rows, sill } = wallLayout(
            w,
            nominal,
            nominal + 0.25,
          );
          if (w < 2.8 || nominal < 2.7) continue;
          assert.ok(rows >= 1 && bays > 0 && bays <= 22 && w / bays > 2.799);
          const last = height - sill - (rows - 1) * pitch;
          minSill = Math.min(minSill, last);
          low = Math.min(low, sill - 1.6);
          assert.ok(last > 0.54 && sill >= 2.14 && height <= nominal + 0.00001);
          layouts.add(rows);
          count++;
        }
      }
    }
  t.diagnostic(JSON.stringify({ count, types: layouts.size, minSill, low }));
  assert.ok(count > 1000 && layouts.size >= 6);
  assert.equal(wallLayout(2.72, 12, 12).bays, 0);
  assert.equal(wallLayout(9, 12, 2.4).entrance, false);
  assert.equal(wallLayout(9, 2, 2).rows, 0);
});
