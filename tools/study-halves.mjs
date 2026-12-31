// Measure just the first road-width query. Leave the graph, world data and
// profiles in memory. Report the first run separately from warmed V8 code.
import assert from "node:assert/strict";
import { cpus } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { net } from "../tests/network-fixture.ts";

assert.ok(global.gc, "Ejecuta Node con --expose-gc");
const rows = [];
for (let i = 0; i < 12; i++) {
  const instance = Object.create(net);
  instance.sides = undefined;
  global.gc();
  const baseline = process.memoryUsage().heapUsed;
  const start = performance.now();
  const near = instance.halves(84198, instance.len(84198));
  const ready = performance.now();
  const initial = process.memoryUsage().heapUsed - baseline;
  const index = instance.sides;
  assert.ok(index instanceof Map);
  const far = instance.halves(84198, 0);
  assert.ok(near < 0.6 && far > near + 1);
  assert.equal(instance.halves(59188, 5), undefined);
  const count = 100000;
  let sum = 0;
  const t = performance.now();
  for (let j = 0; j < count; j++)
    sum += instance.halves(84198, ((j % 100) / 100) * instance.len(84198));
  const cached = performance.now() - t;
  assert.equal(instance.sides, index);
  global.gc();
  const retained = process.memoryUsage().heapUsed - baseline;
  rows.push({
    buildMs: +(ready - start).toFixed(3),
    heapDelta: initial,
    retainedDelta: retained,
    cachedMs: +cached.toFixed(3),
    count,
    near,
    far,
    segments: index.size,
    sum,
  });
}
// Load an optional previous source tree only after recording the timings.
async function compare(directory) {
  const path = pathToFileURL(resolve(directory, "tests/network-fixture.ts"));
  const { net: previous } = await import(path.href);
  assert.notEqual(net, previous);
  assert.deepEqual(previous.edges, net.edges);
  let positions = 0,
    segments = 0;
  const count = net.edges.length / 3;
  for (let i = 1; i <= count; i++) {
    const start = net.halves(i, 0);
    assert.equal(start, previous.halves(i, 0), String(i));
    if (start === undefined) continue;
    segments++;
    const samples = 2 * Math.ceil(net.len(i) / 5);
    for (let j = 0; j <= samples; j++) {
      const t = j / samples,
        d = t * net.len(i);
      assert.equal(net.halves(i, d), previous.halves(i, d), i + " " + d);
      assert.deepEqual(net.point(i, t, true), previous.point(i, t, true));
      positions++;
    }
  }
  assert.deepEqual([...net.sides], [...previous.sides]);
  return { count, segments, positions };
}
const comparison = process.argv[2] ? await compare(process.argv[2]) : undefined;
const [first, ...rest] = rows;
assert.ok(
  rows.every((r) => r.sum === first.sum && r.segments === first.segments),
);
const median = (k) =>
  rest.map((r) => r[k]).sort((a, b) => a - b)[rest.length >> 1];
console.log(
  JSON.stringify(
    {
      model: cpus()[0].model,
      node: process.versions.node,
      edges: net.edges.length / 3,
      first,
      comparison,
      medianWarm: Object.fromEntries(
        ["buildMs", "heapDelta", "retainedDelta", "cachedMs"].map((k) => [
          k,
          median(k),
        ]),
      ),
      rest,
    },
    null,
    2,
  ),
);
