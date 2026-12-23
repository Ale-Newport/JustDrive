// node --import tsx tools/mini-drive.mjs
import assert from "node:assert/strict";
import { frame, at } from "../core/light-frame.ts";
import { angle, clamp, distance } from "../core/network.ts";
import { net } from "./load-network.mjs";
import { cars, vehicle, advance, gearRPM } from "../core/vehicle.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { miniCars, miniCentre, miniWay, crossU } from "../core/mini.ts";
import { diegoFrame } from "../core/diego.ts";
import { miniLane } from "../core/mini-lanes.ts";

function brake(index, dir, speed, film, control) {
  const spec = cars[index];
  const x = crossU - dir * (2.45 + (1 - spec.staticFront) * spec.base);
  const edge = dir > 0 ? 56594 : -56595;
  const p = net.point(
    edge,
    (dir > 0 ? x - 128.48 : 166.52 - x) / net.len(edge),
    true,
  );
  // Position the front axle just before the oblique paint without
  // altering the lane heading or moving the car after braking begins.
  const car = vehicle(index, at((x - diegoFrame(p).u) * dir, 0, p));
  car.v = speed / 3.6;
  car.gear = spec.ev ? 1 : 2;
  for (const w of car.tyres) w.omega = car.v / spec.wheel;
  car.rpm = gearRPM(car, car.gear);
  let mixed = 0;
  for (let j = 0; j < 600 && car.v > 0; j++) {
    const i = net.nearest(car, 10, false, edge).edge;
    const r = net.contactPlane(car, i, spec);
    for (const patch of r.patches) {
      const f = patch.paintShare ?? 0;
      if (f > 0 && f < 1) mixed++;
      if (control) {
        delete patch.paintShare;
        patch.material = "asphalt";
      }
    }
    advance(
      car,
      { gas: 0, brake: 1, hand: false, clutch: 1, steer: 0 },
      r,
      !!film,
      false,
      false,
      undefined,
      film,
    );
    assert.ok(!sackCurb(car, net.way(i)[0]));
  }
  assert.ok(
    !car.v && mixed > 0,
    JSON.stringify({ speed, index, dir, film, mixed, v: car.v }),
  );
  return car.dist;
}
for (const film of [0, 3])
  for (const speed of [24, 34]) {
    const deltas = cars.flatMap((_, i) =>
      [-1, 1].map(
        (dir) =>
          brake(i, dir, speed, film, false) - brake(i, dir, speed, film, true),
      ),
    );
    console.log({
      film,
      speed,
      pairs: deltas.length,
      min: Math.min(...deltas),
      max: Math.max(...deltas),
      longer: deltas.filter((x) => x > 0).length,
    });
    if (film) assert.ok(deltas.every((x) => x > 0));
  }
const entries = [56593, -56594, 56700, -188671];
const prior = Object.create(net);
prior.height = (x, z) => net.roadSurface(x, z);
const routes = entries.flatMap((i) =>
  net.choices(i).map((n) => miniLane(i, n)),
);
function surface(model) {
  let count = 0,
    grade = 0,
    bank = 0,
    twist = 0,
    change = 0;
  for (const l of routes)
    for (let spec of cars) {
      let last;
      for (let e of l.edges)
        for (let d = 0.01; d < e.length; d += 0.25) {
          const p = e.position(d / e.length),
            r = model.contactPlane(p, e.edge, spec);
          count++;
          twist = Math.max(twist, Math.abs(r.twist));
          grade = Math.max(grade, Math.abs(r.grade));
          bank = Math.max(bank, Math.abs(r.bank));
          if (last)
            change = Math.max(change, Math.abs(r.grade - last.grade) * 4);
          last = r;
        }
    }
  return { count, twist, grade, bank, change };
}
const old = surface(prior),
  current = surface(net);
