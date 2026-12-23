import { boulevards, kerbWidth } from "../core/mall.ts";
import { alferez, alferezWalk } from "../core/alferez.ts";
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { at, centralLip, frame } from "../core/light-frame.ts";
import { approaches, radial, kerb, armFrame } from "../core/feria.ts";
import {
  avenueCurb,
  alferezCurb,
  feriaCurb,
  centralCurb,
  offset,
} from "../core/parking.ts";
import { vehicle, cars, advance, step } from "../core/vehicle.ts";

const mall = process.argv.includes("--mall");
const junction = process.argv.includes("--alferez");
// Isolated rig, perpendicular to the kerb. No actors, furniture or route.
// Start with the suspension settled on the actual terrain. Reverse the
// heading to measure unloading when coming off the lip as well.
const controls = { gas: 0, brake: 0, hand: false, clutch: 1, steer: 0 };
function perpendicular(arm, side) {
  const centre = alferezWalk
    .flat()
    .filter((p) => {
      const { q } = frame(p, arm);
      return p.gap <= 0 && side * q > 0 && Math.abs(q) < arm.count / 2 + 3;
    })
    .sort((a, b) => Math.abs(frame(a, arm).u) - Math.abs(frame(b, arm).u))[0];
  assert.ok(Math.abs(frame(centre, arm).u) < 0.5);
  return {
    ...centre,
    yaw: Math.atan2(centre.nz, centre.nx) - (side * Math.PI) / 2,
  };
}
function run(index, side, direction, film, flat, arm) {
  const curb = junction ? perpendicular(arm, side) : null;
  const spec = cars[index],
    u = mall ? arm.u : curb ? 0 : arm ? arm.station : 1.15;
  const edge = mall
    ? net.nearest(at(u ? u - 3 : 3, 0, arm.road), 8).edge
    : curb
      ? net.nearest(arm, 8).edge
      : arm
        ? [-20013, 20014, -30857, 222415][arm.i]
        : 20019;
  const lip = (x) =>
    mall
      ? kerbWidth(arm.road, x, side)
      : curb
        ? 0
        : arm
          ? side * kerb(arm, x, side)
          : centralLip(x, side);
  const front = (1 - spec.staticFront) * spec.base;
  const q = side * (lip(u) - direction * 0.74);
  const contact = mall
    ? at(u, q, arm.road)
    : curb
      ? at(u, q, curb)
      : arm
        ? { ...radial(arm, u, q), yaw: arm.yaw }
        : at(u, q);
  contact.yaw += (side * direction * Math.PI) / 2;
  const c = vehicle(index, offset(contact, -front, 0));
  const plane = () => {
    const ground = net.contactPlane(c, edge, spec);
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
  // The shorter La Feria ramp reaches a 135 mm plateau. Leave enough
  // momentum to coast both axles across it even on the steeper approaches.
  c.v = (arm ? 13 : 10) / 3.6;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  const mixed = [0, 0, 0, 0];
  let min = Infinity,
    peak = 0,
    move = 0,
    travel = 0,
    drift = 0,
    hit = false;
  for (let n = 0; n < 4 / step; n++) {
    const hub = offset(c, front, 0);
    const p = mall
      ? frame(hub, arm.road)
      : curb
        ? frame(hub, curb)
        : arm
          ? armFrame(arm, hub)
          : frame(hub);
    const dist = (side * p.q - lip(p.u)) * direction;
    if (dist > spec.base + 0.33) {
      hit = true;
      break;
    }
    assert.equal(
      mall
        ? avenueCurb(c, arm.road.way)
        : curb
          ? alferezCurb(c)
          : arm
            ? feriaCurb(c)
            : centralCurb(c),
      undefined,
    );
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
      arm: arm?.node,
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
  else {
    if (curb)
      assert.ok(
        move > 0.13 && move < 0.15,
        JSON.stringify({
          node: arm.node,
          move,
          peak,
          min,
          index,
          side,
          direction,
        }),
      );
    else if (arm) assert.ok(move > 0.13 && move < 0.15);
    else assert.ok(move > 0.019 && move < 0.135);
    assert.ok(travel > 0.003 && peak < 2);
  }
  return { min, peak, move, travel, drift };
}
const locations = mall
  ? boulevards.flatMap((road) =>
      road.crossings.map((z, i) => ({
        road,
        node: z.node,
        u: i ? road.length : 0,
      })),
    )
  : junction
    ? alferez.stripes
    : process.argv.includes("--feria")
      ? approaches
      : [undefined];
for (const direction of [1, -1]) {
  const rows = [];
  for (const arm of locations)
    for (const index of cars.keys())
      for (const side of [-1, 1])
        for (const film of [0, 3]) {
          const rig = run(index, side, direction, film, false, arm);
          const base = run(index, side, direction, film, true, arm);
          rows.push({ ...rig, extra: rig.peak - base.peak });
        }
  console.log({ direction, runs: rows.length });
  for (const key of Object.keys(rows[0])) {
    const values = rows.map((r) => r[key]);
    console.log(key, Math.min(...values), Math.max(...values));
  }
}
