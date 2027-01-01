// No pedestrian reservation. A short queue beyond the zebra alone
// should make the approaching driver leave the whole width clear.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { hoyaLanding } from "../core/hoya-landing.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { manner } from "../core/manners.ts";
const dt = 1 / 30;
for (const edge of [26556, -26556])
  for (const wet of [false, true])
    for (const offset of [5.5, 8, 10.5])
      for (let slot = 0; slot < 32; slot++) {
        const r = hoyaLanding(net, net.to(edge));
        const way = edge + 1;
        const sim = new Traffic(net, 1, 37, wet, 18);
        const t = 1 - 31 / net.len(edge);
        const a = {
          ...net.point(edge, t, true),
          edge,
          leg: 0,
          slot,
          t,
          next: way,
          target: 0.96,
          v: 8.4,
          indicator: 0,
          braking: false,
          wait: 0,
          done: false,
        };
        sim.agents.push(a);
        const spec = cars[trafficModel(slot)];
        const p = vehicle(0, net.point(way, offset / net.len(way), true));
        let held = 0,
          unlit = 0,
          room = Infinity,
          gap = Infinity,
          release,
          passed;
        for (let k = 0; k < 20 * 30; k++) {
          const now = k * dt;
          if (now >= 8) p.v = Math.min(5, p.v + 1.6 * dt);
          p.x += dt * p.v * Math.cos(p.yaw);
          p.z += dt * p.v * Math.sin(p.yaw);
          sim.tick(dt, now + (edge > 0 ? 61 : 87), p, way);
          gap = Math.min(
            gap,
            hullDistance(a, spec, bodyCenter(p, cars[0]), cars[0]),
          );
          if (now < 8) {
            if (a.v < 0.05) {
              held++;
              if (!a.braking) unlit++;
            }
            const rel = a.yaw - r.yaw;
            const nose =
              (spec.length * Math.abs(Math.cos(rel)) +
                spec.width * Math.abs(Math.sin(rel))) /
              2;
            room = Math.min(room, Math.abs(r.local(a).u) - 2 - nose);
          } else if (a.v > 0.1 && release === undefined) release = now - 8;
          if (a.edge !== edge) {
            passed = now;
            break;
          }
        }
        const row = {
          edge,
          wet,
          slot,
          profile: manner(slot).profile,
          offset,
          room,
          gap,
          held,
          unlit,
          release,
          passed,
        };
        console.log(JSON.stringify(row));
        assert.ok(
          held > 15 &&
            !unlit &&
            room > 1 &&
            gap > 0.75 &&
            release >= 0 &&
            passed > 8,
          JSON.stringify(row),
        );
      }
