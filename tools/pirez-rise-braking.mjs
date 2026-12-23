import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, vehicle, cars, gearRPM } from "../core/vehicle.ts";
import { palmRow, palmLane, palmWay } from "../core/palm-crossing.ts";
import { spurLane, forkStop } from "../core/pirez-fork.ts";
const fork = process.argv.includes("--fork");
const palms = process.argv.includes("--palms");
import { riseLane } from "../core/pirez-rise.ts";
import { angle } from "../core/network.ts";
import { schoolCurb } from "../core/parking.ts";

// Isolate the body forces from the grade and the footprint on paint by
// repeating the same entry with one component disabled in each control.
const pedal = { gas: 0, brake: 1, clutch: 1, steer: 0, hand: false };
function stop(index, speed, dir, film, control) {
  const spec = cars[index];
  const p = fork
    ? spurLane(forkStop - 3, 1)
    : palms
      ? palmLane(palmRow.u - 5 * dir, dir)
      : riseLane(97.3 - dir * 6.5, dir);
  const c = vehicle(index, p);
  c.v = speed / 3.6;
  c.gear = spec.ev ? 1 : 2;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  c.rpm = gearRPM(c, c.gear);
  let peak = 0,
    grade = 0,
    mixed = 0,
    edge = net.nearest(c, 8).edge;
  for (let j = 0; j < 120 * 7; j++) {
    if (j % 8 === 0) edge = net.nearest(c, 8, false, edge).edge;
    assert.equal(net.way(edge)[0], palms ? palmWay : 158895468);
    const ground = net.contactPlane(c, edge, spec);
    if (!j) grade = ground.grade;
    if (control === "grade") ground.grade = 0;
    for (const patch of ground.patches) {
      const share = patch.paintShare ?? 0;
      peak = Math.max(peak, share);
      if (share > 0.01 && share < 0.99) mixed++;
      if (control === "paint" && share) {
        patch.material = "asphalt";
        delete patch.paintShare;
      }
    }
    assert.equal(schoolCurb(c), undefined);
    advance(c, pedal, ground, !!film, false, false, undefined, film);
    if (c.v === 0) break;
  }
  assert.equal(c.v, 0);
  assert.ok(mixed > 0 && peak > 0);
  return {
    dist: c.dist,
    grade,
    peak,
    yaw: Math.abs((angle(c.yaw - p.yaw) * 180) / Math.PI),
  };
}
for (const speed of [25, 30])
  for (const dir of fork ? [1] : [1, -1]) {
    const rows = cars.map((_, i) => {
      const dry = stop(i, speed, dir, 0),
        wet = stop(i, speed, dir, 3);
      const flat = stop(i, speed, dir, 3, "grade"),
        unpainted = stop(i, speed, dir, 3, "paint");
      return {
        dry: dry.dist,
        wet: wet.dist,
        grade: wet.grade,
        peak: wet.peak,
        yaw: wet.yaw,
        deltaGrade: wet.dist - flat.dist,
        deltaPaint: wet.dist - unpainted.dist,
      };
    });
    const spans = {};
    for (const key of Object.keys(rows[0])) {
      const vals = rows.map((r) => r[key]);
      spans[key] = [Math.min(...vals), Math.max(...vals)].map(
        (x) => +x.toFixed(5),
      );
    }
    console.log(
      JSON.stringify({ speed, dir, cases: rows.length * 4, ...spans }),
    );
    assert.ok(
      rows.every(
        (r) => r.wet > r.dry && dir * r.deltaGrade < 0 && r.deltaPaint > 0,
      ),
    );
  }
