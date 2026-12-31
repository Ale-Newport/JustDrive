import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { net } from "./load-network.mjs";
import { Fleet } from "../core/fleet.ts";
import { Loops } from "../core/loops.ts";
import { Traffic, resident } from "../core/traffic.ts";
import test from "node:test";
import { busBody } from "../core/transit.ts";
import {
  bodyCenter,
  hullDistance,
  hullContact,
  overlapsLevel,
  trafficModel,
} from "../core/contact.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { observeFlow } from "./flow-trace.mjs";
import { betweenSteps } from "./between-steps.mjs";
const loops = new Loops(
  net,
  gunzipSync(readFileSync("public/fleet/loops.bin")),
);
const same = (a, b) => overlapsLevel(net, a, a.edge ?? 0, b, b.edge ?? 0);
const body = (p, i) =>
  p.bus !== undefined ? busBody : cars[trafficModel(p.slot ?? i)];

// Repeat the southbound trip with a prescribed player trajectory. This test
// runs the real traffic controllers at 30 Hz, independent of display timing.
const sections = [...net.gc23.byEdge].filter(([, s]) => s.end[1] > s.start[1]);
function point(z) {
  const [edge, s] = sections.find(([, s]) => s.start[1] <= z && z <= s.end[1]);
  return {
    ...net.point(edge, (z - s.start[1]) / (s.end[1] - s.start[1]), true),
    edge,
  };
}
const hour = 22 + 38 / 60,
  foot = { length: 0.39, width: 0.46 };
function drive(seed) {
  const traffic = new Traffic(net, 3, seed, true, hour);
  traffic.fleet = new Fleet(net, loops, 3, seed, hour);
  const obs = observeFlow(traffic, same, hullContact, body, hullDistance);
  const sub = process.argv.includes("--substeps")
    ? betweenSteps(same, hullContact, body, hullDistance)
    : undefined;
  const player = vehicle(0, point(11128));
  traffic.populate(player);
  const ring = { closest: Infinity, held: 0, priority: 0, entry: 0 };
  const walk = { closest: Infinity, held: 0, crossed: 0, resumed: 0 };
  for (let k = 1; k <= 30 * 35; k++) {
    const t = k / 30,
      z = 11128 + (t < 6 ? (t * t * 14) / 12 : 14 * (t - 3));
    const p = point(z);
    Object.assign(player, p, { v: Math.min(14, (t * 14) / 6) });
    if (k % 30 === 1) traffic.populate(player, t - 0.025);
    traffic.tick(1 / 30, t, player, p.edge);
    const center = { ...bodyCenter(player, cars[0]), edge: p.edge };
    obs.step(center, cars[0], player.v);
    let w;
    const walkers = (extra) => {
      const people = [];
      for (const id of [60339, 64188]) {
        const pos = resident(net, id, t + extra, () => 0);
        if (pos && !pos.resting) {
          people.push({ pos, d: Math.hypot(pos.x - p.x, pos.z - p.z) });
          if (!extra && id === 60339) w = pos;
        }
      }
      return people;
    };
    obs.people(walkers(0));
    sub?.record(traffic.participants, center, cars[0], player.v, walkers);
    const agents = traffic.agents;
    const a = agents.find((a) => a.slot === 3002),
      b = agents.find((b) => b.slot === 2446),
      c = agents.find((c) => c.slot === 6662);
    if (a && b) {
      ring.closest = Math.min(
        ring.closest,
        hullDistance(a, body(a), b, body(b)),
      );
      if (a.v === 0 && a.braking && a.edge === 64190) ring.held++;
      if (!ring.priority && b.edge === 21747) ring.priority = k;
      if (!ring.entry && a.edge === 21747) ring.entry = k;
    }
    if (c && w) {
      walk.closest = Math.min(walk.closest, hullDistance(c, body(c), w, foot));
      if (c.v === 0 && c.braking && c.edge === 60339) walk.held++;
      if (w.progress > 0.98) walk.crossed = k;
    }
    if (c && c.edge === 60340 && c.v > 1 && !walk.resumed) walk.resumed = k;
  }
  const r = obs.report();
  return {
    seed,
    checks: r.checks,
    incidents: r.incidents,
    ...(sub ? { sub: sub.report() } : {}),
    ...(seed === 42 ? { ring, walk } : {}),
  };
}

if (process.argv.includes("--study")) {
  const seeds = process.argv
    .slice(process.argv.indexOf("--study") + 1)
    .map(Number);
  assert.ok(seeds.length && seeds.every(Number.isSafeInteger));
  for (const seed of seeds) console.log(JSON.stringify(drive(seed)));
} else
  test("Escaleritas · el turismo cede ante el anillo y el de la avenida deja libre el paso y vuelve a arrancar", () => {
    const { incidents, ring, walk } = drive(42);
    assert.deepEqual(incidents, []);
    assert.ok(
      ring.held > 0 &&
        ring.priority > 0 &&
        ring.entry > ring.priority &&
        ring.closest > 3,
    );
    assert.ok(walk.held > 30 && walk.closest > 1.5);
    assert.ok(walk.crossed > 0 && walk.resumed > walk.crossed);
  });
