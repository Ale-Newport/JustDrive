import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  DrawSpan,
  terrainSpan,
  shopSpan,
  sectorSpan,
} from "../apps/web/draw-span.ts";
import { clipBasin } from "../apps/web/weather.ts";
import { packPanels } from "../apps/web/pack-panels.ts";

test("Relieve · cada triángulo omitido queda fuera de un plano de recorte, incluso desde la calzada reflejada", () => {
  const grid = new T.PlaneGeometry(1, 1, 71, 63);
  const p = grid.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = ((i % 72) - 36) * 25,
      z = (Math.floor(i / 72) - 32) * 25;
    p.setXYZ(
      i,
      45425 + x,
      119 + 30 * Math.sin(x * 0.02) * Math.cos(z * 0.007),
      11830 + z,
    );
  }
  const span = new DrawSpan(terrainSpan(grid));
  const ids = grid.index!.array;
  const point = new T.Vector3(),
    world = new T.Matrix4(),
    vp = new T.Matrix4();
  const clip = new T.Frustum();
  let skipped = 0,
    kept = 0;
  for (let j = 0; j < 20; j++) {
    const cam =
      j % 5 === 0
        ? new T.OrthographicCamera(-58, 58, 43, -43, 0.1, 1300)
        : new T.PerspectiveCamera(54, 16 / 9, 0.15, 7500);
    const phi = (j * Math.PI) / 10;
    world.makeTranslation(
      -45425 + 20 * Math.sin(phi),
      -119,
      -11830 - 37 * Math.cos(phi),
    );
    const mirror = cam instanceof T.PerspectiveCamera && j % 2 === 1;
    cam.position.set(1, mirror ? -1.42 : 1.42, -3);
    cam.lookAt(106 * Math.cos(phi), mirror ? 16 : -16, 106 * Math.sin(phi));
    cam.updateMatrixWorld();
    if (mirror) clipBasin(cam, 0);
    span.select(grid, cam, world);
    const { start, count } = grid.drawRange;
    assert.equal(start % 3, 0);
    assert.equal(count % 3, 0);
    assert.ok(count > 0 && start + count <= ids.length);
    clip.setFromProjectionMatrix(
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    const masks = Array.from({ length: p.count }, (_, i) => {
      point.fromBufferAttribute(p, i).applyMatrix4(world);
      return clip.planes.reduce(
        (mask, plane, k) =>
          mask | (plane.distanceToPoint(point) < 0 ? 1 << k : 0),
        0,
      );
    });
    for (let i = 0; i < ids.length; i += 3) {
      if (i >= start && i < start + count) {
        kept++;
        continue;
      }
      skipped++;
      assert.ok(masks[ids[i]] & masks[ids[i + 1]] & masks[ids[i + 2]]);
    }
  }
  assert.ok(skipped > 18000 && kept > skipped);
});

test("Centros comerciales · los escaparates a la vista conservan ambos extremos y la sombra ignora la niebla", () => {
  const positions: number[] = [];
  for (const z of [-166, -60, -199]) {
    for (let j = 0; j < 384; j++)
      positions.push(
        10,
        -1,
        z,
        11,
        -1,
        z,
        11,
        1,
        z,
        11,
        1,
        z,
        10,
        1,
        z,
        10,
        -1,
        z,
      );
  }
  for (const pack of [false, true]) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    if (pack) packPanels(g);
    assert.equal(!!g.index, pack);
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
    mesh.castShadow = true;
    shopSpan(mesh);
    const scene = new T.Scene();
    scene.fog = new T.Fog(0xdddddd, 1, 61);
    const cam = new T.PerspectiveCamera(60, 1.3, 0.1, 500);
    cam.updateMatrixWorld();
    const gl = {} as T.WebGLRenderer;
    const args = [gl, scene, cam, g, mesh.material, new T.Group()] as const;
    mesh.onBeforeRender(...args);
    assert.deepEqual(g.drawRange, { start: 2304, count: 2304 });
    mesh.onAfterRender(...args);
    assert.deepEqual(g.drawRange, { start: 0, count: Infinity });
    const shadow = [
      gl,
      scene,
      cam,
      cam,
      g,
      mesh.material,
      new T.Group(),
    ] as const;
    mesh.onBeforeShadow(...shadow);
    assert.deepEqual(g.drawRange, { start: 0, count: 6912 });
    mesh.onAfterShadow(...shadow);
    assert.deepEqual(g.drawRange, { start: 0, count: Infinity });
    scene.fog.far = 31;
    mesh.onBeforeRender(...args);
    assert.deepEqual(g.drawRange, { start: 0, count: 0 });
    mesh.onAfterRender(...args);
    scene.fog.far = 100;
    mesh.onBeforeRender(...args);
    assert.deepEqual(g.drawRange, { start: 0, count: 6912 });
    mesh.onAfterRender(...args);
  }
});

