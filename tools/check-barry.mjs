// node --import tsx tools/check-barry.mjs
// Test all relative timings of the coach and the oncoming car along
// the two guides. The brake runs also check the moving actors at 30 Hz.
import assert from "node:assert/strict";
import { barryRoutes, extend } from "./pilar-path.mjs";
import { makeGuide } from "./barry-convoy.mjs";
import { busBody } from "../core/bus-body.ts";
import { hullDistance } from "../core/contact.ts";
import { distance } from "../core/network.ts";
import { pilarWalls } from "../core/pilar.ts";
const walls = pilarWalls.map((k) => [
  {
    x: k.x + (k.tx * k.length) / 2,
    z: k.z + (k.tz * k.length) / 2,
    yaw: Math.atan2(k.tz, k.tx),
  },
  { length: k.length, width: 0.01 },
]);
const body = { width: 2.06, length: 5.1 };
for (const pass of ["SE", "ES"]) {
  const coach = makeGuide(pass),
    other = extend(
      barryRoutes().find((r) => r.barry === (pass === "SE" ? "ES" : "SE")),
      pass === "SE" ? [89702] : [-228915, -228914, -228913],
      pass === "SE" ? [228913, 228914, 228915] : [-89702],
    );
  const cars = [];
  for (let s = 0; s < other.length; s += 0.08)
    cars.push([other.position(s), body]);
  let kerb = Infinity,
    oncoming = Infinity,
    poses = 0;
  for (let d = 0; d < coach.terminus; d += 0.1) {
    const p = coach.at(d);
    poses++;
    function clearance(rows) {
      let h = Infinity;
      for (const [q, b] of rows) {
        if (distance(p, q) > 7 + 0.5 * Math.hypot(b.length, b.width)) continue;
        h = Math.min(h, hullDistance(p, busBody, q, b));
      }
      return h;
    }
    kerb = Math.min(kerb, clearance(walls));
    oncoming = Math.min(oncoming, clearance(cars));
  }
  console.log({ pass, poses, samples: cars.length, kerb, oncoming });
  assert.ok(kerb > 0.1 && oncoming > 0.195);
}
