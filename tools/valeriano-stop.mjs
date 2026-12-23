// node --import tsx tools/valeriano-stop.mjs [--full]
// Brake hard in the middle of a lane change. The leader uses the normal
// steering, tyre contact and ABS model. Traffic sees the pose, not the pedals.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars, advance, vehicle, gearRPM } from "../core/vehicle.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { offset, avenueCurb } from "../core/parking.ts";
import { frame } from "../core/light-frame.ts";
import { angle, clamp } from "../core/network.ts";
import { Traffic } from "../core/traffic.ts";
import {
  valeriano,
  ringPoint,
  laneRadius,
  radius,
  ringWays,
} from "../core/valeriano.ts";
import { valerianoLinks } from "../core/valeriano-lanes.ts";
import { orbitPose, innerLane, planOrbit } from "../core/valeriano-orbit.ts";

const links = valerianoLinks(net);
const arms = [...links].filter(([, l]) => l.entry);
const ring = [...links].filter(([i]) => ringWays.has(net.way(i)[0]));
const full = process.argv.includes("--full"),
  failures = [];
const theta = (p) => Math.atan2(p.z - valeriano.z, p.x - valeriano.x);
const desc = (a) => [
  a.edge,
  a.slot,
  a.orbit?.phase,
  +a.v.toFixed(2),
  +radius(a).toFixed(2),
];
const spec = (a) => cars[trafficModel(a.slot)];
function lead(i, merge, phase, film, at) {
  const model = cars[i],
    speed = 5.5;
  // Midpoint of the lane change at the entrance bearing.
  const target = (s) =>
    orbitPose(
      { phase, base: 0, begin: 0 },
      ringPoint(merge - (s - 16) / laneRadius, laneRadius),
      s,
    );
  const c = vehicle(
    i,
    offset(target(-9), (model.staticFront - 0.5) * model.base, 0),
  );
  c.gear = 1;
  c.v = speed;
  c.rpm = gearRPM(c, 1);
  for (const w of c.tyres) w.omega = speed / model.wheel;
  const frames = [];
  let edge = net.nearest(c, 20).edge,
    applied,
    stopped,
    release,
    brakeDist,
    error = 0;
  let stopShare = 0,
    holdSpeed = 0;
  const station = (p) => laneRadius * angle(merge - theta(p)) + 16;
  for (let n = 0; n < 960; n++) {
    const pose = bodyCenter(c, model),
      rear = offset(c, -model.staticFront * model.base, 0);
    const s = station(pose);
    if (s > 54) break;
    const aim = target(s + ((2.4 + 0.34 * c.v) * laneRadius) / radius(pose));
    const local = frame(aim, rear),
      rack = Math.atan(
        (2 * model.base * local.q) / (local.u ** 2 + local.q ** 2),
      );
    const steer = clamp((rack * (1 + 0.012 * c.v * c.v)) / model.steer, -1, 1);
    edge = net.nearest(c, 20, false, edge).edge;
    if (s >= at && applied === undefined) applied = c.dist;
    if (
      applied !== undefined &&
      stopped === undefined &&
      Math.abs(c.v) < 0.03
    ) {
      stopped = n;
      release = n + 90;
      brakeDist = c.dist - applied;
    }
    const hold =
      applied !== undefined && (release === undefined || n < release);
    const command = (speed - c.v) * 1.6 + net.grade(c, edge) * 9.81;
    const pedals = {
      gas: hold ? 0 : clamp(0.05 + command / 3.5, 0, 1),
      brake: hold ? 1 : clamp(-command / 6, 0, 1),
      clutch: hold ? 1 : 0,
      steer,
      hand: false,
    };
    for (let sub = 0; sub < 4; sub++) {
      const plane = net.contactPlane(c, edge, model);
      advance(c, pedals, plane, !!film, true, false, undefined, film);
      if (
        hold &&
        stopped === undefined &&
        plane.patches.some((p) => p.paintShare > 0)
      )
        stopShare++;
      if (hold && stopped !== undefined)
        holdSpeed = Math.max(holdSpeed, Math.abs(c.v));
      assert.ok(!avenueCurb(c, net.way(edge)[0]));
    }
    const body = bodyCenter(c, model);
    error = Math.max(
      error,
      Math.abs(radius(body) - radius(target(station(body)))),
    );
    frames.push({
      s: station(body),
      body,
      edge,
      player: { x: c.x, z: c.z, yaw: c.yaw, v: c.v, side: c.side, index: i },
    });
  }
  assert.ok(
    stopped > 0 && brakeDist > 0 && frames.at(-1).s > 53,
    JSON.stringify({
      i,
      phase,
      film,
      at,
      stopped,
      brakeDist,
      end: frames.at(-1).s,
      v: c.v,
    }),
  );
  return {
    frames,
    release,
    brakeDist,
    error,
    holdSpeed,
    stopShare,
  };
}
function follower(angleAt, r, slot, speed) {
  for (const [edge, l] of ring) {
    const t = (laneRadius * angle(theta(l.position(0)) - angleAt)) / l.length;
    if (t < 0 || t >= 1) continue;
    const orbit = planOrbit(net, edge, 0.96);
    orbit.phase = r === innerLane ? "inside" : "outside";
    return {
      ...ringPoint(angleAt, r),
      orbit,
      edge,
      t,
      v: speed,
      slot,
      target: 0.94,
      done: false,
      braking: false,
      next: 0,
      indicator: 0,
      wait: 0,
    };
  }
  throw Error("Falta el tramo del anillo");
}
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
