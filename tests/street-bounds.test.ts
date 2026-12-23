import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { streetBounds } from "../apps/web/street-bounds.ts";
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
  assert.match(ordinary.frag, /if\(gcPaving.x<-.5\)/);
  const detailed = make([1, -4]);
  assert.notEqual(detailed.key, ordinary.key);
  assert.match(detailed.frag, /gcWearBounds/);
  assert.match(detailed.frag, /if\(gcPaving.x<-.5\)/);
  assert.deepEqual(make([-10, 3]), detailed);
  assert.deepEqual(make([-2], true), detailed);
});
