// node --import tsx tools/alferez-mouth-drive.mjs
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, vehicle, cars, gearRPM } from "../core/vehicle.ts";
import { frame } from "../core/light-frame.ts";
import { offset, schoolCurb, alferezCurb } from "../core/parking.ts";
import { bodyCenter, hullDistance, vehicleContact } from "../core/contact.ts";
import { clamp, distance } from "../core/network.ts";
import { terraceTurn } from "../core/terrace-traffic.ts";
import { terraceCars } from "../core/alferez-terrace.ts";
import { mouthCars } from "../core/alferez-mouth.ts";
import { forkCars } from "../core/pirez-fork.ts";

import { NorthStop, northStopGap } from "../core/norte-frame.ts";
import { northCars } from "../core/alferez-norte.ts";
const north = process.argv.includes("--north");
const parked = [
    ...terraceCars,
    ...(north ? northCars : [...mouthCars, ...forkCars]),
  ],
  leg = net.len(188665),
  entry = leg + net.len(188666);
function segment(e, t, dir) {
  return net.point(e * dir, dir === 1 ? t : 1 - t, true);
}
// Distances on the source links, measured from the node shared by both
// streets. Use exactly the same turn as a vehicle in the traffic flow.
function pose(turn, dir, s) {
  if (north) {
    if (turn && Math.abs(s) < 7) {
      const u = s * dir,
        a = dir === 1 ? 188670 : 56415,
        b = dir === 1 ? -56415 : -188670;
      const edge = u < 0 ? a : b;
      return terraceTurn(net, {
        edge,
        t: (u < 0 ? 1 : 0) + u / net.len(edge),
        next: u < 0 ? b : 0,
        fromTerrace: u >= 0 && dir === 1 ? a : undefined,
      });
    }
    if (s >= 0) return segment(-56415, s / net.len(56415), dir);
    if (!turn) return segment(-56416, 1 + s / net.len(56416), dir);
    for (const edge of [188670, 188669, 188668, 188667]) {
      if (-s <= net.len(edge)) return segment(edge, 1 + s / net.len(edge), dir);
      s += net.len(edge);
    }
    throw Error("Fuera de la lateral");
  }
  if (turn && Math.abs(s) < 7) {
    const u = s * dir,
      a = dir === 1 ? -188665 : -56419,
      b = dir === 1 ? 56419 : 188665;
    const edge = u < 0 ? a : b;
    return terraceTurn(net, {
      edge,
      t: (u < 0 ? 1 : 0) + u / net.len(edge),
      next: u < 0 ? b : 0,
      fromTerrace: u >= 0 && dir === 1 ? a : undefined,
    });
  }
  if (s >= 0) return segment(56419, s / net.len(56419), dir);
  if (!turn) return segment(56418, 1 + s / net.len(56418), dir);
  if (s < -entry)
    return segment(-188667, 1 + (s + entry) / net.len(188667), dir);
  if (s < -leg) return segment(-188666, 1 + (s + leg) / net.len(188666), dir);
  return segment(-188665, 1 + s / leg, dir);
}
const spans = (rows) =>
  Object.fromEntries(
    Object.keys(rows[0]).map((k) => {
      const values = rows.map((r) => r[k]);
      return [k, [Math.min(...values), Math.max(...values)]];
    }),
  );
