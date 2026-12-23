// node --import tsx tools/valeriano-drive.mjs
// Measure both lanes with the same four-wheel contact model used in Drive.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars, advance, vehicle, gearRPM } from "../core/vehicle.ts";
import { bodyCenter } from "../core/contact.ts";
import { offset, avenueCurb } from "../core/parking.ts";
import { frame } from "../core/light-frame.ts";
import { angle, clamp } from "../core/network.ts";
import {
  valeriano,
  ringPoint,
  laneRadius,
  radius,
  kerb,
  outer,
} from "../core/valeriano.ts";

import { orbitPose, lap, innerLane, change } from "../core/valeriano-orbit.ts";

// Follow two changes per lap with steering and pedals. The reference gives
// a target point only. Tyre forces, suspension and transmission move the car.
function laneAt(sweep) {
  const x = (sweep * laneRadius) % lap;
  const enter = 15,
    returnAt = lap - 58;
  const t = Math.PI - sweep;
  if (x < enter || x >= returnAt + change) return ringPoint(t, laneRadius);
  if (x >= enter + change && x < returnAt) return ringPoint(t, innerLane);
  const inward = x < returnAt;
  return orbitPose(
    { phase: inward ? "in" : "out", base: 0, begin: inward ? enter : returnAt },
    ringPoint(t, laneRadius),
    x,
  );
}
const raw = Object.create(net);
raw.height = net.roadSurface.bind(net);
const theta = (p) => Math.atan2(p.z - valeriano.z, p.x - valeriano.x);

function run(i, r, kph, film, alternate = false) {
  const spec = cars[i],
    speed = kph / 3.6;
  const c = vehicle(
    i,
    offset(ringPoint(Math.PI, r), (spec.staticFront - 0.5) * spec.base, 0),
  );
  c.gear = spec.ev ? 1 : 2;
  c.v = speed;
  c.rpm = gearRPM(c, c.gear);
  for (const w of c.tyres) w.omega = speed / spec.wheel;
  let painted = 0,
    touched = 0,
    sweep = 0,
    error = 0,
    load = Infinity,
    lateral = 0,
    clear = Infinity,
    peak = 0,
    edge = net.nearest(c, 9).edge;
  for (let j = 0; j < 90 * 120; j += 4) {
    const b = bodyCenter(c, spec),
      rear = offset(c, -spec.staticFront * spec.base, 0);
    const ahead = 2.4 + 0.34 * c.v;
    const p = alternate
      ? laneAt(sweep + ahead / radius(b))
      : ringPoint(theta(b) - ahead / r, r);
    const local = frame(p, rear);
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
      if (alternate)
        for (const [k, patch] of plane.patches.entries()) {
          if (patch.paintShare > 0) {
            touched |= 1 << k;
            painted++;
          }
        }
      assert.ok(!avenueCurb(c, net.way(edge)[0]));
      const centre = bodyCenter(c, spec);
      const expected = alternate
        ? radius(laneAt(sweep + angle(theta(b) - theta(centre))))
        : r;
      error = Math.max(error, Math.abs(radius(centre) - expected));
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const v = radius(
            offset(centre, (x * spec.length) / 2, (z * spec.width) / 2),
          );
          clear = Math.min(clear, v - kerb, outer - v);
        }
      lateral = Math.max(lateral, Math.abs(c.ay));
      peak = Math.max(peak, c.v * 3.6);
      if (j >= 48)
        c.tyres.forEach((w, k) => {
          const staticLoad =
            spec.mass *
            9.81 *
            0.5 *
            (k < 2 ? spec.staticFront : 1 - spec.staticFront);
          load = Math.min(load, w.load / staticLoad);
        });
    }
    sweep += angle(theta(b) - theta(bodyCenter(c, spec)));
    if (sweep >= 4 * Math.PI)
      return {
        seconds: (j + 4) / 120,
        error,
        load,
        lateral,
        clear,
        peak,
        painted,
        touched,
      };
  }
  throw Error("No completó las dos vueltas");
}
for (const r of [innerLane, laneRadius]) {
  let before = 0,
    after = 0,
    bank = 0;
  for (let j = 0; j < 720; j++) {
    const p = ringPoint((-Math.PI * j) / 360, r);
    const edge = net.nearest(p, 8).edge;
    for (const spec of cars) {
      const x = raw.contactPlane(p, edge, spec),
        y = net.contactPlane(p, edge, spec);
      before = Math.max(before, 1000 * Math.abs(x.twist));
      after = Math.max(after, 1000 * Math.abs(y.twist));
      bank = Math.max(bank, Math.abs(y.bank + 0.013));
    }
  }
  console.log(
    JSON.stringify({ r, samples: 720 * cars.length, before, after, bank }),
  );
  assert.ok(after < before * 0.5 && bank < 0.002);
  for (const kph of [20, 30])
    for (const film of [0, 3]) {
      const results = cars.map((_, i) => run(i, r, kph, film));
      const max = (k) => Math.max(...results.map((row) => row[k]));
      const min = (k) => Math.min(...results.map((row) => row[k]));
      const stats = {
        r,
        kph,
        film,
        runs: results.length,
        seconds: max("seconds"),
        peak: max("peak"),
        error: max("error"),
        load: min("load"),
        clear: min("clear"),
        lateral: max("lateral"),
      };
      console.log(JSON.stringify(stats));
      assert.ok(stats.load > 0.35 && stats.clear > 0 && stats.error < 0.72);
    }
}
for (const kph of [20, 26])
  for (const film of [0, 3]) {
    const rows = cars.map((_, i) => run(i, laneRadius, kph, film, true));
    const stats = {
      changes: rows.length * 4,
      kph,
      film,
      touched: rows.filter((r) => r.touched).length,
      painted: rows.reduce((n, r) => n + r.painted, 0),
      error: Math.max(...rows.map((r) => r.error)),
      lateral: Math.max(...rows.map((r) => r.lateral)),
      load: Math.min(...rows.map((r) => r.load)),
      clear: Math.min(...rows.map((r) => r.clear)),
    };
    console.log(JSON.stringify(stats));
    assert.equal(stats.touched, cars.length);
    assert.ok(stats.load > 0.6 && stats.clear > 1.3 && stats.error < 0.4);
  }
