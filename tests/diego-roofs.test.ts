import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net, binary } from "./network-fixture.ts";
import survey from "../core/diego-roofs.json";
import { Batch } from "../apps/web/world.ts";
import { roofPart, roofColour, diegoDeck } from "../apps/web/diego-roofs.ts";
import { buildingHeight } from "../apps/web/skyline.ts";

test("Diego · cada color se vincula al contorno completo de una única cubierta de LP1", () => {
  const osm = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  ) as number[][];
  const cat = Object.values(net.palmas!.city.additions).flat();
  const found = [...osm, ...cat].map(roofPart).filter(Boolean);
  assert.equal(found.length, 30);
  assert.equal(new Set(found).size, survey.roofs.length);
  assert.equal(survey.roofs.filter((r) => r.src === "cat").length, 9);
  for (const r of survey.roofs) {
    assert.ok(r.count >= 60 && r.rgb.length === 3);
    const match = roofPart(r.key);
    assert.deepEqual(match, r);
    const different = r.key.slice();
    different[different.length - 1] += 1;
    assert.equal(roofPart(different), undefined);
    const tone = new T.Color(roofColour(r)).getHex();
    for (let i = 0; i < 3; i++) {
      const channel = (tone >> ((2 - i) * 8)) & 255;
      const measured = r.rgb.map((a) => a[i]);
      assert.ok(
        Math.min(...measured) <= channel && channel <= Math.max(...measured),
      );
    }
  }
});

test("Virgen del Pilar · tres bandas claras y tres salientes en el edificio triangular", () => {
  const part = survey.roofs.find((r) => r.src === "triangle")!;
  assert.equal(buildingHeight(part.key, net), 3.1);
  assert.equal(survey.way, 1482038866);
  assert.deepEqual(
    survey.rim.map((s) => s.bands[0]![1]),
    [0.4, 0.425, 0.375],
  );
  assert.equal(survey.rim[2].bands[2], null);
  const corners = Array.from(
    { length: 14 },
    (_, j) => new T.Vector2(part.key[j * 2 + 1] / 10, part.key[j * 2 + 2] / 10),
  );
  const tris = T.ShapeUtils.triangulateShape(corners.slice(), []);
  const geometry = (near: boolean) => {
    const b = new Batch();
    diegoDeck(
      b,
      part,
      corners.map((p) => [p.x, 200, p.y]),
      tris,
      near,
    );
    assert.ok(b.xyz.every(Number.isFinite));
    assert.equal(b.xyz.length, b.rgb.length);
    return b.xyz;
  };
  const full = geometry(true),
    low = geometry(false);
  assert.ok(full.length > low.length);
  for (const a of [full, low]) {
    assert.equal(Math.min(...a.filter((_, i) => i % 3 === 1)), 200);
    for (const {
      edge: [j, k],
      length,
    } of survey.rim) {
      assert.ok(Math.abs(corners[j].distanceTo(corners[k]) - length) < 0.001);
      const ix = tris.length * 9;
      assert.deepEqual(
        new Set([a[ix], a[ix + 3], a[ix + 6]]),
        new Set([0, 1, 9].map((n) => corners[n].x)),
      );
    }
  }
});