// Only steering and pedals are controlled after launch. No change of
// location, orientation or wheel speed during the run.
function run(index, turn, dir, film, kph, stop = false) {
  const spec = cars[index],
    speed = kph / 3.6;
  const begin = dir === 1 ? -35 : 13,
    L = 48;
  const guide = (u) => pose(turn, dir, begin + dir * u);
  const c = vehicle(
    index,
    offset(guide(0), (spec.staticFront - 0.5) * spec.base, 0),
  );
  c.v = speed;
  c.gear = spec.ev || kph < 20 ? 1 : 2;
  c.rpm = gearRPM(c, c.gear);
  for (const w of c.tyres) w.omega = speed / spec.wheel;
  let edge = net.nearest(c, 8).edge,
    u = 0,
    load = Infinity,
    clear = Infinity,
    err = 0,
    lateral = 0,
    twist = 0,
    peak = 0;
  const assessment = new NorthStop();
  let missed = 0;
  let dwell = 0,
    margin = Infinity,
    move = 0,
    stoppedAt;
  for (let j = 0; j < 30 * 120; j += 4) {
    const b = bodyCenter(c, spec);
    while (u < L && distance(b, guide(u + 0.05)) < distance(b, guide(u)))
      u += 0.05;
    err = Math.max(err, Math.abs(frame(b, guide(u)).q));
    if (u >= L && north)
      assert.equal(missed, Number(turn && dir === 1 && !stop));
    if (u >= L)
      return {
        seconds: j / 120,
        err,
        load,
        clear,
        lateral,
        twist,
        peak,
        ...(stop ? { dwell, margin, move } : {}),
      };
    const rear = offset(c, -spec.staticFront * spec.base, 0);
    const local = frame(guide(u + Math.min(3.35, 1.96 + 0.29 * c.v)), rear);
    const rack = Math.atan(
      (2 * spec.base * local.q) / (local.u ** 2 + local.q ** 2),
    );
    const steer = clamp((rack * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1);
    edge = net.nearest(c, 14, false, edge).edge;
    if (
      north &&
      j % 12 === 0 &&
      assessment.check(
        edge * dir,
        b,
        spec.length,
        spec.width,
        Math.abs(c.v) * 3.6,
      )
    )
      missed++;
    const command = (speed - c.v) * 1.6 + net.grade(c, edge) * 9.81;
    const pedals = {
      gas: clamp(0.05 + command / 3.5, 0, 1),
      brake: clamp(-command / 6, 0, 1),
      clutch: 0,
      steer,
      hand: false,
    };
    if (stop && dwell < 1.5) {
      const gap = northStopGap(b, spec.length, spec.width);
      if (gap <= 0)
        throw Error("Sobrepasa la línea " + [index, kph, film, edge, u, gap]);
      if (u > 12 && u < 27) {
        const left = Math.max(0, 22.64 - u);
        const plan = Math.min(speed, Math.sqrt(4 * left));
        if (c.v > plan || left === 0 || dwell > 0) {
          pedals.gas = 0;
          pedals.brake =
            dwell > 0 || left < 0.06
              ? 0.57
              : clamp((c.v - plan) * 0.75 + 0.16, 0, 1);
        }
        if (Math.abs(c.v) < 0.028) {
          assert.equal(edge, 188669);
          if (!stoppedAt) stoppedAt = b;
          dwell += 1 / 30;
          margin = Math.min(margin, gap);
          move = Math.max(move, distance(b, stoppedAt));
        } else if (dwell > 0)
          throw Error("Se desplaza en espera " + [index, kph, film, c.v]);
      }
    }
    for (let h = 0; h < 4; h++) {
      const plane = net.contactPlane(c, edge, spec);
      advance(c, pedals, plane, !!film, true, false, undefined, film);
      const report = () =>
        JSON.stringify({
          j,
          index,
          dir,
          turn,
          kph,
          film,
          edge,
          u,
          err,
          x: c.x,
          z: c.z,
        });
      if (schoolCurb(c) || alferezCurb(c)) throw Error("Bordillo " + report());
      const pos = bodyCenter(c, spec);
      for (const p of parked)
        if (Math.abs(p.z - pos.z) < 7) {
          if (vehicleContact(c, p, cars[p.index]))
            throw Error("Aparcado " + report());
          clear = Math.min(clear, hullDistance(pos, spec, p, cars[p.index]));
        }
      peak = Math.max(peak, c.v * 3.6);
      twist = Math.max(twist, Math.abs(plane.twist) * 1000);
      if (j > 48) {
        lateral = Math.max(lateral, Math.abs(c.ay));
        c.tyres.forEach((w, k) => {
          load = Math.min(
            load,
            w.load /
              (spec.mass *
                9.81 *
                0.5 *
                (k < 2 ? spec.staticFront : 1 - spec.staticFront)),
          );
        });
      }
    }
  }
  throw Error("Tiempo agotado " + [index, turn, dir, kph, film, u]);
}
for (const turn of [true, false])
  for (const dir of [1, -1])
    for (const kph of turn ? [12, 18] : [20, 30])
      for (const film of [0, 3]) {
        const rows = cars.map((_, i) => run(i, turn, dir, film, kph)),
          r = spans(rows);
        console.log(
          JSON.stringify({ turn, dir, kph, film, runs: rows.length, ...r }),
        );
        assert.ok(
          r.err[1] < 0.24 &&
            r.load[0] > 0.6 &&
            r.clear[0] > 0.3 &&
            r.twist[1] < 11,
        );
      }

if (north)
  for (const film of [0, 3])
    for (const kph of [12, 18]) {
      const rows = cars.map((_, i) => run(i, true, 1, film, kph, true));
      const stats = spans(rows);
      console.log(
        JSON.stringify({ stop: true, kph, film, runs: rows.length, ...stats }),
      );
      assert.ok(
        stats.margin[0] > 0.1 &&
          stats.margin[1] < 1.6 &&
          stats.dwell[0] >= 1.5 &&
          stats.move[1] < 0.05,
      );
      assert.ok(
        stats.clear[0] > 0.3 && stats.err[1] < 0.28 && stats.load[0] > 0.45,
      );
    }
