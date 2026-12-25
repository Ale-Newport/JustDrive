import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { width } from "../core/network.ts";
import { Towns, type TownPiece } from "../core/towns.ts";
import { net } from "./network-fixture.ts";

const dir = "public/towns/",
  index = JSON.parse(readFileSync(dir + "manifest.json", "utf8")),
  piece = (key: string): TownPiece =>
    JSON.parse(gunzipSync(readFileSync(dir + key + ".bin")).toString());

test("Los edificios de los demás municipios tienen piezas completas", () => {
  const files = Object.entries(index.files) as [string, string][];
  assert.ok(files.length > 900);
  let volumes = 0;
  for (const [file, hash] of files) {
    const data = readFileSync(dir + file);
    assert.equal(createHash("sha256").update(data).digest("hex"), hash, file);
    const [x, z] = file.split(/[_.]/).map(Number);
    for (const rows of Object.values(piece(file.slice(0, -4)).additions))
      for (const row of rows) {
        volumes++;
        assert.ok(row.length >= 7 && row.length % 2 === 1);
        assert.equal(Math.floor(row[1] / 10000), x);
        assert.equal(Math.floor(row[2] / 10000), z);
        assert.ok(row[0] >= 31 && row[0] <= 31 * 40, String(row[0]));
      }
  }
  assert.equal(volumes, index.counts.additions);
});

test("Ningún edificio nuevo pisa la calzada", () => {
  let checked = 0;
  // Telde, Gáldar, Arucas, Vecindario, Teror and Mogán.
  for (const key of ["48_21", "18_7", "32_9", "44_38", "31_13", "16_32"]) {
    if (!index.files[key + ".bin"]) continue;
    for (const rows of Object.values(piece(key).additions))
      for (const row of rows)
        for (let k = 1; k < row.length; k += 2) {
          const p = { x: row[k] / 10, z: row[k + 1] / 10 };
          for (const i of net.near(p.x, p.z, 12)) {
            const r = net.way(i);
            if (r[8]) continue;
            checked++;
            const gap = net.project(p, i).d - Math.min(width(r), 32) / 2;
            assert.ok(gap > -0.35, `${key} ${p.x},${p.z} ${i} ${gap}`);
          }
        }
  }
  assert.ok(checked > 1000, String(checked));
});

test("Una pieza se añade una sola vez a la capa de la ciudad", () => {
  const city = { additions: {}, heights: {} } as {
      additions: Record<string, number[][]>;
      heights: Record<string, number>;
    },
    towns = new Towns(index, city),
    key = Object.keys(index.files)[40].slice(0, -4),
    data = piece(key);
  const total = Object.values(data.additions).flat().length;
  towns.install(key, data);
  towns.install(key, data);
  assert.equal(Object.values(city.additions).flat().length, total);
});
