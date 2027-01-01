import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { net } from "./load-network.mjs";
import { Fleet } from "../core/fleet.ts";
import { Loops } from "../core/loops.ts";
import { landingParking } from "../core/hoya-landing.ts";
import { Traffic, resident } from "../core/traffic.ts";
import { approach } from "../core/venues.ts";
import { busBody } from "../core/transit.ts";
import {
  bodyCenter,
  hullDistance,
  hullContact,
  overlapsLevel,
  trafficModel,
} from "../core/contact.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { manner } from "../core/manners.ts";
import { observeFlow } from "./flow-trace.mjs";
import { betweenSteps } from "./between-steps.mjs";
const loops = new Loops(
  net,
  gunzipSync(readFileSync("public/fleet/loops.bin")),
);
const same = (a, b) => overlapsLevel(net, a, a.edge ?? 0, b, b.edge ?? 0);
const body = (p, i) =>
  p.bus !== undefined ? busBody : cars[trafficModel(p.slot ?? i)];
const dt = 1 / 30,
  hour = 17 + 40 / 60;
// Use the same player trajectory for every seed, independent of display timing.
const seeds = process.argv
  .slice(2)
  .filter((s) => !s.startsWith("--"))
  .map(Number);
if (!seeds.length)
  seeds.push(
    42,
    17,
    251,
    27,
    73,
    809,
    1547,
    113,
    8,
    41,
    931,
    1777,
    225,
    3141,
    190,
    999,
    1,
    207,
    907,
    13,
    436,
    629,
    0,
    3912,
  );
assert.ok(seeds.every(Number.isSafeInteger));
const starts = process.argv.includes("--starts"),
  trace = process.argv.includes("--trace"),
  strict = process.argv.includes("--strict");
let failures = 0;
const solar = process.argv.includes("--solar");
const spaces = solar ? landingParking(net) : [];
const sites = solar
  ? {
      "Solar norte": { edge: 26556, t: 0.065 },
      "Solar sur": { edge: -26556, t: 0.065 },
    }
  : {
      Felo: approach(net, "Centro Comercial Siete Palmas"),
      Hoya: { edge: 20021, t: 0.23 },
      // The return timetable includes two of the more assertive drivers.
      ...(starts ? { "Hoya vuelta": { edge: -20021, t: 0.18 } } : {}),
    };