test("Sectores · al cambiar de cámara y origen recorta sólo lo invisible y conserva rangos y callbacks ajenos", () => {
  for (const indexed of [true, false]) {
    const plane = new T.PlaneGeometry(200, 200, 32, 32);
    const g = indexed ? plane : plane.toNonIndexed();
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
    mesh.castShadow = true;
    mesh.userData.streetBatch = true;
    const scene = new T.Scene();
    scene.fog = new T.Fog(0xffffff, 0.1, 1);
    const cam = new T.OrthographicCamera(-16, 16, 16, -16, 1, 100);
    cam.position.set(0, 83, 10);
    cam.updateMatrixWorld();
    const gl = {} as T.WebGLRenderer;
    const args = [gl, scene, cam, g, mesh.material, new T.Group()] as const;
    const normal = mesh.onBeforeRender;
    g.setDrawRange(3, 1800);
    sectorSpan(mesh);
    assert.equal(mesh.onBeforeRender, normal);
    g.setDrawRange(0, Infinity);
    const hook = mesh.onAfterShadow;
    mesh.onAfterShadow = () => {};
    sectorSpan(mesh);
    assert.equal(mesh.onBeforeRender, normal);
    mesh.onAfterShadow = hook;
    sectorSpan(mesh);
    assert.notEqual(mesh.onBeforeRender, normal);
    for (const dy of [0, 166, 320, 0]) {
      mesh.position.y = dy;
      mesh.updateMatrixWorld();
      mesh.onBeforeRender(...args);
      const { start, count } = g.drawRange;
      assert.ok(count < 3 * 2048);
      if (!dy) assert.ok(count > 0 && start === 0);
      else if (dy === 166) assert.ok(start > 0 && start + count === 3 * 2048);
      else assert.equal(count, 0);
      mesh.onAfterRender(...args);
      assert.deepEqual(g.drawRange, { start: 0, count: Infinity });
      mesh.onBeforeShadow(gl, scene, cam, cam, g, mesh.material, new T.Group());
      assert.deepEqual(g.drawRange, { start, count });
      mesh.onAfterShadow(gl, scene, cam, cam, g, mesh.material, new T.Group());
      assert.deepEqual(g.drawRange, { start: 0, count: Infinity });
    }
  }
});

test("Sectores · la distancia radial del material no recorta la sombra ni se hereda de otra vista", () => {
  // The left and right ends lie beyond the fade radius even though
  // every triangle is in front of the camera and within its depth range.
  const xyz: number[] = [];
  for (const x of [-36, 0, 36]) {
    for (let i = 0; i < 640; i++) {
      const y = (i % 64) * 0.015,
        z = -10 - (i % 10) * 0.02;
      xyz.push(
        45400 + x,
        125 + y,
        11800 + z,
        45400 + x + 0.5,
        125 + y,
        11800 + z,
        45400 + x,
        125 + y + 0.2,
        11800 + z,
      );
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.computeBoundingBox();
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial());
  mesh.userData.streetPart = mesh.userData.streetFade = true;
  mesh.castShadow = true;
  const cam = new T.OrthographicCamera(-50, 50, 5, -5, 0.1, 80);
  const scene = new T.Scene(),
    gl = {} as T.WebGLRenderer;
  scene.fog = new T.Fog(0x777777, 2, 20);
  const args = [gl, scene, cam, geo, mesh.material, new T.Group()] as const;
  sectorSpan(mesh);
  const full = { start: 0, count: xyz.length / 3 };
  const verify = (wanted: { start: number; count: number }) => {
    mesh.onBeforeRender(...args);
    assert.deepEqual(geo.drawRange, wanted);
    mesh.onAfterRender(...args);
    assert.deepEqual(geo.drawRange, { start: 0, count: Infinity });
  };
  for (const shift of [0, 28, -19]) {
    mesh.position.set(-45400 + shift, -125, -11800);
    mesh.updateMatrixWorld();
    cam.position.x = shift;
    cam.updateMatrixWorld();
    verify({ start: 3 * 640, count: 3 * 640 });
    mesh.onBeforeShadow(gl, scene, cam, cam, geo, mesh.material, new T.Group());
    assert.deepEqual(geo.drawRange, full);
    mesh.onAfterShadow(gl, scene, cam, cam, geo, mesh.material, new T.Group());
    scene.fog.far = 9;
    verify({ start: 0, count: 0 });
    scene.fog.far = 20;
    mesh.material.fog = false;
    verify(full);
    mesh.material.fog = true;
    scene.overrideMaterial = mesh.material;
    verify(full);
    scene.overrideMaterial = null;
    cam.userData.wetRoad = true;
    verify({ start: 0, count: Infinity });
    cam.userData.wetRoad = false;
  }
});

test("Sectores · ocho triángulos por hoja distinguen extremos opuestos y conservan la última cara suelta", () => {
  // Eight triangles to either side. Their joint box would straddle
  // the view. Repeat past 8^4 to exercise a partially filled parent.
  const data: number[] = [];
  const tri = (x: number) =>
    data.push(
      45500 + x,
      125,
      11800,
      45501 + x,
      125,
      11800,
      45500 + x,
      126,
      11800,
    );
  for (let i = 0; i < 4160; i++) tri(i & 8 ? -72 : 72);
  for (let i = 0; i < 8; i++) tri(0);
  for (let i = 0; i < 512; i++) tri(i & 8 ? -72 : 72);
  tri(36);
  for (const indexed of [false, true]) {
    const g = new T.BufferGeometry();
    const source = indexed
      ? data.map(
          (_, i) => data[data.length - 3 - 3 * Math.floor(i / 3) + (i % 3)],
        )
      : data;
    g.setAttribute("position", new T.Float32BufferAttribute(source, 3));
    if (indexed)
      g.setIndex(
        Array.from(
          { length: data.length / 3 },
          (_, i) => data.length / 3 - 1 - i,
        ),
      );
    const mesh = new T.Mesh(g, new T.MeshLambertMaterial());
    mesh.userData.streetBatch = mesh.userData.streetFade = true;
    mesh.position.set(-45500, -125, -11800);
    mesh.updateMatrixWorld();
    sectorSpan(mesh);
    const cam = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 80);
    const args = [
      {} as T.WebGLRenderer,
      new T.Scene(),
      cam,
      g,
      mesh.material,
      new T.Group(),
    ] as const;
    for (const x of [0, 36, 180, 0]) {
      cam.position.set(x, 0, 10);
      cam.updateMatrixWorld();
      mesh.onBeforeRender(...args);
      const { start, count } = g.drawRange;
      if (x === 180) assert.equal(count, 0);
      else {
        const first = x === 36 ? 4680 : 4160,
          last = x === 36 ? 4681 : 4168;
        assert.ok(start <= 3 * first);
        assert.ok(start + count >= 3 * last);
        assert.ok(count <= 3 * 16);
        assert.ok(start + count <= data.length / 3);
      }
      mesh.onAfterRender(...args);
      assert.deepEqual(g.drawRange, { start: 0, count: Infinity });
    }
    cam.userData.wetRoad = true;
    mesh.onBeforeRender(...args);
    assert.deepEqual(g.drawRange, { start: 0, count: Infinity });
    mesh.material.dispose();
    g.dispose();
  }
});

