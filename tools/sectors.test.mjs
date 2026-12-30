import test from "node:test";
import assert from "node:assert/strict";
import { splitLink, pairedRoutes, corridorEvidence } from "./sectors.mjs";
import { readFileSync } from "node:fs";

test("Sectores · la capa de túneles distingue los extremos y rechaza ejes recolocados o pasadas sin terminar", () => {
  const record = JSON.parse(
    readFileSync(
      new URL("../docs/gc23-corredor-45.json", import.meta.url),
      "utf8",
    ),
  );
  const net = {
    gc23: { byEdge: new Set(Object.keys(record.geometry).map(Number)) },
    way: (e) => [record.geometry[e][0], "", "GC-23"],
    from: (e) => [e, 1],
    to: (e) => [e, 3],
    node: ([e, i]) => ({
      x: record.geometry[e][i],
      z: record.geometry[e][i + 1],
    }),
  };
  const map = corridorEvidence(net, record);
  assert.equal(Object.keys(map).length, 11);
  assert.equal(Object.values(map).filter((v) => v.end).length, 4);
  assert.equal(Object.values(map).filter((v) => v.covered).length, 4);
  assert.deepEqual(map[7892], { dir: "south", end: false, covered: true });
  assert.equal(map[208424].dir, "north");
  const copy = structuredClone(record);
  copy.runs.final.north.done = false;
  assert.deepEqual(corridorEvidence(net, copy), {});
  copy.runs.final.north.done = true;
  copy.geometry[7892][3] += 1;
  assert.deepEqual(corridorEvidence(net, copy), {});
  net.gc23.byEdge.delete(208424);
  assert.deepEqual(corridorEvidence(net, record), {});
});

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

test("Sectores · el plano corta el eje en el borde y conserva la orientación de cada parte", () => {
  const links = [];
  splitLink(1020, 970, 940, 1090, (x, z, d, a, b, c, e) => {
    assert.ok(Math.abs(Math.hypot(c - a, e - b) - d) < 1e-8);
    links.push([x, z, a, b, c, e]);
  });
  assert.deepEqual(links, [
    [1, 0, 1020, 970, 1000, 1000],
    [0, 1, 1000, 1000, 940, 1090],
  ]);
  let last;
  splitLink(801, 1020, 2580, 819, (x, z, d, a, b, c, e) => {
    if (last) assert.deepEqual([a, b], last);
    last = [c, e];
    for (const n of [a - 1000 * x, b - 1000 * z, c - 1000 * x, e - 1000 * z])
      assert.ok(n >= -1e-8 && n < 1000 + 1e-8);
  });
  assert.deepEqual(last, [2580, 819]);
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
