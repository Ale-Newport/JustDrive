import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { StreetDetail, crownDetail } from "../apps/web/street-detail.ts";
import {
  FrameBudget,
  FrameHistory,
  sceneScale,
} from "../apps/web/frame-budget.ts";
import { Glazing } from "../apps/web/facade.ts";
import { trafficVisibility } from "../apps/web/traffic-visibility.ts";

test("Resolución interna · ignorar pausas y tirones aislados, bajar por carga sostenida y recuperar despacio", () => {
  const budget = new FrameBudget();
  let time = 0;
  const tick = (ms: number, n: number) => {
    while (n-- > 0) budget.frame((time += ms));
    return budget.scale;
  };
  tick(16.66, 50);
  tick(98, 1);
  tick(16.66, 75);
  tick(700, 1);
  assert.equal(budget.scale, 1);
  assert.equal(tick(21, 46), 0.8);
  assert.equal(tick(21, 52), 0.72);
  assert.equal(tick(16.66, 530), 0.72);
  assert.equal(tick(16.66, 130), 0.8);
  assert.equal(tick(8.33, 860), 1);
  assert.equal(sceneScale(1280, 720, 0.72), 1);
  assert.equal(sceneScale(560, 320, 0.72), 1);
  assert.equal(sceneScale(1920, 1080, 0.72), 0.72);
  assert.equal(sceneScale(900, 1700, 0.72), 0.8);
});

test("El detalle de los espejos depende de la fachada más próxima y respeta el origen móvil", () => {
  const main = new T.PerspectiveCamera(),
    mirror = main.clone();
  mirror.userData.streetOverview = 46;
  const full = new T.Mesh(
      new T.BoxGeometry(100, 10, 5).translate(45123, 230, 11003),
    ),
    proxy = new T.Mesh(new T.BoxGeometry()),
    block = new StreetDetail(full, proxy);
  block.position.set(-45040, -225, -11003);
  block.updateMatrixWorld(true);
  block.update(mirror);
  assert.ok(full.visible && !proxy.visible);
  block.position.x += 30;
  block.updateMatrixWorld(true);
  block.update(mirror);
  assert.ok(!full.visible && proxy.visible);
  block.update(main);
  assert.ok(full.visible && !proxy.visible);
  block.update(mirror);
  assert.ok(!full.visible && proxy.visible);
});

test("Copas · mismo contorno, UV y vértice alto para cada fotograma secundario", () => {
  for (const steps of [2, 3]) {
    const mesh = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1, steps, steps),
      new T.MeshBasicMaterial(),
      1,
    );
    const g = mesh.geometry,
      p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++)
      p.setZ(i, 0.115 - 0.47 * (p.getX(i) ** 2 + p.getY(i) ** 2));
    g.computeVertexNormals();
    const original = Array.from(g.index!.array);
    crownDetail(mesh, steps);
    const camera = new T.PerspectiveCamera();
    camera.userData.streetOverview = 28;
    const args = [
      {} as T.WebGLRenderer,
      new T.Scene(),
      camera,
      g,
      mesh.material,
      new T.Group(),
    ] as const;
    mesh.onBeforeRender(...args);
    const reduced = Array.from(g.index!.array.slice(g.drawRange.start));
    assert.equal(g.drawRange.count, 12);
    assert.equal(new Set(reduced).size, 5);
    for (let i = 2; i < 12; i += 3) {
      const j = reduced[i];
      assert.ok(Math.abs(g.getAttribute("position").getZ(j) - 0.115) < 1e-6);
      assert.equal(g.getAttribute("uv").getX(j), 0.5);
      assert.equal(g.getAttribute("uv").getY(j), 0.5);
    }
    mesh.onAfterRender(...args);
    const shadow = (light: T.Camera) =>
      [args[0], args[1], camera, light, g, mesh.material, args[5]] as const;
    mesh.onBeforeShadow(...shadow(camera));
    assert.equal(g.drawRange.count, 12);
    mesh.onAfterShadow(...shadow(camera));
    const sun = new T.OrthographicCamera();
    mesh.onBeforeShadow(...shadow(sun));
    assert.equal(g.drawRange.count, original.length);
    mesh.onAfterShadow(...shadow(sun));
    assert.deepEqual(g.drawRange, { start: 0, count: original.length });
    assert.deepEqual(
      Array.from(g.index!.array.slice(0, original.length)),
      original,
    );
  }
});

