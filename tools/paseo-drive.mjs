// Reproduce with node --import tsx tools/paseo-drive.mjs
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, vehicle, cars, gearRPM } from "../core/vehicle.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  avenues,
  avenueEdge,
  avenue,
  crossSection,
  avenuePose,
} from "../core/avenue.ts";
import { offset, avenueCurb, avenueParking } from "../core/parking.ts";
import { bodyCenter, hullDistance, vehicleContact } from "../core/contact.ts";
import { clamp } from "../core/network.ts";
import { ease } from "../core/profile.ts";
import { avenuePaths, Bus, busBody } from "../core/transit.ts";
const service = process.argv.includes("--bus");
const ends = process.argv.includes("--ends");
assert.ok(!service || !ends);
const sections = ends
  ? [
      { a: avenues[0], lo: -272, hi: -195 },
      { a: avenues[0], lo: 123, hi: 187 },
      { a: avenues[1], lo: -186, hi: -122 },
      { a: avenues[1], lo: 190, hi: 272 },
    ]
  : avenues.map((a) => ({ a, lo: -130, hi: 118 }));
const parked = avenueParking(net);
// Use the same height source before applying the final crossfall correction.
// No change to the live network or to other districts.
const raw = Object.create(net);
raw.height = net.roadSurface.bind(net);
const inner = (lane, u) =>
  lane === "change"
    ? ease(u, -66, -23) * ease(u, 65, 21)
    : lane === "inner"
      ? 1
      : 0;
const route = (a, lane, u) => {
  if (ends) return avenuePose(a, u);
  const { main } = crossSection(a, u);
  const p = at(u, main - a.gap * inner(lane, u), a.site);
  p.yaw += Math.atan(a.slope);
  return p;
};
const spans = (rows) =>
  Object.fromEntries(
    Object.keys(rows[0]).map((k) => {
      const values = rows.map((r) => r[k]);
      return [k, [Math.min(...values), Math.max(...values)]];
    }),
  );
for (const { a, lo, hi } of service ? [] : sections)
  for (const lane of ends ? ["main"] : ["inner", "main", "bus"]) {
    const rows = [];
    for (let u = lo; u <= hi; u += 0.25) {
      const p = lane === "bus" ? avenuePose(a, u, true) : route(a, lane, u);
      const e = net.nearest(p, 8).edge;
      assert.equal(avenue(net.way(e)[0])?.way, a.way);
      for (const spec of cars) {
        const c = offset(p, (spec.staticFront - 0.5) * spec.base, 0);
        const old = raw.contactPlane(c, e, spec),
          now = net.contactPlane(c, e, spec);
        rows.push({
          before: 1000 * Math.abs(old.twist),
          after: 1000 * Math.abs(now.twist),
          grade: now.grade,
          bank: now.bank,
        });
      }
    }
    const range = spans(rows);
    console.log(
      JSON.stringify({
        way: a.way,
        lo,
        hi,
        lane,
        samples: rows.length,
        ...range,
      }),
    );
    assert.ok(range.after[1] < range.before[1]);
  }
