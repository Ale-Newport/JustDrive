import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Relief } from "../core/relief.ts";
import { outside, type Volume } from "../core/tunnel.ts";
const dir = "public/relief/";
const index = JSON.parse(readFileSync(dir + "manifest.json", "utf8"));
test("MDT5 cubre todos los nodos y no salta al cambiar de sector", () => {
  const data = new Relief(index);
  assert.equal(index.nodes, 228904);
  assert.equal(index.missing, 0);
  assert.equal(Object.keys(index.files).length, 86);
  assert.throws(() => data.install("5-3.bin", new Uint8Array(4)));
  for (const key of ["4-5.bin", "5-5.bin", "4-4.bin"]) {
    data.install(key, new Uint8Array(gunzipSync(readFileSync(dir + key))));
  }
  const h = data.height(29035.76, 27353.25)!;
  assert.ok(h > 1350 && h < 1352);
  for (let j = 40; j < 5000; j += 31) {
    const x = 33002.5,
      z = 25002.5;
    assert.ok(
      Math.abs(data.height(x - 0.0001, z + j)! - data.height(x, z + j)!) <
        0.001,
    );
    assert.ok(
      Math.abs(data.height(x - j, z - 0.0001)! - data.height(x - j, z)!) <
        0.001,
    );
  }
});
test("el muestreo del relieve cambia de tesela, detecta sustituciones y olvida las descartadas", async () => {
  const data = new Relief({ version: "gc-mdt-1", files: {} });
  const tile = (a: number) => {
    const row = new Int16Array(1001 * 1001);
    for (let i = 0; i < 1001; i++) {
      row[i * 1001] = a + i;
      row[i * 1001 + 1] = 20;
    }
    return new Uint8Array(row.buffer);
  };
  const x = 43002.5,
    z = 10002.5;
  assert.equal(data.height(x, z), undefined);
  data.install("7-2.bin", tile(100));
  data.install("6-2.bin", tile(300));
  assert.equal(data.height(x, z), 10);
  assert.equal(data.height(x + 1.25, z + 2.5), 10.55);
  assert.equal(data.height(x - 0.1, z), 32);
  assert.equal(data.height(x, z), 10);
  data.install("7-2.bin", tile(400));
  assert.equal(data.height(x, z), 40);
  await data.prepare({ x: 30000, z: 30000 });
  assert.equal(data.height(x, z), undefined);
});

test("El recorte de túnel retiene el terreno superior y separa las caras que invaden el interior", () => {
  const cut: Volume = {
    minX: -1,
    maxX: 1,
    minZ: -1,
    maxZ: 1,
    planes: [
      (p) => p[0] + 1,
      (p) => 1 - p[0],
      (p) => p[2] + 1,
      (p) => 1 - p[2],
      (p) => p[1],
      (p) => 5 - p[1],
    ],
  };
  type Vertex = [number, number, number];
  const quad = (h: number): Vertex[] => [
    [-2, h, -2],
    [2, h, -2],
    [2, h, 2],
    [-2, h, 2],
  ];
  const area = (poly: Vertex[]) =>
    Math.abs(
      poly.reduce((v, p, i) => {
        const q = poly[(i + 1) % poly.length];
        return v + p[0] * q[2] - q[0] * p[2];
      }, 0) / 2,
    );
  const remainder: Vertex[][] = [];
  const surface = outside(quad(2), cut, remainder);
  assert.equal(
    surface.reduce((n, p) => n + area(p), 0),
    12,
  );
  assert.equal(area(remainder[0]), 4);
  assert.deepEqual(outside(quad(6), cut), [quad(6)]);
  assert.deepEqual(outside(quad(-1), cut), [quad(-1)]);
});
