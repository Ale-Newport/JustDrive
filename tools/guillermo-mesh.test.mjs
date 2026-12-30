import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { net } from "../tests/network-fixture.ts";
import { Batch } from "../apps/web/world.ts";
import { pilarScene } from "../apps/web/pilar.ts";
import { checkGuillermo } from "./check-guillermo.mjs";

test("Guillermo · los centros y los dos bordes de cada franja, el paseo y los dos rebajes quedan sobre la malla de calle", (t) => {
  for (const quality of [0, 2]) {
    const sectors = new Map();
    for (const x of [46400, 46560]) {
      const b = new Batch(),
        group = new T.Group();
      pilarScene(
        b,
        new Batch(),
        net,
        (u, v) => u >= x && u < x + 160 && v >= 10080 && v < 10240,
        [],
        0x343b40,
        group,
        quality,
        new T.Uniform(new T.Vector3()),
      );
      if (!b.xyz.length) continue;
      const mesh = b.mesh();
      mesh.name = "street-ground";
      group.add(mesh);
      sectors.set(x, group);
    }
    const { samples, errors, gaps } = checkGuillermo({ sectors }, net);
    t.diagnostic(
      JSON.stringify({ quality, samples, errors, gaps: gaps.slice(0, 3) }),
    );
    assert.equal(gaps.length, 0);
    assert.ok(Object.values(samples).reduce((a, b) => a + b, 0) > 3000);
  }
});
