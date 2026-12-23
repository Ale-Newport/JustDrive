import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, vehicle, cars, gearRPM } from "../core/vehicle.ts";
import {
  court,
  courtLane,
  courtLength,
  courtPoint,
  courtCars,
  courtPavement,
} from "../core/pirez-court.ts";
import { riseLane, riseStart, riseEnd } from "../core/pirez-rise.ts";
import {
  palmCars,
  palmLane,
  palmStart,
  palmEnd,
} from "../core/palm-crossing.ts";
import {
  terraceLane,
  terraceMin,
  terraceMax,
  terraceWay,
  terraceCars,
} from "../core/alferez-terrace.ts";
import {
  forkArm,
  forkCars,
  forkLane,
  forkStop,
  stopWidth,
  spurLane,
  spurLength,
  forkPavement,
} from "../core/pirez-fork.ts";
const merge = process.argv.includes("--merge");
const fork = merge || process.argv.includes("--fork");
const terrace = process.argv.includes("--terrace");
const palms = fork || terrace || process.argv.includes("--palms");
const uphill = palms || process.argv.includes("--rise");
import { path } from "../core/ring-lanes.ts";
import { clamp, distance } from "../core/network.ts";
import { offset, schoolCurb } from "../core/parking.ts";
import { vehicleContact, bodyCenter } from "../core/contact.ts";
import { frame } from "../core/light-frame.ts";

