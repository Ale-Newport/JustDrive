import { net } from "./load-network.mjs";
import { cars, gearRPM, vehicle, advance, step } from "../core/vehicle.ts";
import { clamp } from "../core/network.ts";
import {
  arenaWay,
  matias,
  atCourt,
  axis,
  coordinates,
  arenaStart,
  arenaEnd,
  arenaCrossings,
} from "../core/matias.ts";
import { arenaCurb } from "../core/parking.ts";
import assert from "node:assert/strict";

// Continuous free-road run. This driver sees the surveyed centreline
// seven metres ahead. There is no teleporting between the crossings.
function run(index, dir, film) {
  const spec = cars[index];
  const start = dir === 1 ? arenaStart + 2.6 : arenaEnd - 2.6;
  const end = dir === 1 ? arenaEnd - 2.6 : arenaStart + 2.6;
  const tangent = Math.atan((axis(start + 1) - axis(start - 1)) * 0.5);
  const c = vehicle(index, {
    ...atCourt(start, axis(start) + 1.56 * dir),
    yaw: matias.yaw + tangent + (dir < 0 ? Math.PI : 0),
  });
  c.v = 34 / 3.6;
  c.gear = cars[index].ev ? 1 : 2;
  for (const w of c.tyres) w.omega = c.v / cars[index].wheel;
  c.rpm = gearRPM(c, c.gear);
  let edge = 0,
    drift = 0,
    steer = 0,
    maxSpeed = 0,
    minSpeed = 100;
  const contacts = new Set();
  for (let n = 0; n < 100 / step; n++) {
    const { u, q } = coordinates(c);
    if (dir * (end - u) <= 0) break;
    if (n % 12 === 0) {
      edge = net.nearest(c, 8, false, edge).edge;
      assert.equal(net.way(edge)[0], arenaWay);
    }
    const ahead = u + dir * 7;
    const look = atCourt(ahead, axis(ahead) + dir * 1.56);
    const delta = Math.atan2(look.z - c.z, look.x - c.x) - c.yaw;
    const wheel = clamp(
      (2 * spec.base * Math.sin(delta)) / 7,
      -spec.steer,
      spec.steer,
    );
    const speed = 34 / 3.6 - c.v;
    const plane = net.contactPlane(c, edge, spec);
    if (plane.patches.some((p) => (p.paintShare ?? 0) > 0.12)) {
      for (const s of arenaCrossings)
        if (Math.abs(s.u - u) < 2.05) contacts.add(s.node);
    }
    assert.equal(arenaCurb(c), undefined);
    assert.ok(plane.patches.every((p) => !p.pavingShare));
    drift = Math.max(drift, Math.abs(q - axis(u) - 1.56 * dir));
    steer = Math.max(steer, Math.abs(c.wheel));
    minSpeed = Math.min(minSpeed, c.v * 3.6);
    maxSpeed = Math.max(maxSpeed, c.v * 3.6);
    advance(
      c,
      {
        gas: clamp(0.17 + speed * 0.47, 0, 1),
        brake: clamp(-speed * 0.16, 0, 1),
        steer: wheel / spec.steer,
        hand: false,
        clutch: 0,
        direct: true,
      },
      plane,
      film > 0,
      true,
      false,
      undefined,
      film,
    );
  }
  assert.equal(contacts.size, 3);
  assert.ok(dir * (coordinates(c).u - end) >= 0);
  assert.ok(drift < 0.16);
  assert.ok(minSpeed > 29 && maxSpeed < 39);
  return { index, dir, film, drift, steer, dist: c.dist, minSpeed, maxSpeed };
}
const rows = [];
for (const i of cars.keys())
  for (const dir of [-1, 1])
    for (const film of [0, 3]) rows.push(run(i, dir, film));
const extent = (k) =>
  [Math.min(...rows.map((r) => r[k])), Math.max(...rows.map((r) => r[k]))].map(
    (x) => +x.toFixed(5),
  );
console.log(
  JSON.stringify({
    runs: rows.length,
    km: rows.reduce((s, r) => s + r.dist, 0) / 1000,
    drift: extent("drift"),
    steer: extent("steer"),
    speed: [extent("minSpeed")[0], extent("maxSpeed")[1]],
  }),
);
