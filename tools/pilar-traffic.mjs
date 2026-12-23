// node --import tsx tools/pilar-traffic.mjs [--full]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import {
  pilarCentre,
  pilarLocal,
  pilarCars,
  pilarPoint,
} from "../core/pilar.ts";
import { pilarRoute } from "../core/pilar-lanes.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { distance } from "../core/network.ts";
const notes = [];
const spec = (a) => cars[trafficModel(a.slot)];
const full = process.argv.includes("--full");
for (const wet of [false, true]) {
  let started = 0,
    passed = 0,
    stops = 0,
    parked = Infinity,
    margin = Infinity,
    brake = 0,
    wait = 0,
    player = Infinity;
  for (let code = 0; code < 8; code++)
    for (let seed = 0; seed < (full ? 8 : 1); seed++)
      for (const block of [false, true]) {
        const traffic = new Traffic(net, 0, seed, wet);
        const desc = (a) => [
          a.edge,
          a.lane?.pilar,
          +a.t.toFixed(2),
          +a.v.toFixed(2),
        ];
        const entry = new Map(),
          held = new Set();
        for (const [j, key] of ["SW SE", "WS WE", "EW ES"].entries()) {
          const k = key.split(" ")[(code >> j) & 1];
          const l = pilarRoute(k),
            e = l.edges[0];
          const a = {
            ...e.position(0),
            edge: e.edge,
            slot: (j + seed) % 8,
            t: 0,
            v: 2.6,
            next: e.next,
            lane: l,
            indicator: 0,
            target: 0.89,
            done: false,
            braking: false,
            wait: 0,
          };
          traffic.agents.push(a);
          entry.set(a, l);
          started++;
        }
        let fault;
        for (let n = 0; n < 75 * 30 && traffic.agents.length; n++) {
          const t = n / 30,
            occupied = block && t < 12;
          const c = occupied
            ? { ...pilarPoint(-0.55, -5.7), yaw: Math.PI, index: 10, v: 0 }
            : { ...pilarPoint(-42, 45), index: 10, v: 0 };
          const before = traffic.agents.map((a) => a.v);
          traffic.tick(1 / 30, t, c, occupied ? -224668 : 0);
          for (const [j, a] of traffic.agents.entries()) {
            brake = Math.max(brake, (before[j] - a.v) * 30);
            if (a.v < 0.05) held.add(a);
            if (occupied) {
              player = Math.min(
                player,
                hullDistance(
                  bodyCenter(c, cars[c.index]),
                  cars[c.index],
                  a,
                  spec(a),
                ),
              );
              if (distance(a, pilarPoint(pilarCentre.x, pilarCentre.z)) < 9.5)
                fault ??= ["yield", desc(a), t];
            }
            for (const b of traffic.agents.slice(0, j)) {
              const d = hullDistance(a, spec(a), b, spec(b));
              margin = Math.min(margin, d);
              if (d < 0.4) fault ??= [desc(a), desc(b), t, d];
            }
            for (const b of pilarCars)
              if (distance(a, b) < 10)
                parked = Math.min(
                  parked,
                  hullDistance(a, spec(a), b, cars[b.index]),
                );
          }
          traffic.agents = traffic.agents.filter((a) => {
            if (a.lane) return true;
            const l = entry.get(a);
            assert.ok(net.choices(l.edges.at(-1).edge).includes(a.edge));
            passed++;
            wait = Math.max(wait, t);
            return false;
          });
        }
        stops += held.size;
        if (fault || traffic.agents.length)
          notes.push({
            wet,
            code,
            block,
            seed,
            fault,
            rest: traffic.agents.map(desc),
          });
      }
  console.log(
    JSON.stringify({
      wet,
      started,
      passed,
      margin,
      parked,
      stops,
      wait,
      brake,
      player,
    }),
  );
  assert.ok(parked > 1 && brake < 5.001 && player > 3);
}
console.log(notes.length, JSON.stringify(notes.slice(0, 5)));
assert.equal(notes.length, 0);
