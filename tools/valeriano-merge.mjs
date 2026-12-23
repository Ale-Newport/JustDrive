// node --import tsx tools/valeriano-merge.mjs
// Pass the four merges while crossing the lane divider. Keep the driver's
// physical path fixed across repeats, vary only the arrival at the yield.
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
import { orbitPose } from "../core/valeriano-orbit.ts";

const arms = [...valerianoLinks(net)].filter(([, l]) => l.entry);
assert.equal(arms.length, 4);
const theta = (p) => Math.atan2(p.z - valeriano.z, p.x - valeriano.x);

function pass(i, merge, phase, kph, film, summary) {
  const spec = cars[i],
    speed = kph / 3.6;
  const target = (s) =>
    orbitPose(
      { phase, base: 0, begin: phase === "out" ? -39 : -18 },
      ringPoint(merge - s / laneRadius, laneRadius),
      s,
    );
  const c = vehicle(
    i,
    offset(target(-59), (spec.staticFront - 0.5) * spec.base, 0),
  );
  c.gear = spec.ev ? 1 : 2;
  c.v = speed;
  c.rpm = gearRPM(c, c.gear);
  for (const w of c.tyres) w.omega = speed / spec.wheel;
  const frames = [];
  let edge = net.nearest(c, 20).edge,
    paint = 0;
  for (let tick = 0; tick < 900; tick++) {
    const b = bodyCenter(c, spec),
      rear = offset(c, -spec.staticFront * spec.base, 0);
    const s = laneRadius * angle(merge - theta(b));
    if (s > 54) break;
    const aim = target(s + ((2.4 + 0.34 * c.v) * laneRadius) / radius(b));
    const local = frame(aim, rear);
    const rack = Math.atan(
      (2 * spec.base * local.q) / (local.u ** 2 + local.q ** 2),
    );
    const steer = clamp((rack * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1);
    edge = net.nearest(c, 20, false, edge).edge;
    const command = (speed - c.v) * 1.6 + net.grade(c, edge) * 9.81;
    const pedals = {
      gas: clamp(0.05 + command / 3.5, 0, 1),
      brake: clamp(-command / 6, 0, 1),
      clutch: 0,
      steer,
      hand: false,
    };
    for (let h = 0; h < 4; h++) {
      const plane = net.contactPlane(c, edge, spec);
      advance(c, pedals, plane, !!film, true, false, undefined, film);
      for (const [k, p] of plane.patches.entries())
        if (p.paintShare > 0) paint |= 1 << k;
      assert.ok(!avenueCurb(c, net.way(edge)[0]));
    }
    const body = bodyCenter(c, spec);
    const at = laneRadius * angle(merge - theta(body));
    summary.error = Math.max(
      summary.error,
      Math.abs(radius(body) - radius(target(at))),
    );
    frames.push({
      s: at,
      body,
      edge,
      player: { x: c.x, z: c.z, yaw: c.yaw, v: c.v, side: c.side, index: i },
    });
  }
  assert.ok(frames.at(-1).s > 53);
  summary.wheels[paint] = (summary.wheels[paint] ?? 0) + 1;
  return frames;
}

function encounter(frames, i, edge, l, delay, wet, summary, detail) {
  const tr = new Traffic(net, 0, 17, wet),
    a = {
      ...l.position(0),
      edge,
      t: 0,
      v: Math.min(3.2, Math.sqrt(l.hold * 2)),
      slot: (i + delay) % 8,
      target: 0.89,
      done: false,
      braking: false,
      next: 0,
      indicator: 0,
      wait: 0,
    };
  tr.agents.push(a);
  const spec = cars[trafficModel(a.slot)];
  let tick = 0,
    clearance = Infinity,
    held = false,
    joined = null,
    started = null;
  for (const f of frames) {
    if (f.s < -delay) continue;
    tr.tick(1 / 30, tick++ / 30, f.player, f.edge);
    if (a.v < 0.1 && a.edge === edge) held = true;
    if (a.edge === edge && a.t * l.length > l.hold + 1.7) started ??= f.s;
    if (ringWays.has(net.way(a.edge)[0])) joined ??= f.s;
    const d = hullDistance(f.body, cars[i], a, spec);
    clearance = Math.min(clearance, d);
  }
  summary.runs++;
  summary.clearance = Math.min(summary.clearance, clearance);
  summary.stop += +held;
  summary.joins += +(joined !== null);
  if (clearance < 1 || joined === null || (started ?? joined) < 0) {
    throw Error(
      JSON.stringify({
        edge,
        i,
        delay,
        ...detail,
        clearance,
        joined,
        started,
        held,
      }),
    );
  }
}
for (const film of [0, 1, 3]) {
  const summary = {
    film,
    runs: 0,
    stop: 0,
    joins: 0,
    clearance: Infinity,
    error: 0,
    wheels: {},
  };
  for (const [edge, l] of arms)
    for (const phase of ["in", "out"])
      for (const kph of [18, 26])
        for (const i of cars.keys()) {
          const frames = pass(i, l.merge, phase, kph, film, summary);
          for (const delay of [14, 22, 30, 36, 39])
            encounter(frames, i, edge, l, delay, !!film, summary, {
              phase,
              kph,
            });
        }
  assert.equal(summary.runs, 960);
  assert.equal(summary.joins, summary.runs);
  assert.ok(
    summary.stop > 750 && summary.error < 0.34 && summary.wheels[15] > 50,
  );
  console.log(summary);
}
