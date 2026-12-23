// Run with node --import tsx tools/valeriano-traffic.mjs [seeds] [--rain]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { radialCars } from "../core/parking.ts";
import { busBody } from "../core/transit.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import { paseoPoint, paseoFrame } from "../core/paseo.ts";
import { ringWays, kerb, radius, valeriano } from "../core/valeriano.ts";

const seeds = Number(process.argv[2] ?? 32);
const rain = process.argv.includes("--rain");
const issues = [];
const body = (a) =>
  a.bus === undefined ? cars[trafficModel(a.slot)] : busBody;
for (const north of [true, false]) {
  const observer = north
    ? paseoPoint(-240, 0)
    : { x: valeriano.x, z: valeriano.z, yaw: 0 };
  let entered = 0,
    left = 0,
    inside = 0,
    merged = 0,
    missed = 0,
    legs = 0,
    checks = 0;
  for (let seed = 0; seed < seeds; seed++) {
    const t = new Traffic(net, (seed % 3) + 1, seed, rain);
    const seen = new Set(),
      done = new Set(),
      inner = new Set(),
      returning = new Set(),
      repeated = new Map(),
      errors = new Set();
    for (let n = 0; n < 2700; n++) {
      if (n % 30 === 0) t.populate(observer);
      t.tick(1 / 30, n / 30, observer, 0);
      const nearby = t.participants.filter(
        (p) =>
          Math.hypot(p.x - observer.x, p.z - observer.z) < (north ? 28 : 68),
      );
      const people = t.avenue.walkers.filter(
        (w) =>
          !w.route &&
          (north ? Math.abs(paseoFrame(w).u + 240) < 4 : radius(w) < 54),
      );
      for (const p of people) if (p.progress === 1) legs++;
      function fault(a, b) {
        const type = a.edge + "-" + (b?.edge ?? (b ? "walk" : "kerb"));
        if (errors.has(type)) return;
        errors.add(type);
        const info = (p) => [p.edge, p.t, p.x, p.z, p.yaw, p.v, p.next];
        issues.push({ seed, n, type, a: info(a), b: b ? info(b) : null });
      }
      for (const [j, a] of nearby.entries()) {
        if (ringWays.has(net.way(a.edge)[0])) seen.add(a);
        else if (seen.has(a)) done.add(a);
        if (a.orbit?.phase === "inside") inner.add(a);
        if (a.orbit?.phase === "out") returning.add(a);
        if (a.orbit?.missed) repeated.set(a, a.orbit.missed);
        if (radius(a) < kerb + body(a).width / 2) fault(a);
        if (!north && radius(a) > 43)
          for (const p of radialCars)
            if (hullContact(a, body(a), p, cars[p.index]))
              fault(a, { ...p, edge: "parked" });
        for (const p of people) {
          checks++;
          if (hullContact(a, body(a), p, { width: 0.54, length: 0.54 }))
            fault(a, p);
        }
        if (!north && radius(a) > 55) continue;
        for (let i = 0; i < j; i++) {
          const b = nearby[i];
          if (hullContact(a, body(a), b, body(b))) fault(a, b);
        }
      }
    }
    inside += inner.size;
    merged += returning.size;
    for (const n of repeated.values()) missed += n;
    entered += seen.size;
    left += done.size;
  }
  console.log(
    JSON.stringify({
      north,
      rain,
      seeds,
      legs,
      checks,
      entered,
      left,
      inside,
      merged,
      missed,
      issues: issues.length,
    }),
  );
  if (seeds >= 12) {
    assert.ok(legs >= seeds * 4);
    if (!north) {
      assert.ok(entered > seeds && left > entered * 0.8);
      assert.ok(inside >= seeds && merged >= inside * 0.7);
    }
  }
}
console.log(JSON.stringify(issues));
assert.equal(issues.length, 0);
