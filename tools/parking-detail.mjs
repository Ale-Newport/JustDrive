// node --import tsx tools/parking-detail.mjs [--check]
// Run meshoptimizer offline, never in the render or physics loop.
import { MeshoptSimplifier as simplifier } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Float32BufferAttribute } from "three";
import { indexRigid } from "../apps/web/pack-panels.ts";
import { gzipSync } from "fflate";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { ParkedFleet } from "../apps/web/fleet.ts";
import { surfacesOf, decodeDetail } from "../apps/web/row-models.ts";
import { cars } from "../core/vehicle.ts";
import { dispose } from "../apps/web/car.ts";

await simplifier.ready;
const fleet = new ParkedFleet();
const out = [2, cars.length];
for (const index of cars.keys()) {
  const car = fleet.create(index, 0, [0, 0, 0, 0]);
  let source = 0,
    triangles = 0;
  for (const [j, mesh] of surfacesOf(car).entries()) {
    const original = mesh.geometry;
    assert.ok(!original.index && original.attributes.position.count < 65536);
    const geo = mergeVertices(original, 0.0001);
    const { normal, position, color } = geo.attributes;
    const welded = geo.index.array;
    const first = new Int32Array(position.count).fill(-1);
    welded.forEach((v, i) => {
      if (first[v] < 0) first[v] = i;
    });
    const attributes = new Float32Array(position.count * 6);
    for (let i = 0; i < position.count; i++) {
      attributes.set(normal.array.subarray(i * 3, i * 3 + 3), i * 6);
      if (color)
        attributes.set(color.array.subarray(i * 3, i * 3 + 3), i * 6 + 3);
    }
    // Lock the upper and lower arc of each tyre in its rolling frame.
    const locks = new Uint8Array(position.count);
    if (j >= 2)
      for (let k = 0; k < position.count; k++)
        if (Math.abs(position.getX(k)) > 0.3409) locks[k] = 1;
    const [indices] = simplifier.simplifyWithAttributes(
      welded,
      position.array,
      3,
      attributes,
      6,
      [0.002, 0.002, 0.002, 0.28, 0.28, 0.28],
      locks,
      0,
      j === 0 ? 0.016 : j === 1 ? 0.018 : 0.023,
      ["Permissive", "Prune", "ErrorAbsolute"],
    );
    assert.ok(indices.length > 0 && indices.length < welded.length);
    out.push(welded.length, indices.length);
    for (const id of indices) {
      assert.ok(first[id] >= 0);
      out.push(first[id]);
    }
    // A separate lossless index for the full car. The low LOD above
    // addresses the original triangle stream, not the welded vertices.
    const exact = original.clone();
    const finish = exact.getAttribute("finish");
    if (finish) {
      // Preserve the exact bytes as integers while hashing all attributes.
      assert.ok(finish.array instanceof Uint8Array);
      exact.setAttribute(
        "finish",
        new Float32BufferAttribute(finish.array, finish.itemSize),
      );
    }
    indexRigid(exact);
    assert.ok(exact.index && exact.index.count === welded.length);
    // Small signed differences compress well for wheel ribs and body seams.
    let previous = 0;
    for (const id of exact.index.array) {
      out.push((id - previous) & 65535);
      previous = id;
    }
    exact.dispose();
    source += welded.length / 3;
    triangles += indices.length / 3;
    geo.dispose();
  }
  console.log(index, source, triangles);
  dispose(car);
}
const bytes = gzipSync(new Uint8Array(new Uint16Array(out).buffer), {
  level: 9,
  mtime: 0,
});
const file = "apps/web/parked-detail.bin";
assert.equal(decodeDetail(bytes).length, cars.length);
if (process.argv.includes("--check"))
  assert.ok(Buffer.from(bytes).equals(readFileSync(file)));
else writeFileSync(file, bytes);
console.log(file, bytes.length);
