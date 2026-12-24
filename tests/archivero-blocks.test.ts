import test, { type TestContext } from "node:test";
import avenue from "../core/juan-bloques.json";
import assert from "node:assert/strict";
import * as T from "three";
import { net, binary } from "./network-fixture.ts";
import survey from "../core/archivero-bloques.json";
import {
  archPart,
  archBlocks,
  streetBlocks,
  archContours,
  insideBuilding,
} from "../core/archivero-blocks.ts";
import { Batch } from "../apps/web/world.ts";
import { archResidence } from "../apps/web/archivero-blocks.ts";
import { skylineGeometry } from "../apps/web/skyline.ts";
import { wells } from "../apps/web/segura.ts";
import { frame, at } from "../core/light-frame.ts";
import { archAxis } from "../core/archivero.ts";

test("Archivero · cuatro contornos completos de la tesela dan ocho partes una sola vez", () => {
  const original = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_10")),
  ) as number[][];
  const rows = archBlocks(original);
  assert.equal(rows.length, original.length + 4);
  assert.equal(rows.filter(archPart).length, 8);
  assert.equal(archBlocks(rows), rows);
  const variant = structuredClone(survey.source);
  variant[1][3]++;
  assert.equal(archBlocks(variant), variant);
  const near = at(-165, 9.3, archAxis);
  assert.ok(survey.source.some((row) => insideBuilding(row, near.x, near.z)));
  for (const { raw } of survey.parts) {
    for (let j = 1; j < raw.length; j += 2)
      assert.ok(
        frame({ x: raw[j] / 10, z: raw[j + 1] / 10 }, archAxis).q > 13.88,
      );
    assert.ok(!insideBuilding(raw, near.x, near.z));
  }
  const distant = skylineGeometry(net, rows, 45, 10),
    initial = skylineGeometry(
      net,
      original.filter(
        (row) => !survey.source.some((r) => r.join() === row.join()),
      ),
      45,
      10,
    );
  assert.equal(distant.userData.buildings - initial.userData.buildings, 8);
  distant.dispose();
  initial.dispose();
});

test("Archivero · diez patios libres en cubierta, sombra y colisión en ambos niveles de detalle", (t) => {
  checkSurfaces(t, survey.parts, 10, 73);
});
test("Juan Carlos I · la actualización de la avenida y la de Archivero son independientes", (t) => {
  const original = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_10")),
  ) as number[][];
  const full = streetBlocks(original);
  assert.equal(full.length, original.length + 4 + 14);
  assert.equal(full.filter(archPart).length, 27);
  assert.equal(streetBlocks(full), full);
  const variant = structuredClone(avenue.source);
  variant[1][3]++;
  assert.equal(streetBlocks(variant), variant);
  assert.equal(
    streetBlocks([...variant, ...survey.source]).filter(archPart).length,
    8,
  );
  assert.equal(
    streetBlocks([...avenue.source, ...survey.source.slice(1)]).filter(archPart)
      .length,
    19,
  );
  const skyline = skylineGeometry(net, full, 45, 10);
  const other = skylineGeometry(
    net,
    full.filter((r) => !archPart(r)),
    45,
    10,
  );
  assert.equal(skyline.userData.buildings - other.userData.buildings, 27);
  skyline.dispose();
  other.dispose();
  checkSurfaces(t, avenue.parts, 14, 0);
});
function checkSurfaces(
  t: TestContext,
  parts: { raw: number[]; spots: number[][] }[],
  expectedPatios: number,
  expectedSpots: number,
) {
  let patios = 0,
    spots = 0,
    area = 0;
  const triangles = [0, 0];
  for (const { raw, spots: points } of parts) {
    const outer: T.Vector2[] = [];
    for (let i = 1; i < raw.length; i += 2)
      outer.push(new T.Vector2(raw[i] / 10, raw[i + 1] / 10));
    const holes = wells(raw);
    const contours = archContours(raw, outer, (x, z) => new T.Vector2(x, z));
    assert.deepEqual(contours, [outer, ...holes]);
    const expected = contours.reduce((s, p) => s + T.ShapeUtils.area(p), 0);
    area += expected;
    for (const ring of holes) {
      const centre = ring
        .reduce((s, p) => s.add(p), new T.Vector2())
        .divideScalar(ring.length);
      assert.ok(!insideBuilding(raw, centre.x, centre.y));
      patios++;
    }
    for (const [x, z] of points) {
      for (const dx of [-0.25, 0.25])
        for (const dz of [-0.25, 0.25])
          assert.ok(insideBuilding(raw, x + dx, z + dz));
      spots++;
    }
    for (const q of [0, 1]) {
      const b = new Batch();
      assert.ok(archResidence(b, raw, net, !!q));
      const h =
        Math.max(...outer.map((p) => net.height(p.x, p.y))) + raw[0] / 10;
      let actual = 0;
      const v = b.xyz;
      assert.ok(v.every(Number.isFinite));
      triangles[q] += v.length / 9;
      for (let i = 0; i < v.length; i += 9) {
        if (v[i + 1] !== h || v[i + 4] !== h || v[i + 7] !== h) continue;
        actual +=
          Math.abs(
            (v[i + 3] - v[i]) * (v[i + 8] - v[i + 2]) -
              (v[i + 6] - v[i]) * (v[i + 5] - v[i + 2]),
          ) * 0.5;
      }
      assert.ok(
        Math.abs(expected - actual) < 0.00001,
        JSON.stringify({ actual, expected }),
      );
    }
  }
  t.diagnostic(JSON.stringify({ patios, spots, area, triangles }));
  assert.equal(patios, expectedPatios);
  assert.equal(spots, expectedSpots);
  assert.ok(triangles[0] < triangles[1]);
}