// Two drive-throughs and two deliberate turns into an empty aisle.
// The guides only command the pedals and steering. The chassis advances
// at 120 Hz on the loaded terrain, without snapping it to the guide.
function route(dir, enter) {
  if (merge)
    return { length: spurLength + 22 - 3, at: (d) => spurLane(d + 3, 1) };
  if (fork)
    return { length: 66, at: (d) => forkLane(dir > 0 ? -34 + d : 32 - d, dir) };
  if (terrace) {
    const from = terraceMin + 3.9,
      to = terraceMax - 3.9;
    return {
      length: to - from,
      at: (d) => terraceLane(dir > 0 ? from + d : to - d, dir),
    };
  }
  if (palms)
    return {
      length: palmEnd - palmStart,
      at: (d) => palmLane(dir > 0 ? palmStart + d : palmEnd - d, dir),
    };
  if (uphill) {
    const end = 96.3 + riseEnd;
    return {
      length: end - riseStart,
      at: (d) => {
        const s = dir > 0 ? riseStart + d : end - d;
        return s < riseStart
          ? courtLane(courtLength + s - riseStart, dir)
          : riseLane(s, dir);
      },
    };
  }
  const lane = (d) => courtLane(dir > 0 ? d : courtLength - d, dir);
  if (!enter) return { at: lane, length: courtLength };
  const entry = dir < 0 ? courtLength - 43 : 19;
  const start = lane(entry),
    { u, q } = frame(start, court);
  const axis = 8.33;
  const end = dir < 0 ? 8 : 2.4;
  const sp = dir < 0 ? 6.6 : 7.6;
  const arc = path(
    [
      [
        [u, q],
        [
          u + sp * Math.cos(start.yaw - court.yaw),
          q + sp * Math.sin(start.yaw - court.yaw),
        ],
        [axis, end + 6],
        [axis, end],
      ],
      [
        [axis, end],
        [axis, 0],
        [axis, -10],
        [axis, -20],
      ],
    ],
    courtPoint,
  );
  return {
    at: (d) => (d < entry ? lane(d) : arc(d - entry)),
    length: entry + arc.lengthMetres,
  };
}
const brisk = process.argv.includes("--thirty");
const run = (index, dir, film, enter) => {
  const r = route(dir, enter),
    spec = cars[index];
  const c = vehicle(index, r.at(0)),
    speed = enter ? 2.45 : brisk ? 30 / 3.6 : 5.5;
  c.v = speed;
  c.gear = brisk && !spec.ev ? 2 : 1;
  for (const w of c.tyres) w.omega = speed / spec.wheel;
  c.rpm = gearRPM(c, c.gear);
  let margin = Infinity,
    hold = 0,
    rollback = 0,
    rest;
  let s = 0,
    edge = net.nearest(c, 8).edge,
    err = 0,
    lateral = 0,
    minimum = 1,
    steer = 0,
    maxSpeed = 0;
  const fail = (reason) => ({
    index,
    dir,
    film,
    enter,
    reason,
    s,
    pos: frame(c, merge ? forkArm : court),
    margin,
    hold,
    rollback,
    v: c.v,
    err,
    lateral,
    minimum,
    steer,
  });
  for (let j = 0; j < 52 * 120; j += 4) {
    const b = bodyCenter(c, spec);
    while (s < r.length && distance(b, r.at(s + 0.05)) < distance(b, r.at(s)))
      s += 0.05;
    const near = r.at(s);
    const shift = frame(b, near).q;
    err = Math.max(err, Math.abs(shift));
    if (
      s >= r.length - 0.08 &&
      merge &&
      (hold < 45 || margin <= 0 || rollback > 0.22)
    )
      return fail("stop");
    if (s >= r.length - 0.08)
      return {
        margin,
        hold,
        rollback,
        index,
        dir,
        film,
        enter,
        err,
        lateral,
        minimum,
        steer,
        maxSpeed,
        time: j / 120,
        dist: c.dist,
      };
    const rear = offset(c, -spec.staticFront * spec.base, 0);
    const ahead = merge
      ? Math.min(3.1, 2.1 + 0.2 * c.v)
      : Math.min(3.2, (enter ? 1.95 : 2.55) + 0.35 * c.v);
    const target = r.at(s + ahead);
    const { u, q } = frame(target, rear);
    const rack = Math.atan((2 * spec.base * q) / (u * u + q * q));
    const request = clamp((rack * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1);
    const n = net.nearest(c, 46, false, edge);
    edge = n.edge;
    if (
      !edge ||
      (merge
        ? ![56663, 56418].includes(edge)
        : net.way(edge)[0] !==
          (terrace ? terraceWay : palms ? 158805039 : 158895468))
    )
      return fail("way");
    if (
      n.d > 3.92 &&
      !courtPavement(net.way(edge)[0], c) &&
      !forkPavement(net.way(edge)[0], c)
    )
      return fail("off");
    const grade = net.contactPlane(c, edge, spec).grade;
    let desired = speed;
    let braking = false;
    if (merge) {
      const angle = b.yaw - forkArm.yaw;
      const front =
        frame(b, forkArm).u +
        (spec.length * Math.abs(Math.cos(angle)) +
          spec.width * Math.abs(Math.sin(angle))) *
          0.5;
      const clearance = forkStop - stopWidth * 0.5 - front;
      if (hold < 45) {
        margin = Math.min(margin, clearance);
        desired = Math.min(
          speed,
          Math.sqrt(Math.max(0, 3.85 * (clearance - 1.21))),
        );
        braking = clearance < 1.45;
        if (braking && Math.abs(c.v) < 0.02) {
          hold++;
          rest ??= front;
        }
      } else
        desired = Math.min(
          speed,
          3.15 + Math.max(0, s - spurLength - 1) * 0.92,
        );
      if (rest !== undefined) rollback = Math.max(rollback, rest - front);
    }
    // Start braking before the ramp tapers. Add feed-forward to the
    // speed control so brake pressure does not spike at the last metre.
    const servo = (desired - c.v) * 1.6 + grade * 9.81;
    const command = braking
      ? hold
        ? -2.45
        : -1.02
      : merge && hold < 45
        ? Math.max(-1.16, servo - (desired < speed ? 1.63 : 0))
        : servo;
    const controls = {
      gas: clamp(0.05 + command / 3.5, 0, 1),
      brake: clamp(-command / 6, 0, 1),
      clutch: 0,
      steer: request,
      hand: false,
    };
    for (let h = 0; h < 4; h++) {
      advance(
        c,
        controls,
        net.contactPlane(c, edge, spec),
        !!film,
        true,
        false,
        undefined,
        film,
      );
      if (schoolCurb(c)) return fail("curb");
      if (
        (fork
          ? forkCars
          : terrace
            ? terraceCars
            : palms
              ? palmCars
              : courtCars
        ).some((p) => vehicleContact(c, p, cars[p.index]))
      )
        return fail("car");
      maxSpeed = Math.max(maxSpeed, c.v * 3.6);
      if (j > 48) {
        lateral = Math.max(lateral, Math.abs(c.ay));
        steer = Math.max(steer, (Math.abs(c.wheel) * 180) / Math.PI);
        for (const [k, w] of c.tyres.entries())
          minimum = Math.min(
            minimum,
            w.load /
              (spec.mass *
                9.81 *
                0.5 *
                (k < 2 ? spec.staticFront : 1 - spec.staticFront)),
          );
      }
    }
  }
  return fail("timeout");
};
let failures = 0;
for (const enter of brisk || uphill ? [false] : [false, true])
  for (const film of [0, 3]) {
    const rows = cars.flatMap((_, i) =>
      (merge ? [1] : [-1, 1]).map((d) => run(i, d, film, enter)),
    );
    const passed = rows.filter((r) => !r.reason);
    const spans = {};
    for (const k of [
      ...(merge ? ["margin", "rollback", "hold"] : []),
      "time",
      "maxSpeed",
      "err",
      "lateral",
      "steer",
      "minimum",
      "dist",
    ]) {
      const v = passed.map((r) => r[k]);
      spans[k] = [Math.min(...v), Math.max(...v)].map((x) => +x.toFixed(4));
    }
    failures += rows.length - passed.length;
    if (passed.length)
      assert.ok(
        passed.every((r) => r.minimum > 0.6 && r.err < (enter ? 0.32 : 0.22)),
        JSON.stringify(spans),
      );
    console.log(
      JSON.stringify({
        merge,
        fork,
        terrace,
        palms,
        uphill,
        enter,
        film,
        passed: passed.length,
        ...spans,
        issues: rows
          .filter((r) => r.reason)
          .map((r) => [r.index, r.dir, r.reason, Math.round(r.s)]),
        first: rows.find((r) => r.reason),
      }),
    );
  }
assert.equal(failures, 0);
