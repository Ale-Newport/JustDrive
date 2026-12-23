// node --import tsx tools/valeriano-stop.mjs [--full]
// Brake hard in the middle of a lane change. The leader uses the normal
// steering, tyre contact and ABS model. Traffic sees the pose, not the pedals.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars } from "../core/vehicle.ts";
import { hullDistance } from "../core/contact.ts";
import { Traffic } from "../core/traffic.ts";
import { laneRadius, radius } from "../core/valeriano.ts";
import { innerLane } from "../core/valeriano-orbit.ts";
import { theta, spec, lead, follower, links } from "./valeriano-trajectory.mjs";
const arms = [...links].filter(([, l]) => l.entry);
const full = process.argv.includes("--full"),
  failures = [];
const desc = (a) => [
  a.edge,
  a.slot,
  a.orbit?.phase,
  +a.v.toFixed(2),
  +radius(a).toFixed(2),
];
function run(sequence, entry, i, phase, film, at, r, dist, result) {
  const { frames, release } = sequence;
  const tr = new Traffic(net, 0, 82, !!film);
  const t0 = theta(frames[0].body);
  const first = follower(t0 + dist / r, r, i % 8, film ? 4.7 : 5.5);
  const second = follower(
    t0 + (dist + 11) / r,
    r,
    (i + 2) % 8,
    film ? 4.7 : 5.5,
  );
  tr.agents.push(first, second);
  let min = 99,
    m = 99,
    stopped = false,
    delta = null,
    brake = 0,
    contact;
  for (const [n, f] of frames.entries()) {
    const v = first.v,
      w = second.v;
    tr.tick(1 / 30, n / 30, f.player, f.edge);
    brake = Math.max(brake, (v - first.v) * 30, (w - second.v) * 30);
    if (n < release && first.v < 0.07) stopped = true;
    if (n >= release && first.v > 1 && delta === null)
      delta = (n - release) / 30;
    for (const a of tr.agents) {
      const d = hullDistance(f.body, cars[i], a, spec(a));
      min = Math.min(min, d);
      if (d < 0.4) contact ??= { n, d, a: desc(a), v: f.player.v, s: f.s };
    }
    const gap = hullDistance(first, spec(first), second, spec(second));
    m = Math.min(m, gap);
    if (gap < 0.4) contact ??= { n, gap, a: desc(first), b: desc(second) };
  }
  if (contact || delta === null || first.v < 1 || second.v < 1)
    failures.push({
      entry,
      i,
      phase,
      film,
      at,
      r,
      dist,
      contact,
      m,
      min,
      delta,
      first: desc(first),
      second: desc(second),
    });
  result.runs++;
  result.held += Number(stopped);
  result.player = Math.min(result.player, min);
  result.traffic = Math.min(result.traffic, m);
  result.maxWait = Math.max(result.maxWait, delta ?? 0);
  result.braking = Math.max(result.braking, brake);
}
for (const film of [0, 3]) {
  const result = {
    film,
    runs: 0,
    held: 0,
    player: Infinity,
    traffic: Infinity,
    braking: 0,
    maxWait: 0,
    error: 0,
    brake: [Infinity, 0],
    onPaint: 0,
    holdSpeed: 0,
  };
  for (const [edge, l] of arms)
    for (const phase of ["in", "out"])
      for (const at of [9, 15, 22])
        for (const i of full ? cars.keys() : [0, 10]) {
          const s = lead(i, l.merge, phase, film, at);
          result.error = Math.max(result.error, s.error);
          result.holdSpeed = Math.max(result.holdSpeed, s.holdSpeed);
          result.brake[0] = Math.min(result.brake[0], s.brakeDist);
          result.brake[1] = Math.max(result.brake[1], s.brakeDist);
          result.onPaint += Number(s.stopShare > 0);
          for (const r of [innerLane, laneRadius])
            for (const dist of [9, 12, 16])
              run(s, edge, i, phase, film, at, r, dist, result);
        }
  console.log(JSON.stringify(result));
  assert.equal(result.runs, 4 * 2 * 3 * (full ? cars.length : 2) * 2 * 3);
  assert.ok(result.braking <= 5.001 && result.error < 0.3);
  assert.ok(result.holdSpeed < 0.03 && result.onPaint > 0);
}
console.log(failures.length, JSON.stringify(failures.slice(0, 6)));
assert.equal(failures.length, 0);
