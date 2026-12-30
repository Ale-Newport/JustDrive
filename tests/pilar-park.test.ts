import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import east from "../core/guillermo.json";
import survey from "../core/pilar.json";
import { pilarPoint } from "../core/pilar.ts";
import {
  bankZ,
  bank,
  bandPosition,
  pathStart,
  pathEnd,
  pathWidth,
  frames,
  frameScene,
} from "../apps/web/pilar-park.ts";
import { Batch } from "../apps/web/world.ts";

test("La senda del parque cubre los perfiles útiles de los tres vuelos con el ancho aparente de máxima actualidad", () => {
  assert.deepEqual(
    survey.banks.map((b) => b.path.length),
    [40, 41, 14],
  );
  for (const b of survey.banks) {
    assert.ok(b.scatter < 0.07 && Math.abs(b.width - bank.width) < 0.06);
    for (const [x, z, width] of b.path) {
      assert.ok(x > pathStart && x < pathEnd);
      assert.ok(Math.abs(z - bankZ(x)) < pathWidth / 2);
      assert.ok(width > 1.05 && width < 1.76);
    }
  }
  assert.ok(pathEnd > 91 && pathEnd < 92);
  for (const { path, roof, paving } of east.images) {
    assert.ok(path.length >= 2 && paving.length >= 16);
    for (const [x, z] of path)
      assert.ok(x <= pathEnd && Math.abs(z - bankZ(x)) < 0.22);
    const [x, z] = frames.at(-1)!;
    assert.ok(Math.hypot(roof[0] - x, roof[1] - z) < 0.2 && roof[2] > 0.45);
    for (const j of [1, 2]) {
      const values = paving.map((p) => p[j]).sort((a, b) => a - b);
      const centre =
        0.5 *
        (values[Math.floor(values.length / 2)] +
          values[Math.floor((values.length - 1) / 2)]);
      assert.ok(Math.abs(centre - east.apron[j - 1]) < 0.15);
    }
  }
  assert.equal(bank.bands.length, 5);
  for (const [i, [q]] of bank.bands.entries()) {
    if (i) assert.ok(Math.abs(q - bank.bands[i - 1][0] - 1.24) < 0.07);
    const p = bandPosition(0.5, q);
    if (i) {
      const a = bandPosition(0.5, bank.bands[i - 1][0]);
      const prev = pilarPoint(...a),
        next = pilarPoint(...p);
      assert.ok(net.height(prev.x, prev.z) > net.height(next.x, next.z));
    }
  }
});
test("Las cuatro pérgolas tienen los mismos veinticuatro apoyos en los dos sectores y todos los niveles de detalle", () => {
  assert.equal(frames.length, 4);
  let original: number[][] = [];
  for (const detail of [0, 1, 2]) {
    const sites: number[][] = [];
    const b = new Batch();
    for (const east of [false, true])
      frameScene(
        b,
        (x) => x + 46365.48 >= 46400 === east,
        (x, z, h = 0) => {
          const p = pilarPoint(x, z);
          return [p.x, net.height(p.x, p.z) + h, p.z];
        },
        (p) => sites.push(p),
        detail,
      );
    assert.ok(b.xyz.every(Number.isFinite));
    assert.equal(new Set(sites.map((p) => p.join(","))).size, 24);
    assert.equal(sites.length, 24);
    if (!detail) original = sites;
    else assert.deepEqual(sites, original);
    for (const [x, , z] of sites) assert.ok(net.nearest({ x, z }, 20).d > 9);
  }
});
