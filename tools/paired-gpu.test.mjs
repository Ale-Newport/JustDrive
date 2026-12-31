import test from "node:test";
import assert from "node:assert/strict";
import { pairedDraws, pairedStats, pairedOpaqueSort } from "./paired-gpu.mjs";
import { WebGLRenderList } from "three/src/renderers/webgl/WebGLRenderLists.js";

test("Comparación de GPU · el control ocupa el lugar del material original en la lista de Three", () => {
  const material = { id: 5 },
    clone = { id: 1000 };
  const sort = pairedOpaqueSort(material, clone);
  for (const reversedDepth of [false, true]) {
    const ids = (use, compare) => {
      const list = WebGLRenderList();
      list.init();
      for (let id = 540; id >= 1; id--) {
        const obj = {
          id,
          renderOrder: id % 3,
          isInstancedMesh: id % 4 === 0,
          isSkinnedMesh: id % 13 === 2,
        };
        const mat =
          id % 5 === 0
            ? use
            : id % 11 === 1
              ? material
              : { id: id % 2 ? 7 : 2 };
        list.push(obj, {}, mat, id % 7 === 0 ? 1 : 0, id % 4, null, {
          reversedDepth,
        });
      }
      list.sort(compare);
      return list.opaque.map((i) => i.id);
    };
    const expected = ids(material);
    assert.notDeepEqual(ids(clone), expected);
    assert.deepEqual(ids(material, sort), expected);
    assert.deepEqual(ids(clone, sort), expected);
  }
});

test("Comparación de GPU · alterna el orden y recupera las consultas diferidas incluso al interrumpir", async (t) => {
  const pending = new Set();
  let frame = 0,
    active,
    draws = 0,
    interrupted = false;
  const gl = {
    QUERY_RESULT_AVAILABLE: 1,
    QUERY_RESULT: 2,
    getParameter: () => interrupted,
    createQuery() {
      const q = { frame };
      pending.add(q);
      return q;
    },
    beginQuery(_, q) {
      assert.equal(active, undefined);
      active = q;
    },
    endQuery() {
      active = undefined;
    },
    getQueryParameter(q, key) {
      assert.ok(pending.has(q));
      if (key === 1) return frame >= q.frame + 3;
      assert.ok(frame >= q.frame + 3);
      return q.ns;
    },
    deleteQuery(q) {
      assert.ok(pending.delete(q));
    },
  };
  const original = globalThis.requestAnimationFrame;
  t.after(() => {
    if (original) globalThis.requestAnimationFrame = original;
    else delete globalThis.requestAnimationFrame;
  });
  globalThis.requestAnimationFrame = (resolve) => resolve(++frame);
  const timer = { TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 };
  const samples = await pairedDraws(gl, timer, (current) => {
    draws++;
    if (active) active.ns = 1000000 + draws * 1000 - (current ? 100000 : 0);
  });
  assert.equal(draws, 216);
  assert.equal(pending.size, 0);
  const result = pairedStats(samples);
  assert.equal(result.current.count, 96);
  assert.equal(result.control.count, 96);
  assert.equal(result.pairedMs.median, -0.1);
  assert.equal(result.pairedMs.p95, -0.099);
  assert.throws(() => pairedStats(samples.slice(1)), /Faltan muestras/);
  const invalid = samples.slice();
  invalid[0] = invalid[1];
  assert.throws(() => pairedStats(invalid), /Par de GPU/);
  await assert.rejects(
    pairedDraws(gl, timer, () => {
      if (active) interrupted = true;
    }),
    /interrumpida/,
  );
  assert.equal(pending.size, 0);
});
