import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net } from "./network-fixture.ts";
import { blocks, infill } from "../core/vilela.json";
import { valeriano } from "../core/valeriano.ts";
import { wells } from "../apps/web/segura.ts";
import { Batch, type V } from "../apps/web/world.ts";
import { skylineGeometry } from "../apps/web/skyline.ts";
import { vilelaPart, vilelaRoof, vilelaFront } from "../apps/web/vilela.ts";

const rows = Object.values(net.palmas!.city.additions)
  .flat()
  .filter(vilelaPart);
function corners(row: number[]) {
  const ring: T.Vector2[] = [];
  for (let i = 1; i < row.length; i += 2)
    ring.push(new T.Vector2(row[i] / 10, row[i + 1] / 10));
  return ring;
}
test("Los 46 cuerpos de Valeriano se localizan una sola vez y conservan sus plantas y sus medianeras", () => {
  assert.equal(rows.length, 46);
  assert.equal(new Set(rows.map(vilelaPart)).size, blocks.length);
  assert.equal(infill.length, 9);
  assert.equal(blocks.filter((p) => p.light.length === 3).length, 37);
  for (const raw of infill) {
    assert.equal(rows.filter((r) => r.join() === raw.join()).length, 1);
  }
  let sides = 0,
    shared = 0;
  for (const raw of rows) {
    const part = vilelaPart(raw)!;
    const ring = corners(raw);
    const other = raw.slice();
    other[4]++;
    assert.equal(vilelaPart(other), undefined);
    assert.ok(!T.ShapeUtils.isClockWise(ring));
    assert.equal(part.floors * 31, raw[0]);
    assert.equal(ring.length, part.edges.length);
    assert.ok(part.delta < 0.02);
    const area =
      T.ShapeUtils.area(ring) -
      wells(raw).reduce((a, r) => a + Math.abs(T.ShapeUtils.area(r)), 0);
    assert.ok(Math.abs(area - part.area) <= area * 0.02 + 0.01);
    for (const [j, v] of ring.entries()) {
      const d = ring[(j + 1) % ring.length],
        w = v.distanceTo(d);
      const dx = (d.x - v.x) / w,
        dz = (d.y - v.y) / w;
      const project = (u: number, h: number, q = 0): V => [
        v.x + dx * u + dz * q,
        h,
        v.y + dz * u - dx * q,
      ];
      const b = new Batch();
      vilelaFront(b, part, j, w, raw[0] / 10, -1, project, true);
      assert.ok(b.xyz.every(Number.isFinite));
      if (part.edges[j].every((h) => h >= part.floors)) {
        assert.equal(b.xyz.length, 0);
        shared++;
      }
      sides++;
    }
  }
  assert.equal(sides, 843);
  assert.ok(shared > 200);
});
test("Los siete patios recortan también el horizonte y los 45 remates descansan en cubierta", () => {
  let count = 0,
    capCount = 0,
    area = 0;
  for (const raw of rows) {
    const ring = corners(raw),
      holes = wells(raw);
    const shape = ring.concat(...holes);
    const vertices = shape.map((p) => [p.x, 19, p.y] as V);
    const faces = T.ShapeUtils.triangulateShape(ring, holes);
    const part = vilelaPart(raw)!;
    const b = new Batch(),
      low = new Batch();
    vilelaRoof(b, part, vertices, faces, 19, true);
    vilelaRoof(low, part, vertices, faces, 19, false);
    assert.equal(low.xyz.length, faces.length * 9);
    assert.ok(b.xyz.every(Number.isFinite));
    for (const [u, v] of part.spots) {
      const p = new T.Vector2(valeriano.x + u, valeriano.z + v);
      assert.ok(
        faces.some(([i, j, k]) =>
          T.Triangle.containsPoint(
            new T.Vector3(p.x, 19, p.y),
            new T.Vector3(...vertices[i]),
            new T.Vector3(...vertices[j]),
            new T.Vector3(...vertices[k]),
          ),
        ),
      );
      capCount++;
    }
    if (!holes.length) continue;
    count += holes.length;
    const cut = holes.reduce((n, h) => n + Math.abs(T.ShapeUtils.area(h)), 0);
    area += cut;
    const sky = skylineGeometry(net, [raw], 0, 0);
    const index = sky.getIndex()!,
      p = sky.getAttribute("position");
    let top = 0;
    for (let j = 0; j < index.count; j += 3) {
      const a = index.getX(j),
        d = index.getX(j + 1),
        c = index.getX(j + 2);
      top +=
        Math.abs(
          (p.getX(d) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) -
            (p.getZ(d) - p.getZ(a)) * (p.getX(c) - p.getX(a)),
        ) / 2;
    }
    assert.ok(Math.abs(top - (T.ShapeUtils.area(ring) - cut)) < 0.3);
    sky.dispose();
  }
  assert.equal(count, 7);
  assert.equal(capCount, 45);
  assert.ok(Math.abs(area - 502.625) < 0.001);
});
