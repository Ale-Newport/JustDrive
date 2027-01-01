// Replay the same signed approach with individual drivers. Isolate a
// pedestrian stop from following, parking and junction reservations.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic, walker, landingPair } from "../core/traffic.ts";
import { manner } from "../core/manners.ts";
import { hoyaLanding, landingSetback } from "../core/hoya-landing.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";

const dt = 1 / 30;
const pairs = process.argv.includes("--pairs");
for (const edge of [26556, -26556]) {
  const approach = hoyaLanding(net, net.to(edge));
  const observer = { ...approach.world(12, 21), yaw: 0 };
  for (const wet of [false, true])
    for (const distance of [41, 26])
      for (let slot = 0; slot < 32; slot++) {
        const sim = new Traffic(net, 1, 37, wet, 17 + 40 / 60);
        const t = 1 - distance / net.len(edge);
        const a = {
          ...net.point(edge, t, true),
          edge,
          leg: 0,
          slot,
          t,
          next: edge + 1,
          target: 0.96,
          v: 8.4,
          indicator: 0,
          braking: false,
          wait: 0,
          done: false,
        };
        sim.agents.push(a);
        const body = cars[trafficModel(slot)];
        let onset,
          peak = 0,
          held = 0,
          unlit = 0,
          hard = 0,
          clearance = Infinity,
          stop = Infinity;
        let demand = 0,
          moved;
        for (let k = 0; k < 900 && a.edge === edge; k++) {
          const now = (edge < 0 ? 34 : 16) + k * dt;
          const before = a.v;
          sim.tick(dt, now, observer);
          const decel = (before - a.v) / dt;
          const clock = sim.walkTime(edge, now);
          const foot = walker(net, edge, clock);
          // Count the approach even if the pair has to wait on the kerb.
          if (!foot && clock >= (edge < 0 ? 34 : 16)) {
            if (held && moved === undefined && a.v > 0.05) moved = k;
            continue;
          }
          demand = k;
          assert.equal(a.edge, edge);
          if (!a.v && !a.braking) unlit++;
          if (foot && !a.v) held++;
          const remaining = (1 - a.t) * net.len(edge);
          if (decel > 0.74 && onset === undefined) onset = remaining;
          peak = Math.max(peak, decel);
          if (decel > 3) hard++;
          stop = Math.min(
            stop,
            remaining - body.length / 2 - landingSetback(edge),
          );
          if (!foot) continue;
          const people = pairs
            ? landingPair(net, edge, clock, 17 + 40 / 60, 3)
            : [foot];
          if (pairs && (people?.length !== 2 || people.some((p) => !p.walking)))
            throw Error("Falta la pareja en el paso");
          for (const person of people)
            clearance = Math.min(
              clearance,
              hullDistance(a, body, person, { length: 0.59, width: 0.62 }),
            );
        }
        const data = {
          edge,
          wet,
          distance,
          slot,
          profile: manner(slot).profile,
          pedestrians: pairs ? 2 : 1,
          delay: sim.landingDelay[net.to(edge) - 27324],
          onset,
          peak,
          hard,
          held,
          unlit,
          stop,
          clearance,
          reaction: (moved - demand - 1) * dt,
        };
        console.log(JSON.stringify(data));
        assert.ok(
          held > 0 &&
            moved > demand &&
            !unlit &&
            stop > 0.15 &&
            clearance > 2.5 &&
            onset !== undefined &&
            a.edge === edge + 1,
          JSON.stringify(data),
        );
      }
}