if (!process.argv.includes("--surface")) {
  // The guide moves only steering and pedals. With --bus the coach runs
  // through its real dwell cycle and checks the passing vehicle at 30 Hz.
  // Exclude the reserved bus lane from all driving runs.
  function run(index, { a, lo, hi }, lane, film, kph) {
    const path = avenuePaths(net)[avenues.indexOf(a)];
    const station = path.stops[0].station;
    const uStop = frame(path.at(station), a.site).u;
    const coach = service ? new Bus(path, station) : undefined;
    const start = coach ? uStop - 24 : lo;
    const end = coach ? uStop + 21 : hi;
    const spec = cars[index],
      speed = kph / 3.6;
    const c = vehicle(
      index,
      offset(route(a, lane, start), (spec.staticFront - 0.5) * spec.base, 0),
    );
    c.v = speed;
    c.gear = spec.ev ? 1 : 2;
    c.rpm = gearRPM(c, c.gear);
    for (const w of c.tyres) w.omega = speed / spec.wheel;
    let edge = net.nearest(c, 8).edge;
    const tickBus = () =>
      coach?.tick(1 / 30, net, c, edge, [], [], () => false, !!film);
    if (coach) for (let j = 0; j < 60; j++) tickBus();
    let gap = Infinity,
      alongside = 0;
    let load = Infinity,
      clear = Infinity,
      err = 0,
      lateral = 0,
      twist = 0,
      peak = 0,
      margin = Infinity;
    for (let j = 0; j < 45 * 120; j += 4) {
      const b = bodyCenter(c, spec),
        { u } = frame(b, a.site);
      const ref = route(a, lane, u);
      err = Math.max(err, Math.abs(frame(b, ref).q));
      if (u >= end)
        return {
          seconds: j / 120,
          err,
          load,
          clear,
          lateral,
          twist,
          peak,
          margin,
          ...(coach ? { gap, alongside } : {}),
        };
      const rear = offset(c, -spec.staticFront * spec.base, 0);
      const target = route(a, lane, u + Math.min(7, 2.4 + 0.34 * c.v));
      const local = frame(target, rear);
      const rack = Math.atan(
        (2 * spec.base * local.q) / (local.u ** 2 + local.q ** 2),
      );
      const steer = clamp((rack * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1);
      edge = net.nearest(c, 32, false, edge).edge;
      // The approach to 637 starts on 31545156 before the way split.
      assert.equal(
        (ends ? avenue(net.way(edge)[0]) : avenueEdge(net.way(edge)[0], c))
          ?.way,
        a.way,
      );
      const command = (speed - c.v) * 1.6 + net.grade(c, edge) * 9.81;
      const pedals = {
        gas: clamp(0.05 + command / 3.5, 0, 1),
        brake: clamp(-command / 6, 0, 1),
        clutch: 0,
        steer,
        hand: false,
      };
      if (coach) tickBus();
      for (let h = 0; h < 4; h++) {
        const plane = net.contactPlane(c, edge, spec);
        advance(c, pedals, plane, !!film, true, false, undefined, film);
        assert.ok(!avenueCurb(c, a.way));
        const pos = bodyCenter(c, spec),
          t = frame(pos, a.site),
          s = crossSection(a, t.u);
        const angle = pos.yaw - a.site.yaw - Math.atan(a.slope);
        if (coach) {
          gap = Math.min(gap, hullDistance(pos, spec, coach.actor, busBody));
          if (coach.actor.doors > 0.99 && Math.abs(t.u - uStop) < 5) {
            assert.equal(coach.actor.v, 0);
            alongside += 1 / 120;
          }
        }
        const width =
          (Math.abs(Math.cos(angle)) * spec.width +
            Math.abs(Math.sin(angle)) * spec.length) /
          2;
        margin = Math.min(
          margin,
          ends
            ? Math.min(s.right - t.q, t.q - s.left) - width
            : (s.line - t.q) / Math.hypot(1, a.slope) - width,
        );
        for (const p of parked)
          if (Math.abs(p.z - pos.z) < 7) {
            assert.ok(!vehicleContact(c, p, cars[p.index]));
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
    throw Error("Tiempo agotado " + [index, a.way, lane, film, kph]);
  }
  for (const lane of service || ends ? ["main"] : ["main", "inner", "change"])
    for (const kph of service || ends ? [20, 30] : [30, 40])
      for (const film of [0, 3]) {
        const rows = cars.flatMap((_, i) =>
          sections.map((s) => run(i, s, lane, film, kph)),
        );
        const r = spans(rows);
        console.log(
          JSON.stringify({ lane, kph, film, runs: rows.length, ...r }),
        );
        if (service) {
          assert.ok(r.gap[0] > 0 && r.gap[1] < 2);
          assert.ok(r.alongside[0] > 0.5);
        }
        assert.ok(
          r.err[1] < 0.5 &&
            r.load[0] > 0.4 &&
            r.clear[0] > 0 &&
            r.margin[0] > 0,
        );
      }
}
