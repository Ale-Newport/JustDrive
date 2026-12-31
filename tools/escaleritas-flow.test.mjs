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
// Observe the physical positions on the surface roundabout, not the
// player's underground position. Only report cars that actually turn off.
function exitTrace(entry = false) {
  const dt = 1 / 30;
  const tracks = new Map();
  return {
    step(cars, k) {
      for (const a of cars) {
        const i = a.edge;
        if (
          entry
            ? (i < 19711 || i > 19713) && (i !== 228927 || a.from !== 19713)
            : i !== 21757 && i !== 21758 && (i < -19713 || i > -19711)
        )
          continue;
        let last = tracks.get(a);
        if (!last) {
          last = {
            start: k,
            slot: a.slot,
            secondsSignalling: 0,
            waiting: 0,
            turn: 0,
            step: 0,
            peakAcceleration: 0,
            checks: 0,
            min: Infinity,
          };
          tracks.set(a, last);
        }
        if (i === (entry ? 19713 : -19713)) last.left = true;
        if (entry ? i === 228927 && a.t >= 0.95 : i === -19711 && a.t >= 0.5)
          last.finished = true;
        if (!last.left && a.indicator === 1) last.secondsSignalling += dt;
        if (entry && i === 19713 && a.v === 0 && a.braking) last.waiting += dt;
        if (last.k === k - 1) {
          last.checks++;
          const change = a.yaw - last.yaw;
          const turn = Math.abs(Math.atan2(Math.sin(change), Math.cos(change)));
          last.turn = Math.max(last.turn, turn);
          const step = Math.hypot(a.x - last.x, a.z - last.z);
          last.step = Math.max(last.step, step);
          last.peakAcceleration = Math.max(
            last.peakAcceleration,
            (turn * (a.v + last.v) * 0.5) / dt,
          );
        }
        for (const b of cars) {
          if (a === b || !same(a, b)) continue;
          last.min = Math.min(last.min, hullDistance(a, body(a), b, body(b)));
        }
        Object.assign(last, { k, x: a.x, z: a.z, yaw: a.yaw, v: a.v });
      }
    },
    report() {
      return [...tracks.values()]
        .filter((r) => r.left)
        .map(
          ({
            start,
            slot,
            turn,
            checks,
            step,
            peakAcceleration,
            secondsSignalling,
            waiting,
            min,
            finished,
          }) => ({
            slot,
            start,
            checks,
            finished: !!finished,
            ...(entry ? { waiting } : { secondsSignalling }),
            turnRad: turn,
            stepM: step,
            peakLateralMps2: peakAcceleration,
            clearanceM: min,
          }),
        );
    },
  };
}
function drive(seed) {
  const traffic = new Traffic(net, 3, seed, true, hour);
  traffic.fleet = new Fleet(net, loops, 3, seed, hour);
  const obs = observeFlow(traffic, same, hullContact, body, hullDistance);
  const sub = process.argv.includes("--substeps")
    ? betweenSteps(same, hullContact, body, hullDistance)
    : undefined;
  const player = vehicle(0, point(11128));
  const exit =
    process.argv.includes("--exit") || !process.argv.includes("--study")
      ? exitTrace()
      : undefined;
  const entry = exit ? exitTrace(true) : undefined;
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
    exit?.step(agents, k);
    entry?.step(agents, k);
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
    ...(exit ? { exit: exit.report(), entry: entry.report() } : {}),
    ...(seed === 42 ? { ring, walk } : {}),
  };
}

if (process.argv.includes("--study")) {
  const seeds = process.argv
    .slice(process.argv.indexOf("--study") + 1)
    .map(Number);
  assert.ok(seeds.length && seeds.every(Number.isSafeInteger));
  for (const seed of seeds) console.log(JSON.stringify(drive(seed)));
} else {
  test("Escaleritas · la incorporación espera a los coches de la glorieta y vuelve a arrancar sin invadir el anillo", () => {
    const { entry, incidents } = drive(809);
    const joining = entry.find((r) => r.slot === 9496);
    assert.deepEqual(incidents, []);
    assert.ok(joining?.finished && joining.waiting > 8 && joining.waiting < 14);
    assert.ok(joining.turnRad < 0.025 && joining.peakLateralMps2 < 3.2);
    assert.ok(joining.clearanceM > 1.4);
  });
  test("Escaleritas · el turismo cede ante el anillo y el de la avenida deja libre el paso y vuelve a arrancar", () => {
    const { incidents, ring, walk, exit } = drive(42);
    const turning = exit.find((r) => r.slot === 5213);
    assert.ok(turning?.finished && turning.secondsSignalling > 3);
    assert.ok(turning.turnRad < 0.04 && turning.peakLateralMps2 < 3.2);
    assert.ok(turning.clearanceM > 4);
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
}
