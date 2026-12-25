import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { net } from "./network-fixture.ts";
import { buildingHeight, terraces } from "../apps/web/skyline.ts";

const tile = (key: string): number[][] => {
  const d = JSON.parse(
    gunzipSync(readFileSync(`public/world/tiles/${key}.bin`)).toString(),
  );
  return Array.isArray(d) ? d : d.b;
};
const ring = (row: number[]) => {
  const out: T.Vector2[] = [];
  for (let j = 1; j < row.length; j += 2)
    out.push(new T.Vector2(row[j] / 10, row[j + 1] / 10));
  return out;
};
const seen = (row: number[]) => {
  const y = ring(row).map((v) => net.height(v.x, v.y));
  return Math.max(...y) + buildingHeight(row, net) - Math.min(...y);
};

test("los bloques en ladera se escalonan sin perder superficie", () => {
  let cut = 0;
  for (const key of ["19_46", "15_42", "17_44", "26_20"])
    for (const row of tile(key)) {
      const parts = terraces(row, net);
      if (parts.length < 2) {
        assert.equal(parts[0], row);
        continue;
      }
      cut++;
      const area = Math.abs(T.ShapeUtils.area(ring(row)));
      let sum = 0;
      for (const p of parts) {
        assert.ok(p.every(Number.isFinite));
        assert.equal(p[0], Math.round(buildingHeight(row, net) * 10));
        const points = ring(p),
          faces = T.ShapeUtils.triangulateShape(points, []);
        for (const f of faces)
          sum += Math.abs(T.ShapeUtils.area(f.map((k) => points[k])));
        // The ground can rise a little between two corners.
        assert.ok(seen(p) <= seen(row) + 3);
      }
      assert.ok(
        Math.abs(sum - area) < 0.06 * area + 2,
        `${row.slice(1, 3)}: ${sum.toFixed(1)} de ${area.toFixed(1)} m²`,
      );
    }
  assert.ok(cut > 100, `${cut}`);
});

test("el bloque del acantilado de Arguineguín ya no es un muro de cien metros", () => {
  const row = tile("19_46").find(
    (r) => Math.floor(r[1] / 10) === 19022 && Math.floor(r[2] / 10) === 46109,
  )!;
  assert.ok(seen(row) > 90);
  assert.ok(Math.max(...terraces(row, net).map(seen)) < 45);
});
