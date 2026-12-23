import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { northCars } from "../core/alferez-norte.ts";
import { nearNorth, northStopGap } from "../core/norte-frame.ts";
import { mouthCars } from "../core/alferez-mouth.ts";
import { terraceCars, terraceWay } from "../core/alferez-terrace.ts";
import {
  palmCars,
  nearPalm,
  palmWay,
  palmPoint,
} from "../core/palm-crossing.ts";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { distance, angle } from "../core/network.ts";

// Two cars approach each fork on nearly parallel paths. Use the actual
// traffic solver and road contacts. Stop recording only after both tails
// have passed the fork. The observer remains outside both lanes.
for (const wet of [false, true])
  for (const [start, turn, main, exit] of [
    [56415, -188670, -56416, -56415],
    [56415, 56416, -56416, -56415],
    [-56419, -56418, 56418, 56419],
    [-56419, 188665, 56418, 56419],
    [188668, 188669, -56416, -56415],
    [-188666, -188665, 56418, 56419],
    [-188666, -188665, -56419, -56418],
  ]) {
    const junction = net.node(net.to(main));
    let holds = 0,
      minBar = Infinity,
      maxBar = 0;
    let passed = 0,
      stops = 0,
      gap = Infinity,
      drift = 0,
      heading = 0,
      elapsed = 0;
    let errors = [],
      clearance = Infinity;
    for (let k = 0; k < 8; k++)
      for (const d of [5, 10, 14, 18, 21, 24]) {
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
        const a = add(start, 0.05, turn, k, 4.85);
        const b = add(
          main,
          1 - d / net.len(main),
          exit,
          (k + 3) % 8,
          k % 2 ? 5.5 : 3.75,
        );
        const watch = palmPoint(-45, 18);
        let stopped = false,
          waited = false;
        for (let n = 0; n < 750; n++) {
          const before = { ...a };
          traffic.tick(1 / 30, n / 30, watch);
          if (start === 188668 && a.edge === 188669) {
            const s = cars[trafficModel(a.slot)],
              margin = northStopGap(a, s.length, s.width);
            if (!a.done) {
              minBar = Math.min(minBar, margin);
              assert.ok(margin > 0.19);
            }
            if (a.done && !waited) {
              assert.ok(a.wait >= 1.5);
              holds++;
              maxBar = Math.max(maxBar, margin);
              waited = true;
            }
          }
          drift = Math.max(drift, distance(before, a));
          heading = Math.max(heading, Math.abs(angle(before.yaw - a.yaw)));
          const sep = hullDistance(
            a,
            cars[trafficModel(a.slot)],
            b,
            cars[trafficModel(b.slot)],
          );
          gap = Math.min(gap, sep);
          for (const actor of [a, b])
            for (const parked of start === 188668 || start === 56415
              ? northCars
              : mouthCars) {
              if (Math.abs(actor.z - parked.z) > 8) continue;
              const clearanceAt = hullDistance(
                actor,
                cars[trafficModel(actor.slot)],
                parked,
                cars[parked.index],
              );
              clearance = Math.min(clearanceAt, clearance);
              assert.ok(
                clearanceAt > 0,
                JSON.stringify({ k, d, n, turn, main, actor, parked }),
              );
            }
          if (!stopped && a.v < 0.07) {
            stops++;
            stopped = true;
          }
          if (sep <= 0 || n === 749) {
            errors.push([k, d, n, a.edge, a.t, a.v, b.edge, b.t, b.v]);
            break;
          }
          if (
            a.edge !== start &&
            b.edge !== main &&
            distance(a, junction) > 10 &&
            distance(b, junction) > 10 &&
            (start !== 188668 || a.edge === -56415) &&
            (start !== -188666 || a.edge === 56419)
          ) {
            passed++;
            elapsed = Math.max(elapsed, n / 30);
            break;
          }
        }
      }
    console.log(
      JSON.stringify({
        wet,
        turn,
        start,
        main,
        passed,
        ...(start === 188668 ? { minBar, maxBar, holds } : {}),
        stops,
        gap,
        drift,
        heading,
        clearance,
        elapsed,
        errors: errors.length,
        first: errors[0],
      }),
    );
    if (start === 188668)
      assert.ok(holds === 48 && minBar > 0.19 && maxBar < 1.3);
    if (
      start === -188666 ||
      start === -56419 ||
      start === 188668 ||
      start === 56415
    )
      assert.ok(Number.isFinite(clearance) && clearance > 0.35);
    assert.equal(passed, 48);
    assert.ok(drift < 0.3 && heading < 0.035 && gap > 0.35);
  }

// Preserve seed 9. Two vehicles used to meet nose to nose at the north
// fork after the second entered the same lane from an oncoming queue.
const lateralCars = [...terraceCars, ...mouthCars, ...northCars],
  mainCars = [...palmCars, ...northCars];
for (const wet of [false, true]) {
  let entries = 0,
    frames = 0;
  let closest = Infinity,
    parked = Infinity;
  for (let seed = 1; seed <= 10; seed++) {
    const traffic = new Traffic(net, 3, seed, wet),
      watch = palmPoint(-44, 7.3);
    const seen = new Set();
    for (let n = 0; n < 2400; n++) {
      if (n % 30 === 0) traffic.populate(watch);
      traffic.tick(1 / 30, n / 30, watch);
      const branches = traffic.agents.filter(
        (a) => net.way(a.edge)[0] === terraceWay,
      );
      assert.ok(branches.length <= 1);
      for (const a of traffic.agents) {
        const lateral = branches.includes(a);
        if (
          !lateral &&
          !(net.way(a.edge)[0] === palmWay && (nearPalm(a) || nearNorth(a)))
        )
          continue;
        if (lateral && !seen.has(a)) {
          entries++;
          seen.add(a);
        }
        frames++;
        const s = cars[trafficModel(a.slot)];
        for (const b of lateral ? lateralCars : mainCars) {
          if (Math.abs(a.z - b.z) > 7) continue;
          parked = Math.min(parked, hullDistance(a, s, b, cars[b.index]));
        }
        for (const b of traffic.agents) {
          if (a === b || Math.abs(a.z - b.z) > 7 || Math.abs(a.x - b.x) > 7)
            continue;
          const gap = hullDistance(a, s, b, cars[trafficModel(b.slot)]);
          assert.ok(
            gap > 0,
            JSON.stringify({ seed, n, i: a.edge, j: b.edge, wet }),
          );
          closest = Math.min(closest, gap);
        }
      }
    }
  }
  assert.ok(entries > 0 && parked > 0);
  console.log(JSON.stringify({ wet, entries, frames, closest, parked }));
}
