// node --import tsx tools/diego-drive.mjs [--parada | --doble | --aisle | --giro | --penichet]
import assert from "node:assert/strict";
import { frame, at } from "../core/light-frame.ts";
import { clamp } from "../core/network.ts";
import { net } from "./load-network.mjs";
import { cars, vehicle, advance, gearRPM } from "../core/vehicle.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import {
  diegoSetback,
  diegoFrame,
  diegoLane,
  diegoCars,
  diegoWay,
} from "../core/diego.ts";

import {
  paradaCars,
  paradaLane,
  paradaRow,
  paradaSetback,
} from "../core/parada.ts";
import {
  dobleFrame,
  dobleCars,
  dobleSetback,
  giroLane,
  paso76,
  main,
  aisle,
} from "../core/diego-norte.ts";
const service = process.argv.includes("--aisle");
import {
  westCars,
  penichetCars,
  penichetLane,
  penichetRow,
  penichetFrame,
  penichetSetback,
} from "../core/penichet.ts";
const penichet = process.argv.includes("--penichet");
const giro = process.argv.includes("--giro");
const doble = penichet || giro || service || process.argv.includes("--doble");
const dirs = service ? [-1] : [-1, 1];
const coords = doble ? dobleFrame : diegoFrame;
const siteWay = service ? 158895487 : diegoWay;
function northLane(u, dir) {
  const edge = service
    ? u > 257.61
      ? 56713
      : u > 245.47
        ? 56714
        : 56715
    : dir * (u < 238.8 ? 56596 : u < 257.47 ? 56597 : 56598);
  const a = dobleFrame(net.point(edge, 0, true)),
    b = dobleFrame(net.point(edge, 1, true));
  return net.point(edge, (u - a.u) / (b.u - a.u), true);
}
const parada = process.argv.includes("--parada");
const lane = penichet
  ? (u, dir) => (u < 415.696 ? giroLane(u, dir) : penichetLane(u, dir))
  : giro
    ? giroLane
    : doble
      ? northLane
      : parada
        ? paradaLane
        : diegoLane;
const parked = penichet
  ? [...penichetCars, ...westCars, ...dobleCars]
  : doble
    ? dobleCars
    : parada
      ? paradaCars
      : diegoCars;
const from = penichet
    ? 402
    : giro
      ? 296.6
      : doble
        ? service
          ? 202
          : 168
        : parada
          ? 43
          : -45,
  to = penichet ? 504 : giro ? 397 : doble ? 294 : parada ? 113 : 35;
const prior = Object.create(net);
prior.height = (x, z) => net.roadSurface(x, z);
function surface(model) {
  let twist = 0,
    grade = 0,
    bank = 0,
    count = 0,
    change = 0,
    gap = Infinity;
  for (const spec of cars)
    for (const dir of dirs) {
      let last;
      for (let j = 0; j <= (to - from) * 4; j++) {
        const u = j / 4 + from,
          p = lane(u, dir);
        const r = model.contactPlane(
          p,
          penichet
            ? dir *
                (u < 415.696
                  ? 56601
                  : u < 434.448
                    ? 56602
                    : u < 443.885
                      ? 56603
                      : u < 464.076
                        ? 56604
                        : u < 480.069
                          ? 56605
                          : 56606)
            : giro
              ? dir * (u < 325.58 ? 56599 : u < 359.271 ? 56600 : 56601)
              : doble
                ? service
                  ? 56713
                  : dir * 56597
                : dir *
                  (parada
                    ? u < paradaRow.u
                      ? 56592
                      : 56593
                    : u < -24.69
                      ? 56588
                      : u < 0
                        ? 56589
                        : u < 23.62
                          ? 56590
                          : 56591),
          spec,
        );
        grade = Math.max(grade, Math.abs(r.grade));
        twist = Math.max(twist, Math.abs(r.twist));
        bank = Math.max(bank, Math.abs(r.bank));
        if (last) change = Math.max(change, Math.abs(r.grade - last.grade) * 4);
        last = r;
        count++;
        if (model === net)
          for (const a of parked)
            if (Math.abs(p.z - a.z) < 14)
              gap = Math.min(
                gap,
                hullDistance(bodyCenter(p, spec), spec, a, cars[a.index]),
              );
      }
    }
  return {
    twist,
    grade,
    bank,
    count,
    change,
    ...(model === net ? { gap } : {}),
  };
}
const old = surface(prior),
  current = surface(net);
