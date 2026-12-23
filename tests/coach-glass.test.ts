import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { CoachGlass, coachSweep } from "../apps/web/coach-glass.ts";
import { lineDisplay } from "../core/transit.ts";

test("Guagua · brazos paralelos y escobillas dentro del parabrisas, incluso al cambiar de sentido", () => {
  const rig = new CoachGlass(new T.MeshBasicMaterial(), () => {});
  assert.equal(lineDisplay(-1).destination, "En pruebas");
  let low = Infinity,
    high = -Infinity,
    delta = 0;
  let previous = 0;
  for (let n = 0; n < 600; n++) {
    const t = n / 120;
    const sweep = coachSweep(t, 2, true);
    rig.update(t, 2, true, 0.55);
    assert.ok(rig.film.visible);
    assert.equal(rig.film.material.uniforms.phase.value, sweep.phase);
    assert.equal(rig.film.material.uniforms.illumination.value, 0.55);
    if (n) delta = Math.max(delta, Math.abs(sweep.x - previous));
    previous = sweep.x;
    high = Math.max(high, sweep.x);
    low = Math.min(low, sweep.x);
    for (const [j, arm] of rig.arms.entries()) {
      const blade = rig.rubbers[j >> 1];
      assert.ok(Math.abs(blade.position.x) + 0.011 < 1.035);
      assert.ok(Math.abs(blade.position.y) + 0.503 < 0.705);
      assert.equal(blade.rotation.z, 0);
      arm.updateMatrix();
      const p = new T.Vector3(0, 0.772, 0).applyMatrix4(arm.matrix);
      assert.ok(
        Math.abs(p.x - blade.position.x - (j % 2 ? 1 : -1) * 0.024) < 1e-6,
      );
      assert.ok(Math.abs(p.y - blade.position.y) < 1e-6);
    }
  }
  assert.ok(high - low > 0.95 && delta < 0.017);
  rig.update(11, 2, false, 1);
  assert.ok(!rig.film.visible);
  assert.equal(rig.film.material.uniforms.phase.value, 0);
});
