import { districtWalks, mimosaPoint } from "../core/mimosa.ts";
import { nardoRims } from "../core/nardo.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { net } from "./network-fixture.ts";
import type { Point } from "../core/network.ts";
import { pilarPoint } from "../core/pilar.ts";
import { valeriano } from "../core/valeriano.ts";
import { atlas, nearAtlas, unpack } from "../apps/web/skylight.ts";
import { parkPalms, palmShadow } from "../apps/web/palms.ts";
import { canopyShade } from "../apps/web/streets.ts";
import { skylineGeometry } from "../apps/web/skyline.ts";
import survey from "../core/segura.json";

test("La luz cubre el parque, la miniglorieta y Valeriano con los ejes y cotas de la red", () => {
  const map = unpack(readFileSync("apps/web/street-sky.bin"));
  const { width, height, data } = map.image;
  assert.ok(data);
  const { pitch } = atlas;
  assert.equal(width, 1408);
  assert.equal(height, 1728);
  assert.throws(
    () => unpack(gzipSync(new Uint8Array(2 * 960 * 960))),
    /Tamaño/,
  );
  const sample = ({ x, z }: Point) => {
    assert.ok(nearAtlas({ x, z }));
    const col = Math.floor((x - atlas.x) / pitch);
    const row = Math.floor((z - atlas.z) / pitch);
    const k = 2 * (row * width + col);
    assert.equal(
      data[k + 1],
      Math.round(
        Math.fround(
          net.residentHeight(
            atlas.x + (col + 0.5) * pitch,
            atlas.z + (row + 0.5) * pitch,
          ),
        ),
      ),
    );
    return data[k];
  };
  for (const x of [44800.75, 46911.25])
    for (const z of [9728.75, 12319.25]) {
      sample({ x, z });
      for (const p of [
        { x: x + (x < 45500 ? -1 : 1), z },
        { x, z: z + (z < 11000 ? -1 : 1) },
      ]) {
        assert.ok(!nearAtlas(p));
        assert.ok(nearAtlas(p, 1));
      }
    }
  for (const [x, z] of nardoRims.flat()) {
    const p = mimosaPoint(x, z);
    assert.ok(nearAtlas(p, -71));
    assert.ok(sample(p) > 0);
  }
  for (const { axis } of districtWalks)
    assert.ok(nearAtlas(axis, -71) && sample(axis) > 12);
  // Lowest part of this extension was previously outside the 64 m
  // encoding range. Catch wraparound in either channel.
  assert.ok(sample({ x: 44806.75, z: 9847.25 }) >= 0);
  assert.ok(sample(valeriano) < 25);
  assert.ok(sample(pilarPoint(0, 0)) < 15);
  assert.ok(sample(pilarPoint(-30, 15)) > 105);
  assert.equal(parkPalms.length, 4);
  for (const [a, b, , r] of parkPalms) {
    const p = pilarPoint(a, b);
    const patch = canopyShade(
      net,
      Math.floor(p.x / 160),
      Math.floor(p.z / 160),
    )!;
    const k =
      Math.floor(p.z - patch.origin.y) * 256 + Math.floor(p.x - patch.origin.x);
    const weight = palmShadow(r).shade;
    assert.ok(patch.map.image.data![k] >= 0.86 * 255 * weight);
    assert.ok(sample(p) >= 0.74 * 255 * weight);
    patch.map.dispose();
  }
  map.dispose();
});

test("La fachada lejana se cierra sin estirar los huecos y conserva el área de los patios de Fondos del Segura", () => {
  const g = skylineGeometry(net, [survey.high], 0, 0);
  const pos = g.getAttribute("position"),
    wall = g.getAttribute("building"),
    idx = g.index!;
  const polygon = (ring: number[]) => {
    let area = 0;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
      area += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
    return Math.abs(area) / 200;
  };
  const expected =
    polygon(survey.high.slice(1)) -
    survey.wells.reduce((a, r) => a + polygon(r), 0);
  let actual = 0;
  assert.equal(g.userData.buildings, 1);
  for (let i = 0; i < idx.count; i += 3) {
    const [a, b, c] = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
    if (wall.getY(a) + wall.getY(b) + wall.getY(c) > 0) {
      assert.equal(a >> 2, b >> 2);
      assert.equal(a >> 2, c >> 2);
      assert.equal(wall.getW(a), wall.getW(b));
      assert.equal(wall.getW(a), wall.getW(c));
      assert.equal(
        Math.max(wall.getZ(a), wall.getZ(b), wall.getZ(c)),
        wall.getW(a),
      );
      assert.equal(Math.min(wall.getZ(a), wall.getZ(b), wall.getZ(c)), 0);
    } else {
      assert.equal((a | b | c) & 3, 0);
      actual +=
        0.5 *
        Math.abs(
          (pos.getX(b) - pos.getX(a)) * (pos.getZ(c) - pos.getZ(a)) -
            (pos.getZ(b) - pos.getZ(a)) * (pos.getX(c) - pos.getX(a)),
        );
    }
  }
  assert.ok(
    Math.abs(expected - actual) < 0.5,
    `${expected} frente a ${actual}`,
  );
  g.dispose();
});
