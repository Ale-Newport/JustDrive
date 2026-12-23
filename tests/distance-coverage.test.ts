import test from "node:test";
import assert from "node:assert/strict";
import { MeshLambertMaterial, ShaderMaterial } from "three";
import { distanceCoverage } from "../apps/web/distance-coverage.ts";

test("Horizonte · una misma fachada alterna entre HDR, pantalla y retrovisores sin heredar el muestreo", () => {
  for (const mat of [new MeshLambertMaterial(), new ShaderMaterial()]) {
    const mask = distanceCoverage(mat);
    assert.ok(mat.alphaToCoverage);
    let target: { samples: number } | null = null,
      queries = 0;
    const renderer = {
      getContextAttributes: () => {
        queries++;
        return { antialias: true };
      },
      getRenderTarget: () => target,
    };
    const prepare = mat.onBeforeRender as unknown as (
      r: typeof renderer,
    ) => void;
    for (const n of [4, 0, 2, 1, -1, 0, -1, 4]) {
      target = n === -1 ? null : { samples: n };
      prepare(renderer);
      assert.equal(mask.value, n > 1 || n === -1);
    }
    assert.equal(queries, 1);
    target = null;
    prepare({
      ...renderer,
      getContextAttributes: () => ({ antialias: false }),
    });
    assert.equal(mask.value, false);
    mat.dispose();
  }
});
