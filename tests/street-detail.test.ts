import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { StreetDetail, crownDetail } from "../apps/web/street-detail.ts";
import { FrameBudget, sceneScale } from "../apps/web/frame-budget.ts";
import { Glazing } from "../apps/web/facade.ts";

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
    assert.deepEqual(g.drawRange, { start: 0, count: original.length });
    assert.deepEqual(
      Array.from(g.index!.array.slice(0, original.length)),
      original,
    );
  }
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
