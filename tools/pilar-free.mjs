// node --import tsx tools/pilar-free.mjs [seeds] [--drain]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { pilarLocal, pilarCars, pilarPoint } from "../core/pilar.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { distance } from "../core/network.ts";
const seeds = Number(process.argv[2] ?? 16),
  notes = [];
const drain = process.argv.includes("--drain");
const spec = (a) => cars[trafficModel(a.slot)];
for (const wet of [false, true]) {
  let pending = 0,
    servedAt = 0,
    seen = 0,
    passed = 0,
    checks = 0,
    bar = 0,
    closest = Infinity,
    speed = 0;
  const turns = {};
  for (let seed = 0; seed < seeds; seed++) {
    const t = new Traffic(net, 3, seed, wet);
    const known = new Set(),
      done = new Set(),
      stops = new Set();
    const view = pilarPoint(seed % 2 === 0 ? -27 : 20, -25);
    let fault;
    for (let n = 0; n < (drain ? 6300 : 2700); n++) {
      // Close admission after 90 seconds and track the same cars to the last guided edge.
      if (n === 2700) pending += known.size - done.size;
      if (n >= 2700 && known.size === done.size) break;
      if (n < 2700 && n % 30 === 0) t.populate(view);
      t.tick(1 / 30, n / 30, view);
      if (n >= 2700) {
        servedAt = Math.max(servedAt, (n + 1 - 2700) / 30);
        for (const a of known) if (!a.lane?.pilar) done.add(a);
      }
      const nearby = t.agents.filter((a) => distance(a, pilarPoint(0, 7)) < 42);
      for (const [j, a] of nearby.entries()) {
        if (a.lane?.pilar) {
          if (n < 2700 && !known.has(a)) {
            const key = a.lane.pilar;
            turns[key] = (turns[key] ?? 0) + 1;
            known.add(a);
          }
          if (a.v < 0.05) stops.add(a);
          const r = distance(a, pilarPoint(0, 0.1));
          closest = Math.min(closest, r);
          if (r < 8) speed = Math.max(speed, a.v * 3.6);
        } else if (known.has(a)) done.add(a);
        const desc = (b) => [
          b.edge ?? b.index,
          b.lane?.pilar,
          ...pilarLocal(b).map((v) => +v.toFixed(2)),
          +b.yaw.toFixed(2),
          +b.v?.toFixed(2),
        ];
        for (const b of [...nearby.slice(0, j), ...pilarCars]) {
          if (distance(a, b) > 8) continue;
          checks++;
          if (
            hullContact(
              a,
              spec(a),
              b,
              b.index !== undefined ? cars[b.index] : spec(b),
            )
          )
            fault ??= { wet, seed, n, a: desc(a), b: desc(b) };
        }
      }
    }
    if (drain && known.size !== done.size)
      notes.push({
        seed,
        wet,
        held: [...known]
          .filter((a) => !done.has(a))
          .map((a) => [a.edge, a.lane?.pilar, a.t, a.v]),
      });
    seen += known.size;
    passed += done.size;
    bar += stops.size;
    if (fault) notes.push(fault);
  }
  console.log(
    JSON.stringify({
      wet,
      seeds,
      seen,
      passed,
      ...(drain ? { pending, servedAt } : {}),
      turns,
      checks,
      bar,
      closest,
      speed,
    }),
  );
  assert.ok(seen && checks && passed);
}
console.log(notes.length, JSON.stringify(notes.slice(0, 6)));
assert.equal(notes.length, 0);
