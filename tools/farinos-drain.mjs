import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { farinos, farinosRing } from "../core/farinos.ts";
import { distance } from "../core/network.ts";
import assert from "node:assert/strict";
// Follow every vehicle in the ring at a fixed time until its first exit.
// Stop adding traffic, but keep the actors on the approaches and departures.
const runs = Number(process.argv[2] ?? 72);
const delays = [],
  stalled = [];
for (let seed = 0; seed < runs; seed++) {
  const t = new Traffic(net, (seed % 3) + 1, seed);
  const p = { x: farinos.x, z: farinos.z, yaw: 0, v: 0 };
  const inside = (a) => farinosRing.has(net.way(a.edge)[0]);
  const atCut = new Set();
  const hz = 30,
    start = hz * 90;
  for (let n = 0; n < start + hz * 180; n++) {
    if (n < start && n % hz === 0) t.populate(p);
    if (n === start) for (const a of t.agents) if (inside(a)) atCut.add(a);
    if (n >= start && !atCut.size) break;
    t.tick(1 / hz, n / hz, p, 0);
    if (n >= start)
      for (const a of atCut) {
        if (!inside(a)) {
          atCut.delete(a);
          delays.push((n + 1 - start) / hz);
        }
      }
  }
  if (atCut.size) {
    if (!stalled.length)
      console.log(
        seed,
        t.agents
          .filter((a) => distance(a, farinos) < 90)
          .map((a) => [
            a.edge,
            a.next,
            +a.t.toFixed(2),
            +a.v.toFixed(2),
            Math.round(a.x),
            Math.round(a.z),
          ]),
      );
    stalled.push([seed, atCut.size]);
  }
}
delays.sort((a, b) => a - b);
console.log({
  runs,
  exits: delays.length,
  median: delays[Math.floor(delays.length * 0.5)],
  p95: delays[Math.floor(delays.length * 0.95)],
  max: delays.at(-1),
  waiting: stalled.reduce((s, d) => s + d[1], 0),
  stalled: stalled.slice(0, 12),
});
assert.ok(delays.length);
assert.equal(stalled.length, 0);
