import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { at, centralLip, frame } from "../core/light-frame.ts";
import { centralCurb, offset } from "../core/parking.ts";
import { vehicle, cars, advance, step } from "../core/vehicle.ts";

// Isolated rig, perpendicular to the kerb. No actors, furniture or route.
// Start with the suspension settled on the actual terrain. Reverse the
// heading to measure unloading when coming off the lip as well.
const controls = { gas: 0, brake: 0, hand: false, clutch: 1, steer: 0 };
function run(index, side, direction, film, flat) {
  const spec = cars[index],
    u = 1.15;
  const front = (1 - spec.staticFront) * spec.base;
  const contact = at(u, side * (centralLip(u, side) - direction * 0.74));
  contact.yaw += (side * direction * Math.PI) / 2;
  const c = vehicle(index, offset(contact, -front, 0));
  const plane = () => {
    const ground = net.contactPlane(c, 20019, spec);
    if (flat)
      for (const p of ground.patches) {
        p.height -= p.rise ?? 0;
        delete p.rise;
        delete p.grade;
        delete p.bank;
      }
    return ground;
  };
  c.gear = 0;
  advance(
    c,
    { ...controls, brake: 1 },
    plane(),
    !!film,
    false,
    false,
    undefined,
    film,
  );
  c.v = 10 / 3.6;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  const mixed = [0, 0, 0, 0];
  let min = Infinity,
    peak = 0,
    move = 0,
    travel = 0,
    drift = 0,
    hit = false;
  for (let n = 0; n < 4 / step; n++) {
    const p = frame(offset(c, front, 0));
    const dist = (side * p.q - centralLip(p.u, side)) * direction;
    if (dist > spec.base + 0.33) {
      hit = true;
      break;
    }
    assert.equal(centralCurb(c), undefined);
    const ground = plane();
    advance(c, controls, ground, !!film, false, false, undefined, film);
    drift = Math.max(drift, Math.abs(p.u - u));
    for (const [j, w] of c.tyres.entries()) {
      const ratio =
        w.load /
        (spec.mass *
          9.81 *
          (j < 2 ? spec.staticFront : 1 - spec.staticFront) *
          0.5);
      const share = ground.patches[j].pavingShare ?? 0;
      if (share > 0.01 && share < 0.99) mixed[j]++;
      min = Math.min(min, ratio);
      peak = Math.max(peak, ratio);
      move = Math.max(move, Math.abs(w.hub));
      travel = Math.max(travel, Math.abs(w.hub - w.sprung));
    }
  }
  assert.ok(
    hit && min > 0 && mixed.every((n) => n > 0),
    JSON.stringify({
      index,
      side,
      direction,
      film,
      flat,
      hit,
      min,
      mixed,
      drift,
    }),
  );
  if (flat) assert.equal(move, 0);
  else assert.ok(move > 0.019 && move < 0.135 && travel > 0.003 && peak < 2);
  return { min, peak, move, travel, drift };
}
for (const direction of [1, -1]) {
  const rows = [];
  for (const index of cars.keys())
    for (const side of [-1, 1])
      for (const film of [0, 3]) {
        const rig = run(index, side, direction, film, false);
        const base = run(index, side, direction, film, true);
        rows.push({ ...rig, extra: rig.peak - base.peak });
      }
  console.log({ direction, runs: rows.length });
  for (const key of Object.keys(rows[0])) {
    const values = rows.map((r) => r[key]);
    console.log(key, Math.min(...values), Math.max(...values));
  }
}