for (const seed of seeds)
  for (const [site, start] of Object.entries(sites)) {
    const driver = new Traffic(net, 3, seed, true, hour);
    driver.fleet = new Fleet(net, loops, 3, seed, hour);
    const obs = observeFlow(driver, same, hullContact, body, hullDistance);
    const sub = process.argv.includes("--substeps")
      ? betweenSteps(same, hullContact, body, hullDistance)
      : undefined;
    let { edge, t } = start;
    const player = vehicle(0, net.point(edge, t, true));
    driver.populate(player);
    const passes = new Set(),
      parkHits = new Set();
    let seen = 0,
      peak = 0,
      approachGap = Infinity;
    const followers = new Map(),
      restarts = [];
    let stops = 0,
      unlit = 0,
      joined = 0,
      pulses = 0;
    const pair =
      site !== "Hoya"
        ? null
        : seed === 113
          ? { through: 3002, turning: 3299, out: 84822, feed: [238419] }
          : seed === 3141
            ? {
                through: 4832,
                turning: 9019,
                out: 26576,
                feed: [33906, 33907, 33908],
              }
            : null;
    const merge = pair && {
      ...pair,
      held: 0,
      min: Infinity,
      depth: 0,
      entered: false,
      mainFirst: false,
    };
    // Three starts after waiting in a queue. Limit speed to 9 km/h, hold a
    // constant speed, then brake and stop fully. The player follows the
    // fitted lane and ignores contact responses to preserve the same input.
    for (let k = 0; k < 75 * 30; k++) {
      const now = k * dt;
      const move = now % 25;
      player.v = Math.max(
        0,
        Math.min(2.5, (move - 8) * 1.5, (20 - move) * 1.5),
      );
      t += (player.v * dt) / net.len(edge);
      if (t > 1) {
        let rem = (t - 1) * net.len(edge);
        const next = net
          .choices(edge)
          .filter((i) => net.way(i)[0] === net.way(edge)[0] && i !== -edge);
        assert.equal(next.length, 1);
        edge = next[0];
        t = rem / net.len(edge);
      }
      Object.assign(player, net.point(edge, t, true));
      const center = { ...bodyCenter(player, cars[0]), edge };
      if (k && !(k % 30)) driver.populate(player, now);
      driver.tick(dt, now, player, edge);
      const all = driver.participants;
      if (merge) {
        const a = all.find((p) => p.slot === merge.through),
          b = all.find((p) => p.slot === merge.turning);
        if (a && b && same(a, b)) {
          const sa = body(a),
            sb = body(b);
          merge.min = Math.min(merge.min, hullDistance(a, sa, b, sb));
          merge.depth = Math.max(
            merge.depth,
            hullContact(a, sa, b, sb)?.depth ?? 0,
          );
          if (merge.feed.includes(b.edge) && b.v === 0 && b.braking)
            merge.held++;
          if (a.edge === merge.out && merge.feed.includes(b.edge))
            merge.mainFirst = true;
          if (b.edge === merge.out && b.v > 1) merge.entered = true;
        }
      }
      obs.step(center, cars[0], player.v);
      // Count distinct vehicles in the same 227 m stretch in both runs.
      // Check also the ends, where a car can overhang the next section.
      if (solar) {
        let nowOnRoad = 0;
        for (const [j, a] of all.entries()) {
          if (Math.abs(a.edge) === 26556) {
            passes.add(a.slot ?? "bus" + a.bus);
            nowOnRoad++;
          }
          if (Math.abs(a.x - 45485) > 50 || Math.abs(a.z - 12023) > 120)
            continue;
          for (const p of spaces) {
            if (Math.abs(a.x - p.x) > 8 || Math.abs(a.z - p.z) > 8) continue;
            const size = body(a, j);
            approachGap = Math.min(
              approachGap,
              hullDistance(a, size, p, cars[p.index]),
            );
            if (hullContact(a, size, p, cars[p.index]))
              parkHits.add(a.slot ?? "bus" + a.bus);
          }
        }
        seen += nowOnRoad;
        peak = Math.max(peak, nowOnRoad);
      }
      // Include the two crossings of the straight when selected. The open
      // sidewalks are checked in the rendered world with actual obstacles.
      // Promenade pairs are included. Sidewalk meshes require the app.
      const watch = (time) =>
        [
          ...driver.avenue.walkers,
          ...driver.commercial.walkers,
          driver.crossing?.person,
          ...(solar
            ? [26555, 26556].map((i) => resident(net, i, time, () => 0))
            : []),
        ]
          .filter(Boolean)
          .map((pos) => ({
            pos,
            d: Math.hypot(pos.x - player.x, pos.z - player.z),
          }));
      const walkers = watch(now);
      obs.people(walkers);
      sub?.record(
        all,
        center,
        cars[0],
        player.v,
        solar ? (delta) => watch(now + delta) : walkers,
      );
      for (const [i, a] of all.entries()) {
        const dx = center.x - a.x,
          dz = center.z - a.z,
          along = dx * Math.cos(a.yaw) + dz * Math.sin(a.yaw),
          across = dz * Math.cos(a.yaw) - dx * Math.sin(a.yaw);
        if (Math.abs(dx) > 16 || Math.abs(dz) > 16 || !same(a, center))
          continue;
        if (hullContact(a, body(a, i), center, cars[0])) obs.player(a);
        if (
          a.slot === undefined ||
          a.bus !== undefined ||
          Math.cos(a.yaw - center.yaw) < 0.94 ||
          along <= 0 ||
          Math.abs(across) > 1.7
        )
          continue;
        const gap = hullDistance(a, body(a, i), center, cars[0]);
        if (gap > 6) continue;
        let prev = followers.get(a.slot);
        if (!prev) {
          followers.set(
            a.slot,
            (prev = {
              style: manner(a.slot).profile,
              min: Infinity,
              steps: 0,
              last: -2,
            }),
          );
          joined++;
        }
        prev.min = Math.min(prev.min, gap);
        prev.steps++;
        if (starts) {
          // Require a continuous stop by both cars. Count a missing
          // observation as incomplete, never as a successful restart.
          if (prev.last !== k - 1) {
            prev.wait = 0;
            prev.pending = undefined;
          }
          if (player.v === 0) {
            prev.wait = a.v === 0 && gap < 3.5 ? prev.wait + 1 : 0;
            prev.pending = undefined;
          } else {
            if (prev.wait * dt >= 0.8) {
              prev.pending = {
                slot: a.slot,
                style: prev.style,
                start: k,
                steps: null,
              };
              restarts.push(prev.pending);
            }
            prev.wait = 0;
            if (prev.pending && a.v > 0.05) {
              prev.pending.steps = k - prev.pending.start;
              prev.pending = undefined;
            }
          }
        }
        if (a.v < 0.05 && player.v === 0 && gap < 3.5) {
          stops++;
          if (!a.braking) unlit++;
        }
        if (
          a.braking &&
          prev.last === k - 1 &&
          !prev.lit &&
          prev.on !== undefined &&
          k - prev.on < 10
        )
          pulses++;
        if (a.braking !== prev.lit && a.braking) prev.on = k;
        if (trace && (!(k % 9) || prev.lit !== a.braking))
          console.error(
            site,
            seed,
            now.toFixed(2),
            a.slot,
            edge,
            a.edge,
            player.v.toFixed(2),
            a.v.toFixed(2),
            gap.toFixed(2),
            +a.braking,
            (a.held ?? 0).toFixed(2),
            (a.alert ?? 0).toFixed(2),
          );
        prev.last = k;
        prev.lit = a.braking;
      }
    }
    const { pairs, playerContacts, pedestrians, following, checks } =
      obs.report();
    const stats = sub?.report();
    const bad =
      parkHits.size ||
      stats?.walking?.playerShown ||
      stats?.incidents.length ||
      stats?.playerContacts.length ||
      pairs.length ||
      playerContacts.length ||
      pedestrians.overlaps.length ||
      unlit ||
      pulses ||
      (merge &&
        (!merge.mainFirst || !merge.entered || !merge.held || merge.min < 1));
    if (bad) failures++;
    console.log(
      JSON.stringify({
        site,
        seed,
        checks,
        ...(solar
          ? {
              road: {
                count: passes.size,
                peak,
                seconds: seen * dt,
                parkHits: [...parkHits],
                gap: approachGap,
              },
            }
          : {}),
        ...(merge ? { merge } : {}),
        pairs,
        playerContacts,
        walkers: pedestrians.overlaps,
        closest: pedestrians.closest?.gap,
        following,
        stops,
        unlit,
        joined,
        pulses,
        ...(starts ? { restarts } : {}),
        ...(stats ? { sub: stats } : {}),
        followers: [...followers].map(([id, f]) => [
          id,
          f.style,
          f.steps,
          +f.min.toFixed(3),
        ]),
      }),
    );
  }
if (strict)
  assert.equal(failures, 0, "Contactos, espera o luces de freno en las colas");
