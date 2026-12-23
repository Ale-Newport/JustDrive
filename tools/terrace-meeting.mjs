// node --import tsx tools/terrace-meeting.mjs [--reverse] [--early]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { frame } from "../core/light-frame.ts";
import { clamp, distance } from "../core/network.ts";
import { advance, vehicle, cars, shift } from "../core/vehicle.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { schoolCurb, offset } from "../core/parking.ts";
import { approach, venues } from "../core/venues.ts";
import {
  terraceAxis,
  terracePoint,
  terraceCars,
  terraceCentre,
} from "../core/alferez-terrace.ts";
import { meetingDriver } from "../core/terrace-meeting.ts";
import { Traffic } from "../core/traffic.ts";

// Use the selectable starts and the normal control inputs. The player
// accelerates from rest, holds the straight, passes the waiting car and
// stops beyond it. Keep simulating until the other car resumes its route.
const reverse = process.argv.includes("--reverse");
const early = process.argv.includes("--early");
function drive(start, index, slot, film) {
  const edge = start.edge;
  const dir = -Math.sign(edge);
  const c = vehicle(index, net.point(edge, start.t, true));
  assert.ok(shift(c, 1, 1, true));
  const spec = cars[index];
  const tr = new Traffic(net, 1, 37, !!film),
    a = meetingDriver(net, start);
  a.slot = slot;
  const other = cars[trafficModel(slot)];
  tr.agents.push(a);
  let min = Infinity,
    wall = Infinity,
    parked = Infinity,
    mirrors = Infinity,
    speed = 0,
    roll = 0,
    wait = 0,
    error = 0,
    lock = 0,
    jump = 0,
    backed = 0,
    backing = 0,
    parkedAt = 0,
    warning = 0;
  let entered = false,
    passed = false,
    merged = false;
  const origin = frame(c, terraceAxis).u;
  const detail = (j) =>
    JSON.stringify({
      j,
      index,
      slot,
      dir,
      film,
      min,
      mirrors,
      wall,
      parked,
      wait,
      parkedAt,
      backed,
      warning,
      backing,
      car: frame(c, terraceAxis),
      other: frame(a, terraceAxis),
    });
  const ticks = 30 * (reverse ? 46 : 36);
  for (let j = 0; j < ticks; j++) {
    const s = frame(c, terraceAxis).u;
    const traveled = (s - origin) * dir;
    const rear = offset(c, -spec.staticFront * spec.base, 0);
    const target = terracePoint(s + 3.1 * dir, terraceCentre);
    const { u, q } = frame(target, rear);
    const steer = clamp(
      (Math.atan((2 * spec.base * q) / (u * u + q * q)) *
        (1 + 0.012 * c.v * c.v)) /
        spec.steer,
      -1,
      1,
    );
    const hold = reverse && (!parkedAt || j / 30 < parkedAt + 1.6);
    const required =
      ((hold ? 2.45 : 4.25) - c.v) * 1.6 + net.grade(c, edge) * 9.81;
    const braking = traveled >= 49 || (hold && (!early || traveled >= 4));
    const pedals = {
      gas: braking ? 0 : clamp(0.05 + required / 3.5, 0, 1),
      brake: braking ? 0.68 : clamp(-required / 6, 0, 1),
      steer,
      clutch: 0,
      hand: false,
    };
    const last = { ...a };
    tr.tick(1 / 30, j / 30, c, edge);
    if (reverse) {
      if (a.v < 0) {
        assert.ok(a.reversing && a.indicator === -dir, detail(j));
        backed += distance(a, last);
        backing = Math.max(backing, -a.v);
      } else if (a.reversing && !backing) warning += 1 / 30;
      if (a.pullIn?.retreat?.parked && !parkedAt) {
        assert.ok(!a.v && !a.reversing && a.braking, detail(j));
        parkedAt = j / 30;
      }
    }
    jump = Math.max(jump, distance(last, a));
    const local = frame(a, terraceAxis),
      heading = a.yaw - terraceAxis.yaw;
    const side =
      (Math.abs(Math.cos(heading)) * other.width +
        Math.abs(Math.sin(heading)) * other.length) *
      0.5;
    wall = Math.min(wall, 1.95 - local.q - side, 3.18 + local.q - side);
    lock = Math.max(lock, Math.abs(a.wheel) / other.steer);
    roll = Math.max(roll, Math.abs(a.chassis.roll));
    if (a.pullIn) entered = true;
    if (a.pullIn && a.v === 0 && a.braking) wait += 1 / 30;
    if (entered && !a.pullIn) merged = true;
    for (const parkedCar of terraceCars)
      if (Math.abs(parkedCar.z - a.z) < 7)
        parked = Math.min(
          parked,
          hullDistance(a, other, parkedCar, cars[parkedCar.index]),
        );
    for (let k = 0; k < 4; k++) {
      const plane = net.contactPlane(c, edge, spec);
      advance(c, pedals, plane, !!film, true, false, undefined, film);
      if (schoolCurb(c)) throw Error("Bordillo " + detail(j));
      speed = Math.max(speed, c.v * 3.6);
      const p = bodyCenter(c, spec);
      const pos = frame(p, terraceAxis);
      error = Math.max(error, Math.abs(pos.q - terraceCentre));
      const d = (pos.u - local.u) * dir;
      if (d > 6) passed = true;
      if (Math.abs(d) < 8) {
        min = Math.min(min, hullDistance(p, spec, a, other));
        // Bound both mirror shells by a wider rectangle for the whole
        // body length, even when the mirrors are not yet opposite.
        const envelope = (s) => ({
          width: (s.width * 2 * 1.126) / 1.8,
          length: s.length,
        });
        mirrors = Math.min(
          mirrors,
          hullDistance(p, envelope(spec), a, envelope(other)),
        );
      }
      for (const b of terraceCars)
        if (Math.abs(b.z - p.z) < 7)
          parked = Math.min(parked, hullDistance(p, spec, b, cars[b.index]));
    }
    if (merged && passed && Math.abs(c.v) < 0.05) {
      assert.ok(
        min > 0.5 &&
          wall > 0.05 &&
          mirrors > 0.01 &&
          parked > 0.25 &&
          wait > 0.8 &&
          lock < (reverse ? 0.85 : 0.6) &&
          jump < (reverse ? 0.225 : 0.15),
        detail(j),
      );
      if (reverse)
        assert.ok(
          parkedAt > 10 &&
            parkedAt < 25 &&
            warning >= 0.9 &&
            backed > 14.65 &&
            backed < 15 &&
            backing <= (film ? 1.24 : 1.45),
          detail(j),
        );
      return {
        elapsed: (j + 1) / 30,
        min,
        mirrors,
        wall,
        parked,
        wait,
        speed,
        error,
        roll,
        lock,
        jump,
        ...(reverse ? { backed, backing, parkedAt, warning } : {}),
      };
    }
  }
  throw Error("No completado " + detail(ticks));
}
for (const venue of reverse ? venues.slice(57, 59) : venues.slice(52, 54)) {
  const start = approach(net, venue.name);
  for (const film of [0, 3]) {
    const rows = [];
    for (const index of cars.keys())
      for (let slot = 0; slot < 8; slot++)
        rows.push(drive(start, index, slot, film));
    const spans = Object.fromEntries(
      Object.keys(rows[0]).map((k) => {
        const v = rows.map((r) => r[k]);
        return [k, [Math.min(...v), Math.max(...v)]];
      }),
    );
    console.log(
      JSON.stringify({ edge: start.edge, film, runs: rows.length, ...spans }),
    );
  }
}
