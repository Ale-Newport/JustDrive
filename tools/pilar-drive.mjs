// node --import tsx tools/pilar-drive.mjs [--south]
import assert from "node:assert/strict";
import { frame, at } from "../core/light-frame.ts";
import { angle, clamp, distance } from "../core/network.ts";
import { net } from "./load-network.mjs";
import { cars, vehicle, advance, gearRPM } from "../core/vehicle.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { pilarCars, pilarCentre, pilarWay, pilarLocal } from "../core/pilar.ts";
import { pilarRoute, pilarTurns } from "../core/pilar-lanes.ts";
const prior = Object.create(net);
prior.height = (x, z) => net.roadSurface(x, z);
const segment = (edge) => ({
  edge,
  length: net.len(edge),
  position: (t) => net.point(edge, t, true),
});
const routes = process.argv.includes("--south")
  ? pilarTurns
      .filter((k) => k.includes("S"))
      .map((key) => {
        const route = pilarRoute(key);
        const edges = [
          ...(key[0] === "S" ? [56607, 56608].map(segment) : []),
          ...route.edges,
          ...(key[1] === "S" ? [-56608, -56607].map(segment) : []),
        ];
        const length = edges.reduce((s, e) => s + e.length, 0);
        const position = (s) => {
          for (let e of edges) {
            if (s <= e.length) return e.position(s / e.length);
            s -= e.length;
          }
          return edges.at(-1).position(1);
        };
        return { ...route, position, length, edges };
      })
  : pilarTurns.map(pilarRoute);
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
  const [a] = route.edges,
    b = route.edges.at(-1),
    L = route.length;
  const point = (s) =>
    s < 0
      ? at(s, 0, a.position(0))
      : s > L
        ? at(s - L, 0, b.position(1))
        : route.position(s);
  const spec = cars[index],
    c = vehicle(index, point(0));
  c.v = speed / 3.6;
  c.gear = 1;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  c.rpm = gearRPM(c, 1);
  let edge = a.edge,
    travel = 0,
    gap = Infinity,
    junctionGap = Infinity,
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
    if (travel >= L) return { error, gap, junctionGap, minimum, peak, rim };
    const rear = at(-spec.staticFront * spec.base, 0, c);
    const target = point(travel + 3.1);
    const local = frame(target, rear);
    const rack = Math.atan(
      (2 * spec.base * local.q) / (local.u ** 2 + local.q ** 2),
    );
    edge = net.nearest(c, 14, false, edge).edge;
    assert.ok(
      pilarWay(net.way(edge)[0]),
      JSON.stringify({ edge, travel, route: route.pilar, index }),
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
          route: route.pilar,
          index,
          speed,
          film,
          travel,
          error,
          at: pilarLocal(c),
        }),
      );
      const p = bodyCenter(c, spec);
      const f = pilarLocal(p);
      for (const q of pilarCars) {
        const clearance = hullDistance(p, spec, q, cars[q.index]);
        // The extended route also passes the occupied parallel bay on
        // Diego. Retain the original clearance test at the junction.
        if (f[1] < 35) junctionGap = Math.min(junctionGap, clearance);
        gap = Math.min(gap, clearance);
      }
      rim = Math.min(
        rim,
        Math.hypot(f[0] - pilarCentre.x, f[1] - pilarCentre.z) -
          pilarCentre.radius -
          pilarCentre.width * 0.5 -
          spec.width * 0.5,
      );
      for (const w of c.tyres) minimum = Math.min(minimum, w.load);
      peak = Math.max(peak, c.v * 3.6);
      assert.ok(
        gap > 0 && minimum > 0,
        JSON.stringify({
          route: route.pilar,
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
    "Recorrido incompleto " + [route.pilar, index, speed, film, travel],
  );
}
for (const speed of [10, 14]) {
  for (const route of routes) {
    const results = cars.flatMap((_, i) =>
      [0, 3].map((w) => drive(route, i, speed, w)),
    );

    assert.ok(
      results.every(
        (r) =>
          r.error < 0.68 &&
          r.minimum > 1200 &&
          r.junctionGap > 1.3 &&
          r.gap > (process.argv.includes("--south") ? 0.45 : 1.3) &&
          r.rim > 0.32,
      ),
    );
    const metric = (k) => results.map((r) => r[k]);
    console.log(
      route.pilar,
      speed,
      results.length,
      ...["error", "peak", "minimum", "rim", "gap", "junctionGap"].map(
        (k, j) =>
          k + "=" + (j < 2 ? Math.max : Math.min)(...metric(k)).toFixed(3),
      ),
    );
  }
}
