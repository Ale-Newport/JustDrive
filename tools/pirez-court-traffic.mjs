import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { court, courtCars, courtPoint } from "../core/pirez-court.ts";
import { schoolCurb, offset } from "../core/parking.ts";
import { angle, distance } from "../core/network.ts";
import { trafficModel, hullContact, hullDistance } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { frame } from "../core/light-frame.ts";

const issues = [];
for (const wet of [false, true]) {
  for (const followers of [false, true]) {
    let spot,
      maxLateral = 0,
      gap = 99,
      completed = 0,
      peak = 0,
      total = 0,
      time = 0;
    for (let k = 0; k < 8; k++)
      for (let j = 0; j < 4; j++) {
        const traffic = new Traffic(net, 1, 87, wet);
        const observer = courtPoint(-13, -28);
        // Opposing cars approach from outside the bend. The leading cars
        // have different initial speeds and the trailing cars follow their lanes.
        const add = (edge, t, v, rank) => {
          const slot = (k + rank) % 8;
          traffic.agents.push({
            ...net.point(edge, t, true),
            edge,
            next: net.choices(edge)[0],
            slot,
            t,
            v,
            target: 0.96,
            indicator: 0,
            braking: false,
            wait: 0,
            done: false,
          });
        };
        add(56655, 0.82, [5, 6.6, 8.3, 9.3][j], 0);
        add(-56660, 0.42, [8, 6, 5.5, 4][j], 1);
        if (followers) {
          add(56655, 0.06, 4.2, 2);
          add(-56661, 0.86, 5, 3);
        }
        const spec = (p) => cars[trafficModel(p.slot)];
        let bad = false;
        const fail = (why, p) => {
          if (!bad)
            issues.push([
              wet,
              followers,
              k,
              j,
              why,
              p.edge,
              Math.round(frame(p, court).u),
              +p.v.toFixed(2),
            ]);
          bad = true;
        };
        for (let n = 0; n < 30 * 36 && traffic.agents.length; n++) {
          const prev = traffic.agents.map((p) => ({ ...p }));
          traffic.tick(1 / 30, n / 30, observer);
          for (const [i, p] of traffic.agents.entries()) {
            const q = prev[i],
              s = spec(p);
            if (
              n > 24 &&
              Math.abs(q.edge) >= 56655 &&
              Math.abs(q.edge) <= 56660
            ) {
              const rate = Math.abs(angle(p.yaw - q.yaw)) * 30;
              const lat = rate * distance(p, q) * 30;
              if (lat > maxLateral)
                spot = [
                  p.edge,
                  +p.t.toFixed(2),
                  +p.v.toFixed(2),
                  +frame(p, court).u.toFixed(2),
                ];
              maxLateral = Math.max(maxLateral, lat);
              peak = Math.max(peak, p.v * 3.6);
            }
            total++;
            if (
              schoolCurb(
                vehicle(
                  trafficModel(p.slot),
                  offset(p, s.base * (s.staticFront - 0.5), 0),
                ),
              )
            )
              fail("curb", p);
            for (const c of courtCars)
              if (hullContact(p, s, c, cars[c.index])) fail("parked", p);
            for (const c of traffic.agents.slice(i + 1)) {
              const clearance = hullDistance(p, s, c, spec(c));
              gap = Math.min(gap, clearance);
              if (!clearance) fail("contact", p);
            }
          }
          traffic.agents = traffic.agents.filter(
            (p) => p.edge !== -56654 && p.edge !== 56661,
          );
          if (!traffic.agents.length) {
            completed++;
            time = Math.max(time, n / 30);
          }
        }
        if (traffic.agents.length) fail("timeout", traffic.agents[0]);
      }
    assert.ok(completed === 32 && gap > 0.6 && maxLateral < (wet ? 2.2 : 2.5));
    console.log(
      JSON.stringify({
        wet,
        followers,
        maxLateral,
        spot,
        gap,
        completed,
        peak,
        time,
        total,
        errors: issues.length,
        first: issues.slice(0, 2),
      }),
    );
  }
}
assert.deepEqual(issues, []);
