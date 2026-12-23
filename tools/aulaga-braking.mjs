import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, vehicle, cars, gearRPM } from "../core/vehicle.ts";
import { albahaca } from "../core/pirez.ts";
import { verges } from "../core/aulaga.ts";
import { at } from "../core/light-frame.ts";
import { angle } from "../core/network.ts";
import { schoolCurb } from "../core/parking.ts";

// Deliberate excursions to compare surface models, not driving exercises.
// Keep the original route, gradient, rain and engine state in each pair.
const pedal = { gas: 0, brake: 1, clutch: 1, steer: 0, hand: false };
function stop(index, mode, speed, dir, film, control) {
  const spec = cars[index];
  let p = at(dir > 0 ? 183 : 198, 0.67, albahaca);
  if (dir < 0) p.yaw += Math.PI;
  if (mode === "gravel") {
    const { u, q, nx, nz } = verges[dir < 0 ? 0 : 1][32];
    const offset = 0.5 * spec.track - 0.045;
    p = at(u - offset * nx, q - offset * nz, albahaca);
    p.yaw += Math.atan2(nz, nx) - (dir * Math.PI) / 2;
  }
  const start = p.yaw;
  const c = vehicle(index, p);
  c.v = speed / 3.6;
  c.gear = spec.ev ? 1 : 2;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  c.rpm = gearRPM(c, c.gear);
  let peak = 0,
    mixed = 0,
    edge = net.nearest(c, 8).edge;
  for (let j = 0; j < 120 * 6; j++) {
    if (j % 8 === 0) edge = net.nearest(c, 8, false, edge).edge;
    assert.equal(net.way(edge)[0], mode === "paint" ? 44886592 : 159554256);
    const ground = net.contactPlane(c, edge, spec);
    for (const patch of ground.patches) {
      const share =
        (mode === "paint" ? patch.paintShare : patch.gravelShare) ?? 0;
      peak = Math.max(peak, share);
      if (share > 0.01 && share < 0.99) mixed++;
      if (control && share) {
        patch.material = "asphalt";
        patch.height = 0;
        delete patch.gravelShare;
        delete patch.paintShare;
      }
    }
    assert.equal(schoolCurb(c), undefined);
    advance(c, pedal, ground, !!film, false, false, undefined, film);
    if (c.v === 0) break;
  }
  assert.equal(c.v, 0);
  assert.ok(
    mixed > 0 && peak > 0,
    JSON.stringify({ mode, speed, dir, index, control, peak, mixed }),
  );
  return {
    dist: c.dist,
    angle: Math.abs((angle(c.yaw - start) * 180) / Math.PI),
  };
}
for (const [mode, speed] of [
  ["paint", 30],
  ["paint", 40],
  ["gravel", 25],
]) {
  const rows = [];
  for (const index of cars.keys())
    for (const dir of [-1, 1]) {
      const dry = stop(index, mode, speed, dir, 0, false);
      const rain = stop(index, mode, speed, dir, 3, false);
      const control = stop(index, mode, speed, dir, 3, true);
      rows.push({
        dry: dry.dist,
        rain: rain.dist,
        control: control.dist,
        delta: rain.dist - control.dist,
        yaw: rain.angle,
      });
    }
  const span = (key) => {
    const x = rows.map((r) => r[key]);
    return [Math.min(...x), Math.max(...x)].map((n) => Number(n.toFixed(5)));
  };
  const ranges = Object.fromEntries(
    Object.keys(rows[0]).map((k) => [k, span(k)]),
  );
  console.log(
    JSON.stringify({
      mode,
      speed,
      cases: rows.length * 3,
      longer: rows.filter((r) => r.delta > 0).length,
      ...ranges,
    }),
  );
  assert.ok(rows.every((r) => r.rain > r.dry && r.delta > 0));
}
