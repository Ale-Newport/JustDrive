// Plan one closed circuit per simulated car for the whole island.
// Usage: node --import tsx tools/loops.mjs [--check]
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { gunzipSync, gzipSync } from "node:zlib";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";

const file = "public/fleet/loops.bin";
const { net } = await import("../tests/network-fixture.ts");
const { Planner, Loops, encode, loopSeed } = await import("../core/loops.ts");
const total = net.edges.length / 3;

if (!isMainThread) {
  const plan = new Planner(net),
    { part, parts } = workerData,
    res = [];
  let wanted = 0;
  for (let i = 1 + part; i < total; i += parts) {
    const random = loopSeed(i);
    // The last edges of the walk are cheap to skip and keep the seed.
    if (random() >= plan.wants(i)) continue;
    wanted++;
    for (let n = 0; n < 6; n++) {
      const start = !net.way(i)[4] && random() < 0.5 ? -i : i;
      const loop = plan.loop(start, random);
      if (!loop) continue;
      res.push([random(), i, loop]);
      break;
    }
  }
  parentPort.postMessage({ res, wanted });
} else {
  const parts = Math.max(1, Math.min(8, availableParallelism() - 2));
  const rows = await Promise.all(
    Array.from(
      { length: parts },
      (_, part) =>
        new Promise((resolve, reject) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: { part, parts },
          });
          w.once("message", resolve);
          w.once("error", reject);
        }),
    ),
  );
  const list = rows
    .flatMap((r) => r.res)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map((r) => r[2]);
  const data = encode(net, list);
  const read = new Loops(net, data);
  for (let n = 0; n < list.length; n += 37)
    assert.deepEqual(read.edges(n), list[n]);
  if (process.argv.includes("--check"))
    assert.deepEqual(new Uint8Array(gunzipSync(readFileSync(file))), data);
  else writeFileSync(file, gzipSync(data, { level: 9 }));
  const metres = list.map((l) => l.reduce((s, i) => s + net.len(i), 0));
  metres.sort((a, b) => a - b);
  console.log({
    wanted: rows.reduce((s, r) => s + r.wanted, 0),
    loops: list.length,
    kilometres: Math.round(metres.reduce((a, b) => a + b, 0) / 1000),
    shortest: Math.round(metres[0]),
    median: Math.round(metres[metres.length >> 1]),
    longest: Math.round(metres.at(-1)),
    links: Math.max(...list.map((l) => l.length)),
    bytes: readFileSync(file).length,
  });
}
