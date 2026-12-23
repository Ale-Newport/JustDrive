// Controlled braking at all eight crossings. The front axle enters the
// trial 0.4 m before the first painted station. There are no other actors.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, vehicle, cars, gearRPM } from "../core/vehicle.ts";
import { avenues, avenue, avenuePose } from "../core/avenue.ts";
import { offset, avenueCurb, avenueParking } from "../core/parking.ts";
import { vehicleContact } from "../core/contact.ts";
import { angle } from "../core/network.ts";
const parked = avenueParking(net);
const pedal = { gas: 0, brake: 1, clutch: 1, steer: 0, hand: false };
function stop(index, a, row, inner, kph, film, control) {
  const spec = cars[index];
  const front = avenuePose(a, row.lo - 0.4);
  const p = offset(
    front,
    -(1 - spec.staticFront) * spec.base,
    inner ? -a.gap : 0,
  );
  const c = vehicle(index, p);
  c.v = kph / 3.6;
  c.gear = spec.ev ? 1 : 2;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  c.rpm = gearRPM(c, c.gear);
  let peak = 0,
    mixed = 0,
    grade = 0,
    edge = net.nearest(c, 8).edge;
  for (let j = 0; j < 120 * 8; j++) {
    if (j % 8 === 0) edge = net.nearest(c, 8, false, edge).edge;
    assert.equal(avenue(net.way(edge)[0]), a);
    const g = net.contactPlane(c, edge, spec);
    if (!j) grade = g.grade;
    if (control === "flat") g.grade = 0;
    for (const patch of g.patches) {
      const part = patch.paintShare ?? 0;
      peak = Math.max(peak, part);
      if (part > 0.01 && part < 0.99) mixed++;
      if (control === "bare" && part) {
        patch.material = "asphalt";
        delete patch.paintShare;
      }
    }
    assert.ok(!avenueCurb(c, a.way));
    for (const b of parked)
      if (Math.abs(c.z - b.z) < 6)
        assert.ok(!vehicleContact(c, b, cars[b.index]));
    advance(c, pedal, g, !!film, false, false, undefined, film);
    if (c.v === 0) break;
  }
  assert.equal(c.v, 0);
  return {
    dist: c.dist,
    grade,
    mixed,
    peak,
    yaw: Math.abs((angle(c.yaw - p.yaw) * 180) / Math.PI),
  };
}
for (const a of avenues)
  for (const kph of [30, 40]) {
    const data = [];
    for (const row of a.rows)
      for (const inner of [false, true])
        for (const [i] of cars.entries()) {
          const dry = stop(i, a, row, inner, kph, 0),
            wet = stop(i, a, row, inner, kph, 3);
          const flat = stop(i, a, row, inner, kph, 3, "flat"),
            bare = stop(i, a, row, inner, kph, 3, "bare");
          data.push({
            dry: dry.dist,
            wet: wet.dist,
            grade: wet.grade,
            mixed: wet.mixed,
            peak: wet.peak,
            yaw: wet.yaw,
            deltaGrade: wet.dist - flat.dist,
            deltaPaint: wet.dist - bare.dist,
          });
        }
    const spans = {};
    for (const k of Object.keys(data[0])) {
      const v = data.map((r) => r[k]);
      spans[k] = [Math.min(...v), Math.max(...v)];
    }
    console.log(
      JSON.stringify({
        way: a.way,
        kph,
        cases: 4 * data.length,
        painted: data.filter((r) => r.peak > 0).length,
        ...spans,
      }),
    );
    assert.ok(
      data.every(
        (r) =>
          r.wet > r.dry &&
          r.grade * r.deltaGrade < 0 &&
          r.mixed > 0 &&
          r.peak > 0.99 &&
          r.deltaPaint > 0 &&
          r.yaw < 1.1,
      ),
    );
  }
