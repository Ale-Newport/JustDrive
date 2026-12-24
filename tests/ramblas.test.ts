import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net, binary } from "./network-fixture.ts";
import survey from "../core/ramblas.json";
import {
  cityBlocks,
  ramblas,
  ramblasPart,
  ribPitch,
  plazaModule,
} from "../core/ramblas.ts";
import { insideBuilding } from "../core/archivero-blocks.ts";
import { ramblasBuilding, ramblasGates } from "../apps/web/ramblas.ts";
import { pilarPalm } from "../apps/web/palms.ts";
import { skylineGeometry } from "../apps/web/skyline.ts";
import { Batch } from "../apps/web/world.ts";
import { at, frame } from "../core/light-frame.ts";
import { juanRoads } from "../core/juan-carlos.ts";
import type { Trunk } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { approach, venues } from "../core/venues.ts";
import { sackCurb } from "../core/parking.ts";

test("Las Ramblas · sustitución íntegra, identificable tras copiar el sector y segura ante cambios de red", () => {
  const original = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_10")),
  ) as number[][];
  const result = cityBlocks(original);
  assert.equal(result.length, original.length + 4 + 14 + 34);
  assert.equal(cityBlocks(result), result);
  assert.deepEqual(
    structuredClone(result).map(ramblasPart).filter(Boolean),
    ramblas,
  );
  const old = structuredClone(survey.source);
  for (const variant of [
    old.slice(1),
    [...old, old[1]],
    [...old, ramblas[0].raw],
  ])
    assert.equal(cityBlocks(variant), variant);
  old.at(-1)![4]++;
  assert.equal(cityBlocks(old), old);
  assert.ok(
    Math.abs(ribPitch - 1.497) < 0.001 && Math.abs(plazaModule - 4.89) < 0.01,
  );
  assert.equal(survey.trees.length, 24);
  for (const [id, h] of survey.trees) {
    const palm = pilarPalm(id)!;
    assert.ok(palm.height > 3 && palm.height > h - 1 && palm.radius < 3);
  }
  assert.deepEqual(
    [...new Set(ramblas.filter((p) => p.floors === 9).map((p) => p.top))],
    [192],
  );
  assert.equal(ramblas.flatMap((p) => p.marks).length, 11);
});

test("Las Ramblas · la superficie de las cubiertas y la cota del horizonte coinciden en ambas calidades", (t) => {
  for (const detail of [false, true]) {
    const posts: Trunk[] = [];
    const areas = [0, 0];
    let triangles = 0;
    for (const part of ramblas) {
      const b = new Batch();
      ramblasBuilding(b, part, net, detail, posts);
      const v = b.xyz;
      assert.ok(v.every(Number.isFinite));
      triangles += v.length / 9;
      const pts = [];
      for (let j = 1; j < part.raw.length; j += 2)
        pts.push(new T.Vector2(part.raw[j] / 10, part.raw[j + 1] / 10));
      let area = 0;
      // The exact roof is emitted before parapets, posts and roof details.
      const trianglesRoof = T.ShapeUtils.triangulateShape(
        pts.slice(),
        [],
      ).length;
      for (let i = 0; i < trianglesRoof * 9; i += 9) {
        for (const j of [1, 4, 7]) assert.equal(v[i + j], part.top);
        area +=
          Math.abs(
            (v[i + 3] - v[i]) * (v[i + 8] - v[i + 2]) -
              (v[i + 6] - v[i]) * (v[i + 5] - v[i + 2]),
          ) / 2;
      }
      assert.ok(Math.abs(area - T.ShapeUtils.area(pts)) < 0.00001);
      areas[Number(!part.floors)] += area;
      // Suppress unrelated streamed city additions when inspecting one roof.
      const g = skylineGeometry(net, [part.raw], 0, 0);
      assert.equal(g.userData.buildings, 1);
      const pos = g.getAttribute("position");
      let hi = -Infinity,
        lo = Infinity;
      for (let i = 0; i < pos.count; i++) {
        hi = Math.max(hi, pos.getY(i));
        lo = Math.min(lo, pos.getY(i));
      }
      assert.ok(Math.abs(hi - (part.top - 0.13)) < 0.0001);
      if (!part.floors) assert.ok(hi - lo < 0.27);
      g.dispose();
    }
    assert.ok(
      Math.abs(areas[0] - 6005.84) < 0.001 &&
        Math.abs(areas[1] - 1417.13) < 0.001,
    );
    assert.ok(posts.length > 20);
    assert.ok(posts.every((p) => frame(p, juanRoads[1].axis).q > 20));
    t.diagnostic(
      JSON.stringify({ detail, areas, triangles, posts: posts.length }),
    );
  }
});

test("Las Ramblas · los doce coches caben frente a cada umbral y no atraviesan la pared del fondo", (t) => {
  const venue = venues.find((v) => v.name.startsWith("Las Ramblas ·"))!;
  const start = approach(net, venue.name)!;
  assert.equal(start.edge, 100012);
  for (const i of cars.keys())
    assert.ok(
      !sackCurb(vehicle(i, net.point(start.edge, start.t, true)), venue.way),
    );
  const ramps = ramblas.map((p) => ramblasGates(p, net)).filter((p) => !!p);
  assert.equal(ramps.length, 1);
  const { ground, doors, rail } = ramps[0];
  const railX = (rail[1] + rail[5]) / 20,
    railZ = (rail[2] + rail[6]) / 20;
  assert.ok(insideBuilding(rail, railX, railZ));
  for (const edge of [195099, 195100, 195101, 195102])
    for (let j = 0; j <= 100; j++)
      for (const d of [-1.95, 0, 1.95]) {
        const q = at(0, d, net.point(edge, j / 100));
        assert.ok(!insideBuilding(rail, q.x, q.z));
      }
  let samples = 0;
  assert.deepEqual(
    doors.map((g) => g.edge),
    [195100, 195101],
  );
  for (const gate of doors) {
    const p = net.point(gate.edge, gate.t);
    const into = { ...p, yaw: p.yaw + (gate.t ? 0 : Math.PI) };
    const back = at(7, 0, into);
    assert.ok(insideBuilding(ground, back.x, back.z));
    for (const spec of cars)
      for (let i = -12; i <= 12; i++)
        for (let j = -5; j <= 5; j++) {
          const q = at((spec.length * i) / 24, (spec.width * j) / 10, into);
          assert.ok(!insideBuilding(ground, q.x, q.z));
          samples++;
        }
  }
  t.diagnostic(JSON.stringify({ samples }));
});
