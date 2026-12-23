// node --import tsx tools/radiales-drive.mjs
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, vehicle, cars, gearRPM } from "../core/vehicle.ts";
import { angle } from "../core/network.ts";
import { avenueCurb } from "../core/parking.ts";
import { radialArms } from "../core/radiales.ts";
import { at } from "../core/light-frame.ts";
import { radius, ringPoint, valeriano } from "../core/valeriano.ts";
import { blend, ease } from "../core/profile.ts";

// Compare identical wheel centres against the former 17 m radial blend.
const prior = Object.create(net);
prior.height = (x, z) => {
  const r = radius({ x, z }),
    base = net.roadSurface(x, z);
  if (r >= 48) return base;
  if (r <= 31) return net.height(x, z);
  const p = ringPoint(Math.atan2(z - valeriano.z, x - valeriano.x), 31);
  return blend(base, net.height(p.x, p.z) - 0.013 * (r - 31), ease(r, 48, 31));
};
function pose(arm, l, u) {
  const p = at(u, l.sign * l.lane, arm.site);
  if (l.sign < 0) p.yaw += Math.PI;
  return p;
}
const pedal = { gas: 0, brake: 1, clutch: 1, steer: 0, hand: false };
function stop(arm, l, index, speed, film, control) {
  const spec = cars[index];
  const p = pose(arm, l, l.u - l.sign * 5.25);
  const c = vehicle(index, p);
  c.v = speed / 3.6;
  c.gear = spec.ev ? 1 : 2;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  c.rpm = gearRPM(c, c.gear);
  let peak = 0,
    mixed = 0,
    edge = net.nearest(c, 10).edge;
  for (let j = 0; j < 120 * 7; j++) {
    if (j % 8 === 0) edge = net.nearest(c, 10, false, edge).edge;
    const ground = net.contactPlane(c, edge, spec);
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
    assert.equal(avenueCurb(c, l.way), undefined);
    advance(c, pedal, ground, !!film, false, false, undefined, film);
    if (c.v === 0) break;
  }
  assert.equal(c.v, 0);
  return {
    dist: c.dist,
    peak,
    mixed,
    yaw: Math.abs((angle(c.yaw - p.yaw) * 180) / Math.PI),
  };
}
for (const a of radialArms)
  for (const l of a.legs) {
    const profile = (network) => {
      let slope = 0,
        warp = 0,
        change = 0,
        count = 0;
      for (const s of cars) {
        let last;
        for (let j = 0; j <= 120; j++) {
          const p = pose(a, l, 31 + j * 0.25);
          const edge = net.nearest(p, 14).edge;
          const { grade, twist } = network.contactPlane(p, edge, s);
          slope = Math.max(slope, Math.abs(grade) * 100);
          warp = Math.max(warp, Math.abs(twist) * 1000);
          if (last !== undefined)
            change = Math.max(change, Math.abs(grade - last) * 4);
          last = grade;
          count++;
        }
      }
      return { slope, warp, change, count };
    };
    const before = profile(prior),
      after = profile(net);
    console.log(JSON.stringify({ way: l.way, before, after }));
    assert.ok(after.change < before.change && after.warp < before.warp);
    for (const speed of [25, 30]) {
      const rows = cars.map((_, i) => {
        const dry = stop(a, l, i, speed, 0),
          wet = stop(a, l, i, speed, 3);
        const flat = stop(a, l, i, speed, 3, "grade"),
          unpainted = stop(a, l, i, speed, 3, "paint");
        return {
          dry: dry.dist,
          wet: wet.dist,
          peak: wet.peak,
          mixed: wet.mixed,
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
        JSON.stringify({ way: l.way, speed, cases: rows.length * 4, ...spans }),
      );
      assert.ok(
        rows.every(
          (r) => r.wet > r.dry && r.mixed > 0 && r.deltaPaint > 0 && r.yaw < 1,
        ),
      );
    }
  }