console.log({ old, current });
assert.ok(
  current.gap > 0.45 && current.twist < old.twist && current.bank < old.bank,
);
const input = { gas: 0, brake: 1, hand: false, clutch: 1, steer: 0 };
function penichetStart(dir, spec) {
  // Locate the front axle just upstream of the bar in the crossing's own frame.
  let lo = 467,
    hi = 493;
  const target =
    -dir * (penichetSetback(dir) + 0.44 + spec.base * (1 - spec.staticFront));
  for (let k = 0; k < 24; k++) {
    const u = (lo + hi) / 2;
    if (penichetFrame(lane(u, dir)).u < target) lo = u;
    else hi = u;
  }
  return (lo + hi) / 2;
}
function stop(index, speed, dir, water, control) {
  const spec = cars[index];
  const x = penichet
    ? penichetStart(dir, spec)
    : (giro
        ? 359.271
        : doble
          ? service
            ? 257.591
            : 257.474
          : parada
            ? paradaRow.u
            : 0) -
      dir *
        ((service
          ? aisle.hi - 257.591
          : doble
            ? dobleSetback(giro ? paso76.node : main.node, dir)
            : (parada ? paradaSetback : diegoSetback)(dir)) +
          0.44 +
          spec.base * (1 - spec.staticFront));
  const c = vehicle(index, lane(x, dir));
  c.v = speed / 3.6;
  c.gear = spec.ev ? 1 : 2;
  c.rpm = gearRPM(c, c.gear);
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  let max = 0,
    mixed = 0,
    gap = Infinity,
    height = 0;
  let edge = penichet
    ? dir > 0
      ? 56605
      : -56606
    : giro
      ? dir > 0
        ? 56600
        : -56601
      : doble
        ? service
          ? 56713
          : dir * 56597
        : parada
          ? dir > 0
            ? 56592
            : -56593
          : dir > 0
            ? 56589
            : 56590;
  for (let j = 0; j < 600; j++) {
    if (j % 6 === 0) edge = net.nearest(c, 10, false, edge).edge;
    assert.equal(net.way(edge)[0], siteWay);
    const plane = net.contactPlane(c, edge, spec);
    for (const patch of plane.patches) {
      const f = patch.paintShare ?? 0;
      if (f > 0 && f < 1) mixed++;
      max = Math.max(max, f);
      height = Math.max(height, patch.height);
      if (control) {
        delete patch.paintShare;
        patch.material = "asphalt";
      }
    }
    assert.equal(sackCurb(c, siteWay), undefined);
    for (const a of parked)
      if (Math.abs(c.z - a.z) < 14)
        gap = Math.min(
          gap,
          hullDistance(bodyCenter(c, spec), spec, a, cars[a.index]),
        );
    advance(c, input, plane, !!water, false, false, undefined, water);
    if (c.v === 0) break;
  }
  assert.ok(
    c.v === 0 &&
      mixed > 0 &&
      max > (service ? 0.5 : 0.9) &&
      height > 0.0005 &&
      Math.abs(height - 0.001 * max) < 1e-8 &&
      gap > 0.05,
    JSON.stringify({ speed, index, x, water, max, mixed, height, gap, v: c.v }),
  );
  return { dist: c.dist, mixed, gap };
}
function range(list) {
  return [Math.min(...list), Math.max(...list)];
}
for (const speed of [24, 34])
  for (const water of [0, 3]) {
    const out = [];
    for (const dir of dirs)
      for (let i = 0; i < cars.length; i++) {
        const a = stop(i, speed, dir, water, false);
        const ctrl = stop(i, speed, dir, water, true);
        out.push({ ...a, delta: a.dist - ctrl.dist });
      }
    if (water) assert.ok(out.every((o) => o.delta > 0.1));
    console.log({
      speed,
      water,
      pairs: out.length,
      dist: range(out.map((o) => o.dist)),
      delta: range(out.map((o) => o.delta)),
      more: out.filter((o) => o.delta > 0).length,
      mixed: range(out.map((o) => o.mixed)),
      gap: Math.min(...out.map((o) => o.gap)),
    });
  }

function drive(index, dir, speed, film) {
  const spec = cars[index],
    c = vehicle(index, lane(dir > 0 ? from : to, dir));
  c.v = speed / 3.6;
  c.gear = 1;
  c.rpm = gearRPM(c, 1);
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  let edge = penichet
      ? dir > 0
        ? 56601
        : -56606
      : giro
        ? dir > 0
          ? 56599
          : -56601
        : doble
          ? service
            ? 56713
            : dir * 56597
          : parada
            ? dir > 0
              ? 56592
              : -56593
            : dir > 0
              ? 56588
              : 56591,
    gap = Infinity,
    error = 0,
    minimum = Infinity,
    peak = 0;
  for (let j = 0; j < 120 * 50; j += 4) {
    const b = bodyCenter(c, spec);
    const { u, q } = coords(b);
    error = Math.max(error, Math.abs(q - coords(lane(u, dir)).q));
    if (dir > 0 ? u >= to : u <= from) return { gap, error, minimum, peak };
    const local = frame(
      lane(u + 5.2 * dir, dir),
      at(-spec.staticFront * spec.base, 0, c),
    );
    const rack = Math.atan(
      (2 * spec.base * local.q) / (local.u ** 2 + local.q ** 2),
    );
    edge = net.nearest(c, 12, false, edge).edge;
    assert.equal(
      net.way(edge)[0],
      siteWay,
      JSON.stringify({ u, q, dir, index, edge }),
    );
    const command = (speed / 3.6 - c.v) * 1.6 + net.grade(c, edge) * 9.81;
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
      assert.ok(!sackCurb(c, siteWay));
      const p = bodyCenter(c, spec);
      for (const a of parked) {
        if (Math.abs(p.z - a.z) > 12) continue;
        gap = Math.min(gap, hullDistance(p, spec, a, cars[a.index]));
      }
      for (const w of c.tyres) minimum = Math.min(minimum, w.load);
      peak = Math.max(peak, c.v * 3.6);
      assert.ok(
        gap > 0 && minimum > 0,
        JSON.stringify({ speed, index, dir, film, u, gap, minimum }),
      );
    }
  }
  throw Error("No completó el recorrido " + [index, dir, speed, film]);
}

for (const speed of [24, 34]) {
  const runs = [];
  for (let i = 0; i < cars.length; i++)
    for (const dir of dirs)
      for (const water of [0, 3]) runs.push(drive(i, dir, speed, water));
  const metric = (k) => range(runs.map((r) => r[k]));
  console.log({
    runs: runs.length,
    speed,
    peak: metric("peak"),
    gap: metric("gap"),
    error: metric("error"),
    load: metric("minimum"),
  });
  assert.ok(
    runs.every(
      (r) =>
        r.error < 0.14 &&
        r.gap > (penichet ? 0.45 : service ? 0.6 : giro ? 0.75 : 1.18) &&
        r.minimum > 1200,
    ),
  );
}