test("Sectores · recorta solo huecos largos y recupera el rango antes de las siguientes vistas", () => {
  // In each of two gaps one 512-triangle group would be visible
  // if the renderer incorrectly used the camera of the previous pass.
  const source: number[] = [];
  for (const x of [0, 75, 75, 75, 0, 75, 75, 0, -80, -80, -80, -80, 0]) {
    for (let i = 0; i < 512; i++)
      source.push(x, 0, -8, x + 0.5, 0, -8, x, 1, -8);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(source, 3));
  geo.computeBoundingBox();
  const scene = new T.Scene();
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial());
  mesh.userData.streetBatch = mesh.userData.streetFade = mesh.castShadow = true;
  const eye = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 80);
  const tail: number[][] = [];
  const gl = {
    renderBufferDirect(
      camera: T.Camera,
      world: T.Scene,
      g: T.BufferGeometry,
      material: T.Material,
      object: T.Object3D,
      part: T.GeometryGroup,
    ) {
      assert.equal(camera, eye);
      assert.equal(world, scene);
      assert.equal(object, mesh);
      assert.equal(material, mesh.material);
      assert.equal(g, geo);
      assert.deepEqual(g.drawRange, { start: 0, count: Infinity });
      tail.push([part.start, part.count]);
    },
  } as unknown as T.WebGLRenderer;
  const args = [gl, scene, eye, geo, mesh.material, new T.Group()] as const;
  sectorSpan(mesh);
  const stride = 3 * 512;
  mesh.onBeforeRender(...args);
  assert.deepEqual(geo.drawRange, { start: 0, count: stride });
  mesh.onAfterRender(...args);
  assert.deepEqual(tail, [
    [4 * stride, 4 * stride],
    [12 * stride, stride],
  ]);
  mesh.onBeforeShadow(gl, scene, eye, eye, geo, mesh.material, new T.Group());
  assert.deepEqual(geo.drawRange, { start: 0, count: 13 * stride });
  mesh.onAfterShadow(gl, scene, eye, eye, geo, mesh.material, new T.Group());
  for (const wet of [true, false]) {
    eye.userData.wetRoad = wet;
    eye.position.x = -80;
    eye.updateMatrixWorld();
    mesh.onBeforeRender(...args);
    assert.deepEqual(
      geo.drawRange,
      wet
        ? { start: 0, count: Infinity }
        : { start: 8 * stride, count: 4 * stride },
    );
    mesh.onAfterRender(...args);
    assert.equal(tail.length, 2);
  }
  mesh.material.dispose();
  geo.dispose();
});
