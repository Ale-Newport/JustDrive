import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { streetBounds, divideStreet } from "../apps/web/street-bounds.ts";
import { prepareStreetViews } from "../apps/web/programs.ts";

import { Batch } from "../apps/web/world.ts";

function sight(camera: T.PerspectiveCamera | T.OrthographicCamera) {
  camera.updateMatrixWorld();
  return new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
}

test("La cámara rechaza un tramo largo fuera de campo aunque lo toque la esfera", () => {
  const b = new Batch();
  b.quad([-80, 15, -9], [80, 15, -9], [80, 15, -11], [-80, 15, -11], 0x777777);
  const road = b.mesh();
  const view = sight(new T.PerspectiveCamera(60, 1, 0.1, 100));
  assert.ok(view.intersectsObject(road));
  assert.ok(!road.intersectsFrustum(view));
  const root = new T.Group();
  root.add(road);
  root.position.y = -15;
  root.updateMatrixWorld();
  assert.ok(road.intersectsFrustum(view));
  root.position.y = 0;
  root.rotation.z = Math.PI / 2;
  root.updateMatrixWorld();
  assert.ok(!road.intersectsFrustum(view));
});

test("Las copas dejan huecos entre filas y conservan la holgura de la brisa al borde de la sombra", () => {
  const crowns = new T.InstancedMesh(
    new T.BoxGeometry(2, 2, 2),
    new T.MeshBasicMaterial(),
    2,
  );
  const transform = new T.Matrix4();
  crowns.setMatrixAt(0, transform.makeTranslation(-46, 0, -12));
  transform.makeScale(2, 2, 2).setPosition(46, 0, -8);
  crowns.setMatrixAt(1, transform);
  streetBounds(crowns, 1.5);
  const sun = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const between = sight(sun);
  assert.ok(between.intersectsObject(crowns));
  assert.ok(!crowns.intersectsFrustum(between));
  sun.position.x = 42;
  assert.ok(crowns.intersectsFrustum(sight(sun)));
  sun.position.x = 41;
  assert.ok(!crowns.intersectsFrustum(sight(sun)));
  crowns.position.x = 46;
  crowns.updateMatrixWorld();
  assert.ok(crowns.intersectsFrustum(between));
});

test("Con distintas orientaciones no se ocultan vértices visibles en espejos ni en cabina", () => {
  const mesh = new T.Mesh(
    new T.BoxGeometry(90, 4, 7),
    new T.MeshBasicMaterial(),
  );
  streetBounds(mesh);
  const camera = new T.PerspectiveCamera(38, 1.7, 0.1, 110);
  const pos = mesh.geometry.getAttribute("position");
  const vertex = new T.Vector3();
  let visible = 0,
    culled = 0;
  for (let n = 0; n < 480; n++) {
    camera.rotation.y = n * 0.07;
    mesh.position.set(44 * Math.cos(0.18 * n), 6 * Math.sin(0.63 * n), -63);
    mesh.rotation.set(n * 0.33, n * 0.37, n * 0.42);
    mesh.updateMatrixWorld();
    const f = sight(camera);
    const shown = mesh.intersectsFrustum(f);
    if (!shown) culled++;
    for (let i = 0; i < pos.count; i++) {
      vertex.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      if (f.containsPoint(vertex)) {
        visible++;
        assert.ok(shown);
      }
    }
  }
  assert.ok(visible > 300 && culled > 100);
});

test("Las calzadas ordinarias evitan el programa de paneles sin perder las marcas locales", () => {
  const make = (codes: number[], wear = false) => {
    const b = new Batch();
    for (const id of codes) {
      const n = b.xyz.length;
      b.tri([0, 0, 0], [1, 0, 0], [1, 0, 1], 0x343b40);
      b.pavement.add(n, b.xyz.length, id, 1, 0);
    }
    if (wear) b.wear = new T.DataTexture();
    const mesh = b.mesh(),
      m = mesh.material;
    const source = {
      ...T.ShaderLib.lambert,
      uniforms: {},
    } as unknown as Parameters<typeof m.onBeforeCompile>[0];
    m.onBeforeCompile(source, {} as T.WebGLRenderer);
    const out = { key: m.customProgramCacheKey(), frag: source.fragmentShader };
    mesh.geometry.dispose();
    m.dispose();
    return out;
  };
  const ordinary = make([-1, -2, -3, 10]);
  assert.doesNotMatch(ordinary.frag, /gcWear|vec4 drains/);
  const pavement = /if\(gcPaving\.x<-\.5 \|\| gcPaving\.x>11\.5\)/;
  assert.match(ordinary.frag, pavement);
  assert.match(
    ordinary.frag,
    /outgoingLight\+=gcDusk\*diffuseColor\.rgb.*pool/,
  );
  assert.deepEqual(make([11, 12, 18]), ordinary);
  const detailed = make([1, -4]);
  assert.notEqual(detailed.key, ordinary.key);
  assert.match(detailed.frag, /gcWearBounds/);
  assert.match(detailed.frag, pavement);
  assert.deepEqual(make([-10, 3]), detailed);
  assert.deepEqual(make([-2], true), detailed);
});

