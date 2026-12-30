import test from "node:test";
import assert from "node:assert/strict";
import { splitLink, pairedRoutes } from "./sectors.mjs";

test("Sectores · las longitudes suman lo mismo en ambos sentidos y al cruzar esquinas", () => {
  function tally(a, b, c, d) {
    const sums = new Map();
    splitLink(a, b, c, d, (x, z, length) => {
      assert.ok(length > 0);
      const id = x + "," + z;
      assert.ok(!sums.has(id));
      sums.set(id, length);
    });
    assert.ok(
      Math.abs(
        [...sums.values()].reduce((s, r) => s + r, 0) -
          Math.hypot(a - c, b - d),
      ) < 1e-8,
    );
    return sums;
  }
  const along = tally(1000, 0, 1000, 3000);
  assert.deepEqual([...along.keys()], ["1,0", "1,1", "1,2"]);
  for (const d of along.values()) assert.ok(Math.abs(d - 1000) < 1e-8);
  assert.equal(tally(0, 0, 0, 0).size, 0);
  assert.equal(tally(0, 0, 2000, 2000).size, 2);
  for (const [a, b, c, d] of [
    [152, 1000, 4000, 4000],
    [0, 157, 45000, 12888],
    [330.1, -13, 1027, 7305.5],
    [1500, 1000, 100, 1000],
  ]) {
    const f = tally(a, b, c, d),
      r = tally(c, d, a, b);
    assert.equal(f.size, r.size);
    for (const [k, v] of f) assert.ok(Math.abs(v - r.get(k)) < 1e-8);
  }
});

test("Sectores · no se cuenta dos veces un tramo ni se acepta una ruta divergente o incompleta", () => {
  const dry = [
    {
      goal: "Hoya",
      wet: false,
      arrived: true,
      resets: 0,
      lastIndex: 2,
      segments: 3,
      route: [1, 3, -1],
    },
  ];
  const wet = [{ ...dry[0], wet: true }];
  assert.deepEqual(pairedRoutes(dry, wet, 3), new Set([1, 3]));
  for (const change of [
    { route: [1, 2, -1] },
    { lastIndex: 1 },
    { resets: 1 },
    { arrived: false },
    { goal: "Arucas" },
  ])
    assert.throws(() => pairedRoutes(dry, [{ ...wet[0], ...change }], 3));
  assert.throws(() => pairedRoutes(dry, wet, 2));
  assert.throws(() => pairedRoutes([...dry, ...dry], [...wet, ...wet], 3));
});
