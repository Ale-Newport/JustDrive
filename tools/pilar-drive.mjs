// node --import tsx tools/pilar-drive.mjs [--south | --rada | --reina | --plaza | --barry]
import assert from "node:assert/strict";
import { frame, at } from "../core/light-frame.ts";
import { angle, clamp, distance } from "../core/network.ts";
import { net } from "./load-network.mjs";
import { cars, vehicle, advance, gearRPM } from "../core/vehicle.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { pilarCars, pilarCentre, pilarWay, pilarLocal } from "../core/pilar.ts";
import { pilarRoute, pilarTurns } from "../core/pilar-lanes.ts";
import { radaRoute, radaTurns } from "../core/rada-lanes.ts";
import { radaBar, radaCars } from "../core/pablo-rada.ts";
import { reinaRoute, reinaTurns } from "../core/reina-lanes.ts";
import { reinaCars } from "../core/reina.ts";
import { plazaCars } from "../core/barranco.ts";
import { plazaRoute } from "../core/barranco-lanes.ts";
import { barryRoute, barryTurns } from "../core/barry-lanes.ts";
import { barryGap, barryCars } from "../core/barry.ts";
const barry = process.argv.includes("--barry");
const plaza = process.argv.includes("--plaza");
const reina = process.argv.includes("--reina");
const rada = process.argv.includes("--rada");
const parked = [
  ...pilarCars,
  ...radaCars,
  ...reinaCars,
  ...plazaCars,
  ...barryCars,
];
const prior = Object.create(net);
prior.height = (x, z) => net.roadSurface(x, z);
const segment = (edge) => ({
  edge,
  length: net.len(edge),
  position: (t) => net.point(edge, t, true),
});
function extend(route, before, after) {
  const edges = [...before.map(segment), ...route.edges, ...after.map(segment)];
  const length = edges.reduce((s, e) => s + e.length, 0);
  const position = (s) => {
    for (const e of edges) {
      if (s <= e.length) return e.position(s / e.length);
      s -= e.length;
    }
    return edges.at(-1).position(1);
  };
  return {
    ...route,
    position,
    length,
    edges,
    stop:
      route.stop === undefined
        ? undefined
        : route.stop + before.reduce((s, id) => s + net.len(id), 0),
  };
}
function plazaRoutes() {
  const loop = plazaRoute();
  const bends = [
    [228909, 228910, 228911, 228912, 228913, 228914, 228915, 224671],
    [25538, 25539, 25540, 25541, 25542, 25543],
  ];
  return [
    ...bends.flatMap((ids) =>
      [ids, ids.map((n) => -n).reverse()].map((path) =>
        extend({ pilar: String(path[0]), edges: path.map(segment) }, [], []),
      ),
    ),
    extend(
      { ...loop, pilar: "lot", stop: loop.exit },
      [228909, 228910, 228911],
      [224671, 224672],
    ),
  ];
}
function barryRoutes() {
  const legs = {
    W: [57014, 57015],
    S: [228909, 228910, 228911, 228912],
    E: [-89703],
  };
  return barryTurns.map((key) => {
    const route = barryRoute(net, key);
    const before = legs[key[0]].map((n) => -n).reverse();
    const after = legs[key[1]];
    const approach = (edge) =>
      Math.abs(edge) === 57015
        ? {
            edge,
            length: 21,
            position: (t) =>
              net.point(
                edge,
                edge > 0
                  ? (t * 21) / net.len(edge)
                  : 1 - ((1 - t) * 21) / net.len(edge),
                true,
              ),
          }
        : segment(edge);
    return extend(
      {
        ...route,
        pilar: key,
        edges: [
          ...before.map(approach),
          ...route.edges,
          ...after.map(approach),
        ],
      },
      [],
      [],
    );
  });
}
const routes = barry
  ? barryRoutes()
  : plaza
    ? plazaRoutes()
    : reina
      ? reinaTurns.map((key) =>
          extend(
            { ...reinaRoute(key), pilar: key },
            key === "SE" ? [25542, 25543] : key === "WS" ? [224673] : [-224660],
            key === "SE" ? [224660] : [-25543, -25542],
          ),
        )
      : rada
        ? radaTurns.map((key) => ({ ...radaRoute(net, key), pilar: key }))
        : process.argv.includes("--south")
          ? pilarTurns
              .filter((k) => k.includes("S"))
              .map((key) =>
                extend(
                  pilarRoute(key),
                  key[0] === "S" ? [56607, 56608] : [],
                  key[1] === "S" ? [-56608, -56607] : [],
                ),
              )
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
if (barry)
  assert.ok(
    current.twist < 0.005 &&
      current.change < 0.011 &&
      current.bank < 0.04 &&
      current.grade < 0.095 &&
      current.twist < old.twist &&
      current.change < old.change,
  );
else if (plaza)
  assert.ok(
    current.twist < 0.005 &&
      current.bank < old.bank &&
      current.grade < old.grade &&
      current.change < 0.01 &&
      current.grade < 0.07 &&
      current.twist < old.twist &&
      current.change < old.change,
  );