test("Mobiliario · cada triángulo se conserva una vez y las diagonales mantienen ambos extremos visibles", () => {
  const g = new T.BufferGeometry(),
    a = new Float32Array(90000 * 3);
  for (let i = 0; i < 30000; i++) {
    const x = i < 100 ? 220 : i % 2 ? 110 : -110;
    a.set([x, 3, -40, x + 1, 3, -40, i === 1 ? -130 : x, 4, -42], 9 * i);
  }
  const p = new T.BufferAttribute(a, 3);
  g.setAttribute("position", p);
  const m = new T.Mesh(g, new T.MeshLambertMaterial());
  m.castShadow = true;
  m.receiveShadow = true;
  m.layers.set(2);
  m.name = "Parque";
  divideStreet(m);
  assert.equal(m.children.length, 1);
  const seen = new Uint8Array(30000),
    v = new T.Vector3();
  const camera = new T.PerspectiveCamera(54, 1, 0.1, 80);
  camera.position.x = -130;
  let seam = false;
  for (const part of [m, ...m.children] as T.Mesh[]) {
    const local = part.geometry;
    assert.equal(local.attributes.position, p);
    assert.equal(part.name, m.name);
    assert.equal(m.material, part.material);
    assert.equal(part.layers.mask, m.layers.mask);
    assert.ok(part.castShadow && part.receiveShadow);
    const index = local.index!.array;
    for (let i = 0; i < index.length; i += 3) {
      const tri = index[i] / 3;
      seen[tri]++;
      for (let k = 0; k < 3; k++) {
        assert.equal(index[i + k], tri * 3 + k);
        assert.ok(
          local.boundingBox!.containsPoint(
            v.fromBufferAttribute(p, index[i + k]),
          ),
        );
      }
      if (tri === 1) seam = part.intersectsFrustum(sight(camera));
    }
  }
  assert.ok(seam);
  assert.ok(seen.every((n) => n === 1));
});

test("en la carga de la GC-23 cada formato de calle llega al espejo y se recupera el recorte", () => {
  const mesh = (n: number) => {
    const b = new Batch();
    for (let i = 0; i < n; i++)
      b.tri([1, 0, 0], [1, 1, 1], [1, 0, 1], 0x777777);
    const m = b.mesh();
    m.layers.set(1);
    return m;
  };
  const root = new T.Group(),
    big = mesh(5),
    small = mesh(2),
    smooth = mesh(4),
    cover = mesh(1);
  cover.layers.set(2);
  cover.frustumCulled = false;
  smooth.geometry.setAttribute(
    "gcSmooth",
    new T.BufferAttribute(new Int8Array(48), 4, true),
  );
  const other = new T.Mesh(),
    hidden = mesh(1);
  hidden.visible = false;
  root.add(big, small, smooth, cover, other, hidden);
  const initial = root.children.map((m) => [
    m.frustumCulled,
    m.layers.mask,
    m.visible,
  ]);
  const check = () => {
    assert.deepEqual(
      root.children.map((m) => m.frustumCulled),
      [true, false, false, false, true, true],
    );
    assert.deepEqual(
      root.children.map((m) => m.layers.mask),
      [2, 2, 2, 4, 1, 2],
    );
  };
  prepareStreetViews(root, check);
  assert.throws(
    () =>
      prepareStreetViews(root, () => {
        check();
        throw Error("carga");
      }),
    /carga/,
  );
  assert.deepEqual(
    root.children.map((m) => [m.frustumCulled, m.layers.mask, m.visible]),
    initial,
  );
});

test("Cada espejo y foco reutiliza la caja sólo mientras no cambie la transformación del sector", () => {
  const mesh = new T.Mesh(new T.BoxGeometry(31, 2, 8));
  streetBounds(mesh, 0.04);
  const box = mesh.geometry.boundingBox!.clone().expandByScalar(0.04);
  const cams = [
    new T.PerspectiveCamera(43, 1.3, 0.15, 113),
    new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 80),
  ];
  cams[1].rotation.y = 0.9;
  const views = cams.map(sight);
  let yes = 0;
  for (let i = 0; i < 600; i++) {
    mesh.position.set(
      45 * Math.cos(i * 0.108),
      7 * Math.sin(i * 0.08),
      34 * Math.sin(i * 0.12) - 9,
    );
    mesh.rotation.set(i % 4 === 0 ? 0.8 : 0, i % 5 === 0 ? i * 0.08 : 0, 0);
    mesh.scale.set(1, i % 7 === 0 ? 1.8 : 1, 1);
    mesh.updateMatrixWorld();
    const w = box.clone().applyMatrix4(mesh.matrixWorld);
    for (const f of [...views, views[0]]) {
      const visible = f.intersectsBox(w);
      assert.equal(mesh.intersectsFrustum(f), visible);
      if (visible) yes++;
    }
  }
  assert.ok(yes > 100 && yes < 1700);
});
