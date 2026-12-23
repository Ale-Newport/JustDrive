import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Batch } from "../apps/web/world.ts";
import {
  streetLens,
  StreetLighting,
  streetPower,
  tunnelLens,
} from "../apps/web/street-lighting.ts";
import {
  avenues,
  avenueLamps,
  crossSection,
  lampSetback,
} from "../core/avenue.ts";
import { at } from "../core/light-frame.ts";
import rows from "../core/avenue-lamps.json";

test("El mismo color distingue pintura, óptica de farola y luz fija de túnel", () => {
  const b = new Batch();
  const color = 0xffefcd;
  for (const c of [color, streetLens(color), tunnelLens(color)])
    b.tri([0, 0, 0], [1, 0, 0], [0, 0, 1], c);
  for (let j = 0; j < 27; j += 3) {
    assert.equal(b.rgb[j], 1 + 2 * Math.floor(j / 9));
    assert.deepEqual(b.rgb.slice(j + 1, j + 3), b.rgb.slice(1, 3));
  }
  assert.equal(streetPower(-9), 1);
  assert.equal(streetPower(1), 0.5);
  assert.equal(streetPower(8), 0);
  for (let i = -30; i < 50; i++)
    assert.ok(streetPower(i / 10) > streetPower((i + 1) / 10));
});

function sources(field: StreetLighting, x: number, z: number) {
  const { origin, grid } = field;
  const col = Math.floor((x - origin.value.x) / 8);
  const row = Math.floor((z - origin.value.y) / 8);
  const data = grid.value.image.data as Float32Array;
  const idx = 4 * (100 * row + col);
  const first = data[idx],
    count = data[idx + 1];
  assert.ok(first >= 10000 && 4 * (first + count) <= data.length);
  return Array.from({ length: count }, (_, i) =>
    Array.from(data.slice((first + i) * 4, (first + i + 1) * 4)),
  );
}

test("El haz cruza el límite del sector y se retira al descargar su lote", () => {
  const field = new StreetLighting();
  const update = (x = 159) => field.update(x, -1, () => 50);
  const first = field.grid.value.version;
  field.set("a", [
    [160, 58, 0],
    [8000, 75, 0],
  ]);
  update();
  assert.equal(field.grid.value.version, first);
  field.power.value = 0.5;
  update();
  assert.ok(field.grid.value.version > first);
  const v = field.grid.value.version;
  update(120);
  assert.equal(field.grid.value.version, v);
  for (const x of [159, 160]) {
    update(x);
    for (const dx of [-15, 15])
      assert.deepEqual(sources(field, 160 + dx, 0), [[160, 58, 0, 8]]);
    // The entire diagonal cell, including its nearest corner, is outside.
    assert.deepEqual(sources(field, 178, -18), []);
  }
  field.set("b", [[162, 51, 0]]);
  field.delete("a");
  update(160);
  assert.deepEqual(sources(field, 160, 1), [[162, 51, 0, 3]]);
  field.clear();
  update(160);
  assert.deepEqual(sources(field, 160, 1), []);
  field.dispose();
});

test("Al ampliar la textura se conservan todas las fuentes y la referencia del uniforme", () => {
  const field = new StreetLighting();
  const ref = field.grid,
    first = ref.value;
  let disposed = 0;
  first.addEventListener("dispose", () => disposed++);
  field.power.value = 1;
  field.set(
    "dense",
    Array.from({ length: 400 }, (_, i) => [i / 100, 19, 0]),
  );
  field.update(0, 0, () => 0);
  assert.equal(field.grid, ref);
  assert.equal(disposed, 1);
  assert.ok(ref.value.image.height > first.image.height);
  const lights = sources(field, 0, 0);
  assert.equal(lights.length, 400);
  // The cell centre is (4,4). Its closest beam arrived last.
  assert.deepEqual(lights[0], [Math.fround(3.99), 19, 0, 12]);
  assert.deepEqual(lights.at(-1), [0, 19, 0, 12]);
  field.set("dense", [...field.get("dense")!].reverse());
  field.update(0, 0, () => 0);
  assert.deepEqual(sources(field, 0, 0), lights);
  field.dispose();
});

test("Pintor Felo mantiene separadas las coincidencias aéreas, la estimación y las bases transitables", () => {
  const data: Record<string, [string, number, number, number][]> = JSON.parse(
    gunzipSync(readFileSync("public/palmas/detail.bin")).toString(),
  );
  const trees = Object.values(data)
    .flat()
    .filter(([type]) => type === "tree");
  assert.ok(trees.length > 0);
  const sources = rows.flatMap((row) => row.heads.map((h) => h.source));
  assert.equal(sources.filter((s) => s === "pair").length, 22);
  assert.equal(sources.filter((s) => s === "single").length, 2);
  assert.equal(sources.filter((s) => s === "estimated").length, 1);
  for (const [i, row] of rows.entries()) {
    const a = avenues[i];
    const bases = avenueLamps.get(a)!;
    assert.equal(bases.length, i ? 12 : 13);
    for (const [
      j,
      {
        u,
        source,
        flights: [old, ref, last],
      },
    ] of row.heads.entries()) {
      if (source === "pair") {
        assert.ok(old && ref);
        assert.equal(u, ref[0]);
        assert.ok(Math.hypot(old[0] - u, old[1] - ref[1]) < 0.24);
      } else if (source === "single") {
        assert.ok(last);
        assert.ok(Math.abs(last[0] - row.shift[0] - u) < 0.001);
      } else assert.deepEqual([old, ref, last], [null, null, null]);
      const t = bases[j],
        lane = crossSection(a, t);
      assert.ok(Math.abs(t - u) < (source === "estimated" ? 3.21 : 1.91));
      assert.ok(lane.clear >= 1.37);
      assert.ok(a.openings.every(([l, r]) => t <= l - 0.7 || t >= r + 0.7));
      const p = at(t, lane.right + lampSetback, a.site);
      assert.ok(
        trees.every(
          ([, , x, z]) => Math.hypot(x / 10 - p.x, z / 10 - p.z) > 1.099,
        ),
      );
    }
  }
});
