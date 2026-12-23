// Closed approach, no pedestrian. Pass the same four-wheel plane to advance
// and to a control run in which the paint has the grip of bare asphalt.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars, advance, vehicle, gearRPM } from "../core/vehicle.ts";
import { bodyCenter, hullDistance } from "../core/contact.ts";
import { offset, sackCurb } from "../core/parking.ts";
import { pilarPoint, pilarCars } from "../core/pilar.ts";
import { westWalk } from "../core/pilar-west.ts";
import { angle } from "../core/network.ts";
import { frame } from "../core/light-frame.ts";
function stop(i, dir, lateral, speed, film, control) {
  const model = cars[i],
    start = pilarPoint(westWalk.u - dir * 4.31, dir > 0 ? -8.12 : -11.3);
  start.yaw = Math.atan2(-0.2 * dir, 13.7 * dir);
  const c = vehicle(
    i,
    offset(start, (model.staticFront - 0.5) * model.base, lateral),
  );
  c.gear = model.ev ? 1 : 2;
  c.v = speed;
  c.rpm = gearRPM(c, c.gear);
  for (const w of c.tyres) w.omega = speed / model.wheel;
  const pedals = { gas: 0, brake: 1, clutch: 1, steer: 0, hand: false };
  let edge = dir > 0 ? 224661 : -224662,
    paint = 0,
    abs = 0,
    distance,
    yaw = 0,
    drift = 0,
    hold = 0,
    margin = Infinity,
    split = 0;
  let end = 800;
  for (let n = 0; n < end; n++) {
    edge = net.nearest(c, 20, false, edge).edge;
    if (!edge)
      throw Error(
        JSON.stringify({
          i,
          n,
          dir,
          lateral,
          speed,
          film,
          x: c.x,
          z: c.z,
          yaw: c.yaw,
          v: c.v,
          gear: c.gear,
          rpm: c.rpm,
        }),
      );
    assert.equal(net.way(edge)[0], 1300774484);
    const plane = net.contactPlane(c, edge, model);
    assert.equal(plane.patches.length, 4);
    const f = plane.patches.map((p) => p.paintShare ?? 0);
    if (distance === undefined) {
      if (f.some((x) => x > 0)) paint++;
      split = Math.max(split, Math.abs(f[0] - f[1]), Math.abs(f[2] - f[3]));
    }
    if (control)
      for (const p of plane.patches)
        if (p.paintShare) {
          p.paintShare = 0;
          p.material = "asphalt";
        }
    advance(c, pedals, plane, !!film, true, false, undefined, film);
    if (c.abs) abs++;
    const body = bodyCenter(c, model);
    if (n % 4 === 0) {
      assert.ok(!sackCurb(c, 1300774484));
      for (const a of pilarCars)
        if (Math.abs(a.x - body.x) < 15)
          margin = Math.min(
            margin,
            hullDistance(body, model, a, cars[a.index]),
          );
    }
    yaw = Math.max(yaw, Math.abs(angle(c.yaw - start.yaw)));
    drift = Math.max(drift, Math.abs(frame(body, start).q - lateral));
    if (distance === undefined && Math.abs(c.v) < 0.03) {
      distance = c.dist;
      end = n + 121;
    } else if (distance !== undefined) hold = Math.max(hold, Math.abs(c.v));
  }
  assert.ok(
    Number.isFinite(distance) && distance > 0 && paint > 0 && margin > 0,
  );
  return { distance, drift, yaw, split, margin, abs, hold, paint };
}
for (const film of [0, 3]) {
  for (const speed of [7, 10, 40 / 3.6]) {
    const results = [];
    for (const dir of [-1, 1])
      for (const lateral of [-0.31, 0, 0.32])
        for (let i = 0; i < cars.length; i++) {
          const a = stop(i, dir, lateral, speed, film, false);
          const b = stop(i, dir, lateral, speed, film, true);
          results.push({ ...a, loss: a.distance - b.distance });
        }
    const values = (key) => results.map((a) => a[key]);
    const max = (k) => Math.max(...values(k)),
      min = (k) => Math.min(...values(k));
    const record = {
      film,
      speed,
      n: results.length,
      min: min("distance"),
      max: max("distance"),
      delay: values("loss").reduce((a, b) => a + b) / results.length,
      maxDelay: max("loss"),
      minDelay: min("loss"),
      longer: results.filter((a) => a.loss > 0).length,
      abs: results.filter((a) => a.abs > 0).length,
      paint: min("paint"),
      split: max("split"),
      drift: max("drift"),
      yaw: max("yaw"),
      hold: max("hold"),
      margin: min("margin"),
    };
    console.log(JSON.stringify(record));
    assert.equal(record.n, 6 * cars.length);
    assert.equal(record.abs, record.n);
    assert.ok(record.drift < 0.19 && record.hold < 0.03 && record.yaw < 0.018);
    assert.ok(record.margin > 0.56 && record.max < 13.2 && record.split > 0.9);
    assert.ok(record.delay > 0);
    if (film) assert.equal(record.longer, record.n);
  }
}
