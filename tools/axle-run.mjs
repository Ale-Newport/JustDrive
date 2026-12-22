import { net } from "./load-network.mjs";
import { advance, cars, step, vehicle } from "../core/vehicle.ts";
import { upperPoint } from "../core/alferez-sur.ts";
import { station, lane } from "../core/fondos.ts";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";

// Isolated straight starts and braking. Keep the steering at centre and
// sample the local road under all four wheels at 120 Hz.
const descent = upperPoint(106, -1.6);
descent.yaw += Math.PI;
const starts = [
  ["Alférez subida", upperPoint(94, 1.6), 56430],
  ["Alférez bajada", descent, 56430],
  ["Hoya del Enamorado", net.point(20021, 0.23, true), 20021],
  ["Fondos del Segura", station(90, lane(90, 1)), 56546],
];
const results = [];
const degrees = 180 / Math.PI;
for (const [site, start, edge] of starts) {
  for (const [index, s] of cars.entries())
    for (const rain of [false, true]) {
      const c = vehicle(index, start);
      c.gear = 1;
      const run = { site, index, rain, edge };
      const rows = [];
      let brakeAt, transferAt, diveAt;
      for (let n = 0; n < 780; n++) {
        const t = n * step;
        const plane = net.contactPlane(c, edge, s);
        const u = {
          steer: 0,
          clutch: 0,
          hand: false,
          gas: t >= 1 && t < 3 ? 0.68 : 0,
          brake: t < 1 ? 1 : t >= 3 ? 0.58 : 0,
        };
        if (n === 360) brakeAt = c.dist;
        advance(c, u, plane, rain, true, false, undefined, rain ? 2 : 0);
        const [a, b, d, e] = c.tyres.map((w) => w.load);
        const total = a + b + d + e;
        const normal = 9.81 / Math.hypot(1, plane.grade, plane.bank);
        const front = (a + b) / total;
        assert.ok(Math.abs(total - normal * s.mass) < 1e-6);
        assert.ok(Math.min(a, b, d, e) > 0);
        for (const wheel of c.tyres)
          assert.ok(
            Math.hypot(wheel.lateral, wheel.force) <=
              wheel.grip * wheel.load + 1e-6,
          );
        if (t >= 3) {
          if (front > s.staticFront) transferAt ??= n - 360;
          if (c.pitch > 0) diveAt ??= n - 360;
        }
        rows.push({
          front,
          grade: plane.grade,
          kmh: c.v * 3.6,
          pitch: c.pitch * degrees,
          roll: c.roll * degrees,
          dist: c.dist,
          ax: c.ax,
        });
      }
      const limits = (key) => [
        Math.min(...rows.map((r) => r[key])),
        Math.max(...rows.map((r) => r[key])),
      ];
      assert.equal(c.v, 0);
      assert.ok(
        transferAt !== undefined && diveAt !== undefined && brakeAt > 0,
      );
      assert.ok(
        Math.abs(
          rows.at(-1).front -
            s.staticFront +
            (rows.at(-1).grade * s.cg) / s.base,
        ) < 1e-5,
      );
      assert.ok(Math.abs(rows[0].pitch - rows[119].pitch) < 1e-8);
      assert.ok(diveAt > transferAt && diveAt - transferAt <= 18);
      results.push({
        ...run,
        startGrade: rows[0].grade,
        front: limits("front"),
        pitch: limits("pitch"),
        roll: limits("roll"),
        peak: limits("kmh")[1],
        dist: c.dist,
        braking: c.dist - brakeAt,
        firstPitch: rows[0].pitch,
        settledPitch: rows[119].pitch,
        transferAt,
        diveAt,
      });
    }
  const group = results.filter((r) => r.site === site);
  const range = (items) =>
    [Math.min(...items), Math.max(...items)].map((x) => +x.toFixed(5));
  console.log(
    site,
    group.length,
    JSON.stringify({
      grade: range(group.map((r) => r.startGrade)),
      front: range(group.flatMap((r) => r.front)),
      pitch: range(group.flatMap((r) => r.pitch)),
      speed: range(group.map((r) => r.peak)),
      braking: range(group.map((r) => r.braking)),
      delayMs: range(group.map((r) => (r.diveAt - r.transferAt) * step * 1000)),
      startChange: range(group.map((r) => r.settledPitch - r.firstPitch)),
    }),
  );
}
mkdirSync(".cache", { recursive: true });
writeFileSync(".cache/axle-run.json", JSON.stringify(results, null, 2));
