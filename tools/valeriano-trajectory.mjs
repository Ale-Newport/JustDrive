import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars, advance, vehicle, gearRPM } from "../core/vehicle.ts";
import { bodyCenter, trafficModel } from "../core/contact.ts";
import { offset, avenueCurb } from "../core/parking.ts";
import { frame } from "../core/light-frame.ts";
import { angle, clamp } from "../core/network.ts";
import {
  valeriano,
  ringPoint,
  laneRadius,
  radius,
  ringWays,
} from "../core/valeriano.ts";
import { valerianoLinks } from "../core/valeriano-lanes.ts";
import { orbitPose, innerLane, planOrbit } from "../core/valeriano-orbit.ts";

export const links = valerianoLinks(net);
const ring = [...links].filter(([i]) => ringWays.has(net.way(i)[0]));
export const theta = (p) => Math.atan2(p.z - valeriano.z, p.x - valeriano.x);
export const spec = (a) => cars[trafficModel(a.slot)];
export function lead(i, merge, phase, film, at, end = 54) {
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
  // Keep the same station through the angular wrap on the far side.
  const station = (p) => {
    const s = laneRadius * angle(merge - theta(p)) + 16;
    return s < -15 ? s + 2 * Math.PI * laneRadius : s;
  };
  for (let n = 0; n < 1200; n++) {
    const pose = bodyCenter(c, model),
      rear = offset(c, -model.staticFront * model.base, 0);
    const s = station(pose);
    if (s > end) break;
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
    stopped > 0 && brakeDist > 0 && frames.at(-1).s > end - 1,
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
    stopped,
    release,
    brakeDist,
    error,
    holdSpeed,
    stopShare,
  };
}
export function follower(angleAt, r, slot, speed) {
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
