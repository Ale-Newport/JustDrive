import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import {
  forkSite,
  forkStart,
  forkEnd,
  forkPoint,
  forkArm,
  forkStop,
  stopWidth,
  forkCars,
} from "../core/pirez-fork.ts";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { frame } from "../core/light-frame.ts";

const watch = forkPoint(2, 17),
  dt = 1 / 30;
const spec = (a) => cars[trafficModel(a.slot)];
for (const wet of [false, true]) {
  let cases = 0,
    stops = 0,
    gap = Infinity,
    margin = Infinity,
    elapsed = 0,
    wait = 0,
    parked = Infinity;
  const issues = [];
  for (let k = 0; k < 8; k++)
    for (const d of [6, 12, 17, 21])
      for (const [t, v] of [
        [-0.12, 6],
        [0.12, 7.5],
        [0.23, 6.6],
        [0.32, 5],
      ])
        for (const queue of [false, true]) {
          const traffic = new Traffic(net, 1, 37, wet);
          const add = (edge, t, next, slot, v) => {
            const a = {
              ...net.point(edge, t, true),
              edge,
              t,
              next,
              slot,
              v,
              target: 0.81,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            };
            traffic.agents.push(a);
            return a;
          };
          const branch =
            t < 0 ? add(56662, 1 + t, 56663, k, v) : add(56663, t, 56418, k, v);
          add(
            56417,
            1 - d / net.len(56417),
            56418,
            (k + 3) % 8,
            k % 2 ? 7.4 : 5.25,
          );
          if (queue)
            add(56417, 1 - (d + 12) / net.len(56417), 56418, (k + 4) % 8, 5.25);
          let stop = 0,
            dtMax = 0,
            clearance = Infinity,
            minimum = Infinity;
          for (let n = 0; n < 30 * 36 && traffic.agents.length; n++) {
            traffic.tick(dt, n * dt, watch);
            dtMax = n * dt;
            if (branch.edge === 56663 && !branch.done) {
              const ang = branch.yaw - forkArm.yaw;
              const bumper =
                (Math.abs(Math.cos(ang)) * spec(branch).length +
                  Math.abs(Math.sin(ang)) * spec(branch).width) *
                0.5;
              const clearanceNow =
                forkStop - stopWidth * 0.5 - frame(branch, forkArm).u - bumper;
              clearance = Math.min(clearance, clearanceNow);
              if (clearanceNow < 1.36 && branch.v < 0.06) stop += dt;
            }
            for (const a of traffic.agents) {
              for (const b of traffic.agents)
                if (a.slot < b.slot)
                  minimum = Math.min(
                    minimum,
                    hullDistance(a, spec(a), b, spec(b)),
                  );
              for (const p of forkCars)
                parked = Math.min(
                  parked,
                  hullDistance(a, spec(a), p, cars[p.index]),
                );
            }
            traffic.agents = traffic.agents.filter(
              (a) => a.edge !== 56418 || a.t < 0.45,
            );
          }
          if (
            traffic.agents.length ||
            stop < 1.38 ||
            minimum <= 0 ||
            clearance <= 0
          )
            issues.push({
              k,
              d,
              t,
              v,
              queue,
              stop,
              minimum,
              clearance,
              left: traffic.agents.map((a) => [a.edge, a.t, a.v, a.done]),
            });
          cases++;
          if (stop >= 1.38) stops++;
          elapsed = Math.max(elapsed, dtMax);
          wait = Math.max(wait, stop);
          gap = Math.min(gap, minimum);
          margin = Math.min(margin, clearance);
        }
  console.log(
    JSON.stringify({
      wet,
      cases,
      stops,
      gap,
      margin,
      elapsed,
      wait,
      parked,
      failed: issues.length,
      issues: issues.slice(0, 3),
    }),
  );
  assert.equal(issues.length, 0);
  assert.ok(parked > 0.9);
}

// Populate the full neighbourhood from the usual traffic generator.
// At the time cutoff some stopped drivers may still be waiting or turning.
function observe(wet) {
  let through = 0,
    stops = 0,
    merged = 0,
    gap = Infinity,
    frames = 0,
    wait = 0,
    parked = Infinity;
  for (let seed = 0; seed < 20; seed++) {
    const traffic = new Traffic(net, 3, seed, wet),
      seen = new Set(),
      held = new Set();
    for (let n = 0; n < 2700; n++) {
      if (n % 30 === 0) traffic.populate(watch);
      traffic.tick(dt, n * dt, watch);
      for (const a of traffic.agents) {
        if (![56417, 56418, 56663].includes(Math.abs(a.edge))) continue;
        if (a.edge === 56663) {
          wait = Math.max(wait, a.wait);
          if (a.wait >= 1.4 && !held.has(a)) {
            stops++;
            held.add(a);
          }
        }
        if (a.edge === 56418 && held.delete(a)) merged++;
        if (a.edge === 56417 && !seen.has(a)) {
          seen.add(a);
          through++;
        }
        const { u } = frame(a, forkSite);
        if (u < forkStart || u > forkEnd) continue;
        frames++;
        for (const p of forkCars)
          if (Math.abs(p.z - a.z) < 10)
            parked = Math.min(
              parked,
              hullDistance(a, spec(a), p, cars[p.index]),
            );
        for (const b of traffic.agents)
          if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 9) {
            const d = hullDistance(a, spec(a), b, spec(b));
            assert.ok(
              d > 0,
              JSON.stringify({ seed, n, wet, first: a.edge, other: b.edge }),
            );
            gap = Math.min(gap, d);
          }
      }
    }
  }
  console.log(
    JSON.stringify({ wet, through, stops, merged, gap, frames, wait, parked }),
  );
  assert.ok(merged > 0 && through > 0 && parked > 0 && Number.isFinite(gap));
}
for (const wet of [false, true]) observe(wet);
