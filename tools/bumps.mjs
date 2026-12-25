// Find the places where the coarse terrain comes out through a street and
// write how much it has to go down there. Run it after tools/levels.mjs.
// Usage: node --import tsx tools/bumps.mjs [--check] [--list]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
const file = "core/bumps.json",
  threads = 6;

async function search(part) {
  const { net } = await import("../tests/network-fixture.ts");
  const { Relief } = await import("../core/relief.ts");
  const { Levels } = await import("../core/levels.ts");
  const { width } = await import("../core/network.ts");
  const { surveyed } = await import("../core/pavements.ts");
  const { Bumps, buried, grain } = await import("../core/bumps.ts");
  net.relief = new Relief(
    JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
  );
  for (const f of readdirSync("public/relief"))
    if (f.endsWith(".bin"))
      net.relief.install(
        f,
        new Uint8Array(gunzipSync(readFileSync("public/relief/" + f))),
      );
  net.levels = new Levels(net);
  net.profileStructures();
  const bumps = new Bumps([]);
  const T = (x, z) => net.height(x, z) - buried(net, x, z, bumps);
  // Height of the triangle drawn at one point.
  const ground = (x, z) => {
    const s = grain(
        net,
        Math.floor(x / 5) * 5 + 2.5,
        Math.floor(z / 5) * 5 + 2.5,
      ),
      X = Math.floor(x / s) * s,
      Z = Math.floor(z / s) * s,
      u = (x - X) / s,
      v = (z - Z) / s;
    const a = T(X, Z),
      b = T(X + s, Z),
      c = T(X + s, Z + s),
      d = T(X, Z + s);
    if (Math.abs(a - c) > Math.abs(b - d))
      return u + v < 1
        ? a + (b - a) * u + (d - a) * v
        : c + (d - c) * (1 - u) + (b - c) * (1 - v);
    return u > v
      ? a + (b - a) * u + (c - b) * v
      : a + (c - d) * u + (d - a) * v;
  };
  const found = [];
  let panels = 0,
    left = 0;
  for (let i = 1 + part; i <= net.edges.length / 3; i += threads) {
    const r = net.way(i),
      l = net.len(i);
    if (r[8] || l < 1 || net.decks.has(i) || net.levels.spans.has(i)) continue;
    if (surveyed(net, i, net.point(i, 0.5))) continue;
    const half = width(r) / 2,
      { a, yaw } = net.segment(i),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const at = (d, q) => [a.x + c * d - s * q, a.z + s * d + c * q],
      H = (d, q) => net.height(...at(d, q));
    for (let d = 0; d < l; d += 3) {
      const e = Math.min(l, d + 3),
        row = [-half, 0, half].map((q) => [H(d, q), H(e, q)]);
      for (const k of [0, 1]) {
        panels++;
        // The point of this panel where the earth is highest. The road is
        // drawn with two triangles, along either diagonal.
        const twist = row[k][0] + row[k + 1][1] - row[k][1] - row[k + 1][0];
        let p,
          road = 0,
          most = -Infinity;
        for (const u of [0.1, 0.5, 0.9])
          for (const v of [0.1, 0.5, 0.9]) {
            const q = at(d + (e - d) * u, (k - 1 + v) * half),
              y =
                (row[k][0] * (1 - u) + row[k][1] * u) * (1 - v) +
                (row[k + 1][0] * (1 - u) + row[k + 1][1] * u) * v +
                Math.min(
                  twist * (Math.min(u, v) - u * v),
                  twist * (Math.max(0, u + v - 1) - u * v),
                ),
              over = ground(...q) - y;
            if (over <= most) continue;
            most = over;
            p = q;
            road = y;
          }
        let depth = 0;
        for (let round = 0; round < 16; round++) {
          const over = ground(...p) - road;
          if (over < -0.03) break;
          if (round === 15) left++;
          depth += over + 0.12;
          bumps.add([p[0], p[1], Math.ceil(depth * 100)]);
        }
        if (depth)
          found.push([
            Math.round(p[0] * 10) / 10,
            Math.round(p[1] * 10) / 10,
            Math.ceil(depth * 100),
          ]);
      }
    }
  }
  return { found, panels, left };
}

if (!isMainThread) parentPort.postMessage(await search(workerData));
else {
  const parts = await Promise.all(
    Array.from(
      { length: threads },
      (_, k) =>
        new Promise((done, fail) => {
          const w = new Worker(new URL(import.meta.url), { workerData: k });
          w.once("message", done);
          w.once("error", fail);
        }),
    ),
  );
  const rows = parts
    .flatMap((p) => p.found)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const sum = (key) => parts.reduce((s, p) => s + p[key], 0);
  console.log({
    paneles: sum("panels"),
    restos: rows.length,
    "sin resolver": sum("left"),
    "mayor (m)": Math.max(0, ...rows.map((r) => r[2])) / 100,
  });
  if (process.argv.includes("--list"))
    for (const r of rows.toSorted((a, b) => b[2] - a[2]).slice(0, 20))
      console.log(r.join(" "));
  const text = JSON.stringify(rows) + "\n";
  if (process.argv.includes("--check")) {
    if (text !== readFileSync(file, "utf8")) {
      console.error("core/bumps.json no coincide");
      process.exit(1);
    }
  } else writeFileSync(file, text);
}
