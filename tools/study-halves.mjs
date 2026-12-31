// Measure just the first road-width query. Leave the graph, world data and
// profiles in memory. Report the first run separately from warmed V8 code.
import assert from "node:assert/strict";
import { cpus } from "node:os";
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