else if (reina)
  assert.ok(
    current.twist < 0.008 &&
      current.change < 0.008 &&
      current.bank < 0.07 &&
      current.grade < 0.055 &&
      current.twist < old.twist &&
      current.change < old.change,
  );
else if (rada)
  assert.ok(
    current.twist < 0.011 &&
      current.change < 0.015 &&
      current.grade < 0.09 &&
      current.bank < 0.08,
  );
else assert.ok(current.twist < old.twist && current.change < old.change);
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
  const stop = barry
    ? route.barry[0] === "W"
    : reina || plaza
      ? route.stop !== undefined
      : rada && route.pilar[0] === "N";
  let dwell = 0,
    margin = Infinity;
  let edge = a.edge,
    travel = 0,
    gap = Infinity,
    junctionGap = Infinity,
    error = 0,
    minimum = Infinity,
    peak = 0,
    rim = Infinity;
  for (let j = 0; j < 120 * (plaza ? 100 : 50); j += 4) {
    const body = bodyCenter(c, spec);
    while (
      travel <= L &&
      distance(point(travel + 0.025), body) < distance(point(travel), body)
    )
      travel += 0.025;
    error = Math.max(error, distance(point(travel), body));
    if (travel >= L) {
      if (stop)
        assert.ok(
          dwell >= 45 && margin > 0.1,
          JSON.stringify({ dwell, margin, index, speed, film }),
        );
      return { error, gap, junctionGap, minimum, peak, rim, margin };
    }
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
    // Brake to a standstill before the measured stripe, then drive
    // through the turn from rest with the same tyres and driveline.
    const delta = barry
      ? barryGap(body, spec.length, spec.width)
      : reina || plaza
        ? route.stop - travel - spec.length * 0.5
        : radaBar - pilarLocal(body)[1] - spec.length * 0.5;
    const braking = stop && dwell < 45;
    if (braking) {
      margin = Math.min(margin, delta);
      if (delta < 2.1 && Math.abs(c.v) < 0.03) dwell++;
      limit = Math.min(limit, Math.sqrt(3.1 * Math.max(0, delta - 1.6)));
    }
    const command = (limit - c.v) * 1.6 + net.grade(c, edge) * 9.81;
    const pedals = {
      gas: clamp(0.05 + command / 3.5, 0, 1),
      brake: clamp(-command / 6, 0, 1),
      steer: clamp((rack * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1),
      clutch: 0,
      hand: false,
    };
    if (braking && (delta <= 1.65 || dwell)) {
      pedals.gas = 0;
      pedals.brake = 0.52;
    }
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
      for (const q of parked) {
        if (Math.abs(q.x - p.x) > 12 || Math.abs(q.z - p.z) > 12) continue;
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
for (const high of [false, true]) {
  for (const route of routes) {
    const speed =
      barry || rada || reina || (plaza && route.pilar !== "lot")
        ? high
          ? 21
          : 14
        : high
          ? 14
          : 10;
    const results = cars.flatMap((_, i) =>
      [0, 3].map((w) => drive(route, i, speed, w)),
    );

    if (barry)
      assert.ok(
        results.every(
          (r) =>
            r.error < 0.7 &&
            r.gap > 0.28 &&
            r.minimum > 1100 &&
            r.margin > 1.17,
        ),
        JSON.stringify(
          results
            .filter(
              (r) =>
                r.error >= 0.7 ||
                r.gap <= 0.28 ||
                r.minimum <= 1100 ||
                r.margin <= 1.17,
            )
            .slice(0, 2),
        ),
      );
    else if (plaza)
      assert.ok(
        results.every(
          (r) =>
            r.error < 0.68 &&
            r.minimum > 1100 &&
            r.gap > 0.45 &&
            r.margin > 1.2,
        ),
        JSON.stringify(
          results
            .filter(
              (r) =>
                r.error >= 0.68 ||
                r.minimum <= 1100 ||
                r.gap <= 0.45 ||
                r.margin <= 1.2,
            )
            .slice(0, 2),
        ),
      );
    else if (reina)
      assert.ok(
        results.every(
          (r) =>
            r.error < 0.4 &&
            r.minimum > 1100 &&
            r.gap > 0.55 &&
            r.junctionGap > 0.85 &&
            r.margin > 1.2,
        ),
      );
    else if (rada)
      assert.ok(
        results.every((r) => r.error < 0.62 && r.minimum > 800 && r.gap > 0.8),
      );
    else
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
      ...(barry || plaza || rada || reina
        ? [
            "error",
            "peak",
            "minimum",
            "gap",
            ...(reina || plaza ? ["junctionGap"] : []),
            ...(route.stop !== undefined ||
            route.pilar[0] === "N" ||
            (barry && route.pilar[0] === "W")
              ? ["margin"]
              : []),
          ]
        : ["error", "peak", "minimum", "rim", "gap", "junctionGap"]
      ).map(
        (k, j) =>
          k + "=" + (j < 2 ? Math.max : Math.min)(...metric(k)).toFixed(3),
      ),
    );
  }
}
