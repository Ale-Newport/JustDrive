import { net } from "./load-network.mjs";
import { hoyaBay, fondosParking } from "../core/parking.ts";
import { vehicleMesh, dispose } from "../apps/web/car.ts";
import { ParkedFleet } from "../apps/web/fleet.ts";
import { axleOffsets } from "../apps/web/contact-shade.ts";
import { cars } from "../core/vehicle.ts";
import assert from "node:assert/strict";

// Node microbenchmark. Include both sides of the street, without textures,
// WebGL compilation, culling, contact shades or the renderer.
const sites = [...hoyaBay(net).parked, ...fondosParking(net)];
const rows = sites.map((p) => {
  const s = cars[p.index];
  const a = net.contactPlane(p, 0, { ...s, staticFront: 0.5 });
  return {
    index: p.index,
    serial: Math.round(p.x * 11 + p.z * 23),
    travel: axleOffsets(
      net,
      p,
      0,
      s,
      net.roadHeight(p, 0),
      Math.atan(a.grade),
      Math.atan(a.bank),
    ),
  };
});
function measure(pool) {
  const fleet = new ParkedFleet();
  const start = performance.now();
  const models = rows.map(({ index, serial, travel }) =>
    pool
      ? fleet.create(index, serial, travel)
      : vehicleMesh(index, true, false, serial, travel),
  );
  const ms = performance.now() - start;
  const unique = new Set();
  let meshes = 0,
    triangles = 0,
    bytes = 0;
  for (const g of models)
    g.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      const geo = o.geometry;
      triangles += (geo.index?.count ?? geo.attributes.position.count) / 3;
      if (unique.has(geo)) return;
      unique.add(geo);
      for (const a of Object.values(geo.attributes))
        bytes += a.array.byteLength;
      bytes += geo.index?.array.byteLength ?? 0;
    });
  for (const g of models) dispose(g);
  return {
    ms: Math.round(ms),
    geometries: unique.size,
    meshes,
    triangles,
    bytes,
  };
}
console.log("cars", sites.length);
for (let j = 0; j < 4; j++) {
  const records = {};
  for (const pool of j % 2 ? [true, false] : [false, true])
    records[pool ? "shared" : "single"] = measure(pool);
  console.log(JSON.stringify(records));
  const { single, shared } = records;
  assert.equal(shared.triangles, single.triangles);
  assert.ok(
    shared.bytes < single.bytes * 0.3 && shared.meshes < single.meshes * 0.6,
  );
}
