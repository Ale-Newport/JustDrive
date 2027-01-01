import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4 } from "three";
import { canopyBatches, type Crown } from "../apps/web/canopy-batches.ts";

const place = (x: number, z: number) => new Matrix4().makeTranslation(x, 9, z);
test("Arbolado · una hilera corta o un grupo compacto no necesita más envíos", () => {
  assert.equal(
    canopyBatches(
      Array.from({ length: 1023 }, (_, k) => place(k, 0)),
      [],
    ),
    undefined,
  );
  assert.equal(
    canopyBatches(
      Array.from({ length: 5000 }, (_, k) => place(k % 55, 0)),
      [],
    ),
    undefined,
  );
});
test("Arbolado · se conserva cada rama y cada árbol queda entero incluso sobre los cortes", () => {
  const trees: Crown[] = [],
    cards: Matrix4[] = [];
  for (const x of [45415, 45573, 45494])
    for (const z of [11922, 12080, 12001]) {
      const start = cards.length;
      for (let i = 0; i < 270; i++)
        cards.push(place(x + 4 * Math.sin(i), z + 4 * Math.cos(i)));
      trees.push({ x, y: 9, z, radius: 5, start, end: cards.length });
      for (let i = 0; i < 13; i++) cards.push(place(x, z));
    }
  const groups = canopyBatches(cards, trees)!;
  assert.equal(groups.length, 4);
  assert.deepEqual(
    groups.flat().sort((a, b) => a - b),
    cards.map((_, i) => i),
  );
  for (const tree of trees) {
    const paths = groups.filter((ids) =>
      ids.some((k) => k >= tree.start && k < tree.end),
    );
    assert.equal(paths.length, 1);
    const inside = paths[0].filter((k) => k >= tree.start && k < tree.end);
    assert.deepEqual(
      inside,
      Array.from({ length: 270 }, (_, j) => j + tree.start),
    );
  }
});
test("Arbolado · agrupar un rincón pequeño no elimina instancias aisladas", () => {
  const cards = Array.from({ length: 2400 }, (_, k) =>
    place(k % 2 ? 70 : 0, k < 43 ? 80 : 0),
  );
  const rows = canopyBatches(cards, [])!;
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.flat().sort((a, b) => a - b),
    cards.map((_, i) => i),
  );
});
