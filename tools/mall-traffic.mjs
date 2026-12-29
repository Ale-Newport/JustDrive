import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { boulevards, kerbWidth } from "../core/mall.ts";
import { riderSize } from "../core/cycling.ts";
import { at, frame } from "../core/light-frame.ts";
import { Traffic } from "../core/traffic.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import { busBody } from "../core/transit.ts";

// Observers on the frontage, away from moving vehicles. Track the two
// crossings on either side of the median separately.
const count = Number(
  process.argv.slice(2).find((s) => !s.startsWith("--")) ?? 24,
);
assert.ok(Number.isInteger(count) && count > 0, "Número de semillas no válido");
const conflicts = [];
const wet = process.argv.includes("--wet");
for (const [west, east] of [
  [0, 1],
  [2, 3],
]) {
  const road = boulevards[west];
  for (const end of [0, 1]) {
    const p = at(end ? road.length - 19 : 19, 13, road);
    const pair = [road.crossings[end], boulevards[east].crossings[1 - end]];
    const totals = [0, 0],
      requests = [0, 0],
      paired = [0, 0];
    let pauses = 0,
      resumed = 0,
      longest = 0,
      checks = 0;
    for (let seed = 0; seed < count; seed++) {
      const density = (seed % 3) + 1;
      const traffic = new Traffic(net, density, seed, wet);
      const held = new Map();
      for (let n = 0; n < 2700; n++) {
        if (n % 30 === 0) traffic.populate(p);
        traffic.tick(1 / 30, n / 30, p);
        for (const [k, c] of pair.entries()) {
          if (traffic.commercial.requested.has(c.node)) requests[k]++;
          for (const w of traffic.commercial.walkers) {
            const { u, q } = frame(w, c);
            // The median link has its own heading. At high density both
            // walking axes are displaced, so a centre-only test misses both.
            if (
              Math.abs(q) > 10 ||
              Math.abs(u) > 0.56 ||
              Math.abs(Math.cos(w.yaw - c.yaw)) > 0.001
            )
              continue;
            assert.ok(
              Math.abs(Math.abs(u) - (density === 3 ? 0.53 : 0)) < 0.03,
            );
            if (w.progress === 1) {
              totals[k]++;
              if (density === 3) paired[k]++;
            }
            const lane = boulevards[k ? east : west];
            const position = frame(w, lane);
            const inRoad =
              Math.abs(position.q) <
              kerbWidth(lane, position.u, Math.sign(position.q));
            const id = c.node + "/" + w.style;
            const stop = held.get(id);
            if (inRoad) assert.ok(traffic.commercial.requested.has(c.node), id);
            if (stop) {
              assert.equal(n, stop.last + 1, id);
              assert.ok(w.progress >= stop.progress, id);
              if (w.walking) {
                assert.ok(w.progress > stop.progress && w.leg.pace > 0, id);
                longest = Math.max(longest, (n - stop.start) / 30);
                resumed++;
                held.delete(id);
              } else {
                assert.equal(w.progress, stop.progress, id);
                stop.last = n;
              }
            }
            if (inRoad && !w.walking) {
              // A step can end in double support while a vehicle passes.
              // The pedestrian must stay on the crossing and set off again.
              assert.ok(
                w.progress > 0 && w.progress < 1 && w.leg.pace === 0,
                id,
              );
              if (!stop) {
                held.set(id, { progress: w.progress, start: n, last: n });
                pauses++;
              }
            }
            const actors = traffic.participants;
            for (const [j, a] of [
              ...actors,
              ...traffic.cycles.riders,
            ].entries()) {
              if (Math.hypot(a.x - w.x, a.z - w.z) > 9) continue;
              checks++;
              const car =
                j >= actors.length
                  ? riderSize
                  : a.bus !== undefined
                    ? busBody
                    : cars[trafficModel(a.slot ?? j)];
              const hit = hullContact(a, car, w, { width: 0.65, length: 0.6 });
              if (
                hit &&
                conflicts.length < 8 &&
                conflicts.at(-1)?.seed !== seed
              )
                conflicts.push({
                  seed,
                  n,
                  node: c.node,
                  edge: a.edge,
                  v: a.v,
                  depth: hit.depth,
                  progress: w.progress,
                  style: w.style,
                  wet,
                });
            }
          }
        }
        for (const [id, h] of held) assert.equal(h.last, n, id);
      }
      assert.equal(
        held.size,
        0,
        JSON.stringify({ seed, wet, held: [...held] }),
      );
    }
    console.log({
      nodes: pair.map((c) => c.node),
      sessions: count,
      wet,
      paired,
      pauses,
      resumed,
      longest,
      checks,
      totals,
      requests,
    });
    assert.equal(pauses, resumed);
    assert.ok(checks > 0);
    if (count >= 3) assert.ok(paired.every((n) => n > 0));
    assert.ok(totals.every((n) => n > 0) && requests.every((n) => n > 0));
  }
}
assert.deepEqual(conflicts, []);