console.log({ old, current });
assert.ok(current.twist < old.twist && current.change < old.change);
function drive(route, index, speed, film) {
  const [a, b] = route.edges;
  const L = a.length + b.length;
  const point = (s) =>
    s < 0
      ? at(s, 0, a.position(0))
      : s < a.length
        ? a.position(s / a.length)
        : s < L
          ? b.position((s - a.length) / b.length)
          : at(s - L, 0, b.position(1));
  const spec = cars[index],
    c = vehicle(index, point(0));
  c.v = speed / 3.6;
  c.gear = 1;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  c.rpm = gearRPM(c, 1);
  let edge = a.edge,
    travel = 0,
    gap = Infinity,
    error = 0,
    minimum = Infinity,
    peak = 0,
    rim = Infinity;
  for (let j = 0; j < 120 * 50; j += 4) {
    const body = bodyCenter(c, spec);
    while (
      travel <= L &&
      distance(point(travel + 0.025), body) < distance(point(travel), body)
    )
      travel += 0.025;
    error = Math.max(error, distance(point(travel), body));
    if (travel >= L) return { error, gap, minimum, peak, rim };
    const rear = at(-spec.staticFront * spec.base, 0, c);
    const target = point(travel + 3.1);
    const local = frame(target, rear);
    const rack = Math.atan(
      (2 * spec.base * local.q) / (local.u ** 2 + local.q ** 2),
    );
    edge = net.nearest(c, 14, false, edge).edge;
    assert.ok(
      miniWay(net.way(edge)[0]),
      JSON.stringify({ edge, travel, route: route.mini, index }),
    );
    let limit = speed / 3.6;
    // A driver who can see the turn can slow before the steering reaches its stop.
    for (let s = 0; s < 8; s += 1.2) {
      const change = Math.abs(
        angle(point(travel + s + 1).yaw - point(travel + s - 1).yaw),
      );
      limit = Math.min(
        limit,
        Math.sqrt(3.2 / Math.max(0.001, change) + 2 * Math.max(s - 3, 0)),
      );
    }
    const command = (limit - c.v) * 1.6 + net.grade(c, edge) * 9.81;
    const pedals = {
      gas: clamp(0.05 + command / 3.5, 0, 1),
      brake: clamp(-command / 6, 0, 1),
      steer: clamp((rack * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1),
      clutch: 0,
      hand: false,
    };
    for (let k = 0; k < 4; k++) {
      advance(
        c,
        pedals,
        net.contactPlane(c, edge, spec),
        !!film,
        true,
        false,
        undefined,
        film,
      );
      assert.ok(
        !sackCurb(c, net.way(edge)[0]),
        JSON.stringify({
          route: route.mini,
          index,
          speed,
          film,
          travel,
          error,
          at: diegoFrame(c),
        }),
      );
      const p = bodyCenter(c, spec);
      for (const q of miniCars)
        gap = Math.min(gap, hullDistance(p, spec, q, cars[q.index]));
      const f = diegoFrame(p);
      rim = Math.min(
        rim,
        Math.hypot(f.u - miniCentre.u, f.q - miniCentre.q) -
          miniCentre.radius -
          miniCentre.width * 0.5 -
          spec.width * 0.5,
      );
      for (const w of c.tyres) minimum = Math.min(minimum, w.load);
      peak = Math.max(peak, c.v * 3.6);
      assert.ok(
        gap > 0 && minimum > 0,
        JSON.stringify({
          route: route.mini,
          index,
          speed,
          film,
          travel,
          gap,
          minimum,
        }),
      );
    }
  }
  throw Error(
    "Recorrido incompleto " + [route.mini, index, speed, film, travel],
  );
}
for (const speed of [10, 14]) {
  for (const route of routes) {
    const results = cars.flatMap((_, i) =>
      [0, 3].map((w) => drive(route, i, speed, w)),
    );
    assert.ok(
      results.every((r) => r.error < 0.9 && r.gap > 1.3 && r.minimum > 1200),
    );
    const metric = (k) => results.map((r) => r[k]);
    console.log(
      route.mini,
      speed,
      results.length,
      ...["error", "peak", "minimum", "rim", "gap"].map(
        (k, j) =>
          k + "=" + (j < 2 ? Math.max : Math.min)(...metric(k)).toFixed(3),
      ),
    );
  }
}
