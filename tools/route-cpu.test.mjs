import test from "node:test";
import assert from "node:assert/strict";
import { sampleSummary } from "./route-cpu.mjs";

test("CPU · las llamadas a la biblioteca se atribuyen al llamante más cercano sin duplicar la recursión", () => {
  const node = (id, key, children = [], project = true) => ({
    id,
    callFrame: { key, project },
    children,
  });
  const data = sampleSummary(
    {
      nodes: [
        node(1, "(root)", [2, 6], false),
        node(2, "simular", [3, 5]),
        node(3, "dibujar", [4]),
        node(4, "three", [], false),
        node(5, "simular"),
        node(6, "(idle)", [], false),
      ],
      samples: [4, 4, 4, 3, 2, 5, 6],
    },
    (x) => x,
  );
  assert.equal(data.samples, 7);
  assert.deepEqual(Object.fromEntries(data.inclusive), {
    simular: 6,
    dibujar: 4,
  });
  assert.deepEqual(Object.fromEntries(data.caller), {
    simular: 2,
    dibujar: 4,
    "(external)": 1,
  });
  assert.deepEqual(Object.fromEntries(data.self), {
    simular: 2,
    dibujar: 1,
    three: 3,
    "(idle)": 1,
  });
});
