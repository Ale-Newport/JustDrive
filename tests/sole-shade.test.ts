import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4, Vector3 } from "three";
import { SoleShade } from "../apps/web/sole-shade.ts";
import { streetGait } from "../apps/web/street-gait.ts";

test("Sombra de contacto · sigue la rampa y se desvanece al levantar el zapato", () => {
  const shade = new SoleShade();
  const slope = (x: number, z: number) => 0.06 * x - 0.09 * z;
  const foot = streetGait(0, false, 1, 1, slope).left;
  const p = { x: 2, z: 3, yaw: Math.PI / 2 };
  shade.prepare(true);
  assert.ok(shade.mesh.visible);
  shade.prepare(false);
  assert.ok(!shade.mesh.visible);
  shade.begin();
  for (const rise of [0, 0.0625, 0.13])
    shade.add(p, 14, { ...foot, soleY: foot.soleY + rise }, 1, 1, slope, 0.7);
  shade.add(p, 14, foot, 1, 1, slope, 0);
  shade.end();
  assert.ok(shade.mesh.visible);
  assert.equal(shade.mesh.layers.mask, 2);
  assert.equal(shade.mesh.count, 2);
  const attr = shade.mesh.geometry.getAttribute("weight");
  assert.ok(Math.abs(attr.getX(0) - 0.7) < 1e-6);
  assert.ok(Math.abs(attr.getX(1) - 0.175) < 1e-6);
  const m = new Matrix4();
  shade.mesh.getMatrixAt(0, m);
  for (const x of [-0.5, 0, 0.5])
    for (const y of [-0.5, 0, 0.5]) {
      const pt = new Vector3(x, y, 0).applyMatrix4(m);
      assert.ok(Math.abs(pt.y - 14.003 - slope(pt.z - p.z, p.x - pt.x)) < 1e-6);
    }
  shade.begin();
  for (let i = 0; i < 32; i++) shade.add(p, 14, foot, 1, 1, slope, 1);
  shade.end();
  assert.equal(shade.mesh.count, 28);
  shade.begin();
  shade.end();
  assert.equal(shade.mesh.count, 0);
  assert.ok(!shade.mesh.visible);
});
