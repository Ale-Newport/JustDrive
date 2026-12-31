// Compare two source trees against the same installed world and elevation data.
// Run from the current root with node --import tsx tools/horizon-study.mjs <older-tree>.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { net } from "../tests/network-fixture.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Relief } from "../core/relief.ts";
import { Ranges } from "../apps/web/horizon.ts";

const ref = process.argv[2];
assert.ok(ref, "Indica una copia anterior del código fuente");
const previous = (file) => import(pathToFileURL(resolve(ref, file)).href);
const { net: before } = await previous("tests/network-fixture.ts");
const { Relief: OldRelief } = await previous("core/relief.ts");
const { Ranges: OldRanges } = await previous("apps/web/horizon.ts");
assert.notEqual(before, net, "Las dos rutas apuntan al mismo árbol de fuentes");
const after = net;
for (const n of [before, after]) {
  n.relief = new (n === before ? OldRelief : Relief)(
    JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
  );
  for (const k of ["6-1.bin", "6-2.bin", "7-2.bin", "7-1.bin"])
    n.relief.install(
      k,
      new Uint8Array(gunzipSync(readFileSync("public/relief/" + k))),
    );
}
const points = [
  ["Escaleritas", 46416.81, 11166],
  ["Doctor Juan Díaz Rodríguez", 46405.71, 11765],
  ["Pintor Felo Monzón", 45470.96, 11406],
  [
    "Hoya del Enamorado",
    net.point(20021, 0.23, true).x,
    net.point(20021, 0.23, true).z,
  ],
];
let compared = 0;
for (let k = 0; k < 200000; k++) {
  const x =
    k % 2
      ? 46000 + 2000 * Math.sin(k)
      : 125 + 55750 * (((k * 23327) % 199999) / 199999);
  const z =
    k % 2
      ? 11000 + 2200 * Math.cos(k)
      : 125 + 55750 * (((k * 17653) % 200003) / 200003);
  for (const name of ["residentHeight", "groundHeight"]) {
    assert.equal(after[name](x, z), before[name](x, z));
    compared++;
  }
}
function make(kind, n, p, eye) {
  const b = new kind(n);
  b.update({ ...p, x: p.x - 100 }, eye);
  return b;
}
function run(b, p, eye) {
  const durations = [];
  for (let j = 0; j < 32; j++) {
    const t = performance.now();
    b.update(p, eye);
    durations.push(performance.now() - t);
  }
  return durations;
}
function counts(kind, n, p, eye) {
  const o = Object.create(n);
  let calls = 0;
  o.residentHeight = (x, z) => {
    calls++;
    return n.residentHeight(x, z);
  };
  const b = make(kind, o, p, eye);
  const reads = [];
  for (let j = 0; j < 32; j++) {
    calls = 0;
    b.update(p, eye);
    reads.push(calls);
  }
  return reads;
}
const round = (t) => +t.toFixed(4);
function stats(samples, reads) {
  const ordered = samples.flat().sort((a, b) => a - b);
  const totals = samples
    .map((v) => v.reduce((m, n) => m + n, 0))
    .sort((a, b) => a - b);
  return {
    reads,
    minReads: Math.min(...reads),
    maxReads: Math.max(...reads),
    totalReads: reads.reduce((a, b) => a + b),
    medianTotalMs: round(totals[totals.length >> 1]),
    medianMs: round(ordered[ordered.length >> 1]),
    p95Ms: round(ordered[Math.ceil(ordered.length * 0.95) - 1]),
    peakMs: round(ordered.at(-1)),
  };
}
const sites = [];
for (const [site, x, z] of points) {
  const p = { x, z },
    eye = after.groundHeight(x, z) + 1.24;
  const first = make(OldRanges, before, p, eye),
    last = make(Ranges, after, p, eye);
  const a = [],
    b = [];
  // Alternate both the observation point and the run order. Discard three warmups.
  for (let k = 0; k < 14; k++) {
    const q = k % 2 ? p : { x: x + 52, z };
    let l, r;
    if (k % 2) {
      r = run(last, q, eye);
      l = run(first, q, eye);
    } else {
      l = run(first, q, eye);
      r = run(last, q, eye);
    }
    assert.deepEqual(first.map.image.data, last.map.image.data, site + " " + k);
    if (k >= 3) {
      a.push(l);
      b.push(r);
    }
  }
  const prior = stats(a, counts(OldRanges, before, p, eye)),
    current = stats(b, counts(Ranges, after, p, eye));
  assert.ok(prior.totalReads > 0);
  assert.equal(prior.totalReads, current.totalReads);
  sites.push({ site, x, z, eye, prior, current });
}
console.log(
  JSON.stringify(
    {
      reference: ref,
      node: process.versions.node,
      compared,
      panoramas: 14 * sites.length,
      measured: 11,
      framesPerUpdate: 32,
      sites,
    },
    null,
    2,
  ),
);
