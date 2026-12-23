// node --import tsx tools/diego-giro.mjs
import assert from "node:assert/strict";
import { frame, at } from "../core/light-frame.ts";
import { clamp } from "../core/network.ts";
import { net } from "./load-network.mjs";
import { cars, vehicle, advance, gearRPM } from "../core/vehicle.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";

import { dobleCars as parked, dobleFrame } from "../core/diego-norte.ts";
import { giroGuide } from "../core/diego-lanes.ts";
const guide = giroGuide();
function range(list) {
  return [Math.min(...list), Math.max(...list)];
}

function turn(index, speed, film) {
  const spec = cars[index],
    c = vehicle(index, at((spec.staticFront - 0.5) * spec.base, 0, guide(0)));
  c.v = speed / 3.6;
  c.gear = 1;
  c.rpm = gearRPM(c, 1);
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  let edge = -56600,
    s = 0,
    gap = Infinity,
    error = 0,
    minimum = Infinity,
    peak = 0;
  const edges = new Set();
  for (let j = 0; j < 120 * 65; j += 4) {
    const b = bodyCenter(c, spec);
    s = clamp(s + frame(b, guide(s)).u, 0, guide.lengthMetres);
    error = Math.max(error, Math.abs(frame(b, guide(s)).q));
    if (s > guide.lengthMetres - 1.6) {
      assert.ok(
        edges.has(56600) && edges.has(56712) && edges.has(56713),
        JSON.stringify([...edges]),
      );
      return { gap, error, minimum, peak };
    }
    const local = frame(
      guide(Math.min(guide.lengthMetres, s + 2.35 + 0.3 * c.v)),
      at(-spec.staticFront * spec.base, 0, c),
    );
    const rack = Math.atan(
      (2 * spec.base * local.q) / (local.u ** 2 + local.q ** 2),
    );
    edge = net.nearest(c, 12, false, edge).edge;
    edges.add(Math.abs(edge));
    const siteWay = net.way(edge)[0];
    assert.ok(
      [158895455, 158895487].includes(siteWay),
      JSON.stringify({ s, edge, siteWay }),
    );
    const { u, q } = dobleFrame(b);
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
      assert.ok(
        !sackCurb(c, siteWay),
        JSON.stringify({ index, s, u, q, error, edge }),
      );
      const p = bodyCenter(c, spec);
      for (const a of parked) {
        if (Math.abs(p.z - a.z) > 12) continue;
        gap = Math.min(gap, hullDistance(p, spec, a, cars[a.index]));
      }
      for (const w of c.tyres) minimum = Math.min(minimum, w.load);
      peak = Math.max(peak, c.v * 3.6);
      assert.ok(
        gap > 0 && minimum > 0,
        JSON.stringify({ speed, index, s, film, u, q, error, gap, minimum }),
      );
    }
  }

  throw Error("No completó el giro " + [index, speed, film, s]);
}
for (const speed of [10, 14]) {
  const runs = [];
  for (let index = 0; index < cars.length; index++)
    for (const film of [0, 3]) runs.push(turn(index, speed, film));
  const metric = (k) => range(runs.map((r) => r[k]));
  console.log({
    runs: runs.length,
    length: guide.lengthMetres,
    speed,
    peak: metric("peak"),
    gap: metric("gap"),
    error: metric("error"),
    load: metric("minimum"),
  });
  assert.ok(
    runs.every((r) => r.error < 0.45 && r.gap > 0.4 && r.minimum > 1400),
  );
}