test("Tráfico · los espejos no pierden vehículos ni mezclan colores al volver de una cámara vacía", () => {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(2, 2, 4),
    new T.MeshStandardMaterial(),
    4,
  );
  const pose = new T.Matrix4(),
    paint = new T.Color();
  mesh.setColorAt(0, paint);
  const store = trafficVisibility(mesh);
  const offsets = [
    [0, 15],
    [0, -15],
    [0, 30],
    [99, -15],
  ];
  for (const [i, [x, z]] of offsets.entries()) {
    mesh.setMatrixAt(
      i,
      pose.makeRotationY(i * 0.2).setPosition(45800 + x, 172, 11190 + z),
    );
    mesh.setColorAt(i, paint.setRGB((i + 1) / 4, 0, 0));
  }
  mesh.position.set(-45800, -172, -11190);
  mesh.updateMatrixWorld();
  store();
  const cam = new T.PerspectiveCamera(54, 1, 0.1, 80);
  function draw(yaw: number, expected: number[]) {
    cam.rotation.y = yaw;
    cam.updateMatrixWorld();
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(
        cam.projectionMatrix,
        cam.matrixWorldInverse,
      ),
    );
    assert.equal(mesh.intersectsFrustum(frustum), !!expected.length);
    assert.equal(mesh.count, expected.length);
    for (const [j, id] of expected.entries()) {
      mesh.getColorAt(j, paint);
      mesh.getMatrixAt(j, pose);
      assert.equal(paint.r, (id + 1) / 4);
      assert.equal(pose.elements[14], 11190 + offsets[id][1]);
    }
  }
  draw(0, [1]);
  draw(Math.PI / 2, []);
  draw(Math.PI, [0, 2]);
  draw(0, [1]);
  mesh.count = 1;
  mesh.setMatrixAt(0, pose.makeTranslation(45800, 172, 11205));
  mesh.setColorAt(0, paint.setRGB(0.25, 0, 0));
  store();
  draw(Math.PI, [0]);
  draw(0, []);
  mesh.count = 0;
  store();
  draw(Math.PI, []);
});

test("Escaparates · las cotas del vidrio se recuperan en centímetros incluso bajo el nivel del local", () => {
  const g = new T.BufferGeometry().setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(36), 3),
  );
  const glazing = new Glazing();
  glazing.display(0, 1, 0, -3.38, 4.05);
  glazing.pane(18, 1, 0);
  glazing.bind(g);
  const p = g.getAttribute("pane");
  for (let i = 0; i < 6; i++) {
    assert.equal(Math.round(Math.abs(p.getX(i)) * 32767) - 16385, -338);
    assert.equal(Math.round(Math.abs(p.getY(i)) * 32767) - 16385, 405);
    assert.equal(Math.abs(p.getX(i + 6)), 1);
  }
});

test("Pausa · informa del intervalo largo, descarta el tiempo en pausa y conserva las 240 muestras recientes", () => {
  const h = new FrameHistory();
  h.frame(0);
  assert.equal(h.read(), undefined);
  for (let i = 1; i <= 19; i++) h.frame(10 * i);
  h.frame(400);
  assert.deepEqual(h.read(), { count: 20, rate: 50, p95: 10, longest: 210 });
  assert.match(h.label(), /50,0 FPS/);
  h.interrupt();
  h.frame(20000);
  assert.equal(h.read()!.longest, 210);
  for (let i = 1; i <= 240; i++) h.frame(20000 + i * 20);
  assert.deepEqual(h.read(), { count: 240, rate: 50, p95: 20, longest: 20 });
});
