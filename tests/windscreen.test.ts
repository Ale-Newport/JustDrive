import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { front, pane } from "../apps/web/door-glass.ts";
import { blades, windscreen } from "../apps/web/weather.ts";
import { pivots, heel, tip, sweepBase, sweepLimit } from "../core/wipers.ts";

test("Parabrisas · los montantes coinciden con el cristal y el agua llega desde el salpicadero al techo", () => {
  const mesh = windscreen();
  mesh.updateMatrixWorld(true);
  const position = mesh.geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    assert.ok(Math.abs(Math.abs(position.getX(i)) - front.side(y)) < 1e-6);
    assert.ok(Math.abs(position.getZ(i) - front.depth(y)) < 1e-6);
  }
  assert.ok(front.top + mesh.position.y > 0.335);
  assert.ok(front.bottom < pane.bottom && front.top > pane.top);
  // Project through the opening, including just below the headliner at
  // z = -0.65. The former vertical rectangle missed the upper rows.
  for (const x of [0, 0.705]) {
    for (const eye of [-0.045, 0, 0.045]) {
      const origin = new T.Vector3(x, eye, 0);
      for (const depth of [-0.06, 0, 0.06]) {
        origin.z = depth;
        for (let i = 0; i <= 24; i++) {
          const ray = new T.Vector3(x, -0.15 + (0.48 * i) / 24, -0.65)
            .sub(origin)
            .normalize();
          const hit = new T.Raycaster(origin, ray).intersectObject(
            mesh,
            false,
          )[0];
          assert.ok(hit, JSON.stringify({ x, eye, depth, i }));
          const p = mesh.worldToLocal(hit.point);
          assert.ok(Math.abs(p.z - front.depth(p.y)) < 1e-6);
        }
      }
    }
  }
});

test("Parabrisas · talón y punta de ambas escobillas siguen el mismo arco en la malla y en la película", () => {
  const cabin = new T.Group();
  const mat = new T.MeshBasicMaterial();
  const mesh = windscreen(false);
  cabin.add(mesh);
  const arms = blades(cabin, mat, mat);
  for (let i = 0; i <= 120; i++) {
    const angle = sweepBase + (sweepLimit * i) / 120;
    for (const arm of arms) arm.rotation.z = angle;
    cabin.updateMatrixWorld(true);
    for (const [j, arm] of arms.entries()) {
      const rubber = arm.children.at(-1)! as T.Mesh<T.BoxGeometry>;
      const { width, depth } = rubber.geometry.parameters;
      for (const sign of [-1, 1]) {
        const end = rubber.localToWorld(
          new T.Vector3((sign * width) / 2, 0, -depth / 2),
        );
        const p = mesh.worldToLocal(end);
        const r = sign < 0 ? heel : tip;
        assert.ok(Math.abs(p.z - front.depth(p.y)) < 1e-6);
        assert.ok(
          Math.abs(p.x + mesh.position.x - pivots[j] - r * Math.cos(angle)) <
            1e-6,
        );
        assert.ok(
          Math.abs((p.y - front.pivot) * front.stretch - r * Math.sin(angle)) <
            1e-6,
        );
        assert.ok(
          Math.abs(p.x) <= front.side(p.y) &&
            p.y <= front.top &&
            p.y >= front.bottom,
        );
      }
    }
  }
});
