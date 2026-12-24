// Experimental trip along the through road. No new public service or stops.
import { angle, clamp } from "../core/network.ts";
import { Bus, busBody } from "../core/transit.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import { barryCars } from "../core/barry.ts";
import { net } from "./load-network.mjs";
import { barryRoutes, extend } from "./pilar-path.mjs";

const guides = new Map();
export function makeGuide(pass) {
  const approach = pass === "ES" ? [89702] : [-228915, -228914, -228913];
  const exit = pass === "ES" ? [228913, 228914, 228915] : [-89702];
  const route = extend(
    barryRoutes().find((r) => r.barry === pass),
    approach,
    exit,
  );
  // The cab and rear overhang sweep in opposite directions in this
  // bend. Shift the long body's centre within the available lane.
  // Re-measure arc length, including the stations of both crossings.
  const skew = (d) => {
    const fade = (a, b) => {
      const t = clamp((d - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    return pass === "SE"
      ? 0.345 * fade(6, 23) * fade(51, 39)
      : -0.46 * fade(53, 65) * fade(79, 67);
  };
  const crossings = [],
    curves = [],
    ends = [];
  const samples = [];
  let length = 0,
    station = 0;
  for (const leg of route.edges) {
    const n = Math.ceil(leg.length / 0.18);
    for (let i = samples.length ? 1 : 0; i <= n; i++) {
      const d = station + (i * leg.length) / n;
      const p = route.position(d);
      const q = skew(d);
      const x = p.x - q * Math.sin(p.yaw),
        z = p.z + q * Math.cos(p.yaw);
      const last = samples.at(-1);
      if (last) length += Math.hypot(x - last.x, z - last.z);
      samples.push({ x, z, s: length });
    }
    station += leg.length;
    ends.push({ edge: leg.edge, station: length });
    if (net.controls.has(net.to(leg.edge))) crossings.push(ends.at(-1));
  }
  function position(d) {
    let i = 0,
      j = samples.length - 1;
    while (j - i > 1) {
      const k = (i + j) >> 1;
      if (d < samples[k].s) j = k;
      else i = k;
    }
    const a = samples[i],
      b = samples[j];
    const t = (d - a.s) / (b.s - a.s);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  }
  function at(travel) {
    const t = clamp(travel, 0, length);
    const p = position(t);
    const f = position(Math.min(length, t + busBody.base / 2));
    const r = position(Math.max(0, t - busBody.base / 2));
    return {
      ...p,
      yaw: Math.atan2(f.z - r.z, f.x - r.x),
      edge: (ends.find((e) => e.station >= t) ?? ends.at(-1)).edge,
    };
  }
  for (let d = 0; d < length; d += 2) {
    const k = Math.abs(angle(at(d + 2).yaw - at(d - 2).yaw)) / 4;
    if (k > 0.015) curves.push({ station: d, speed: Math.sqrt(1.42 / k) });
  }
  return {
    at,
    terminus: length - busBody.length / 2,
    direction: -1,
    stops: [],
    entries: [],
    junctions: new Map(),
    crossings,
    curves,
  };
}

export const convoyStats = () => ({
  busPlayer: 100,
  busTraffic: 100,
  busFoot: 100,
  busParked: 100,
  busBrake: 0,
  busHold: 0,
  busRestart: 0,
  busTrips: 0,
  busRack: 0,
});
export function follow(tr, pass, stats) {
  if (!guides.has(pass)) guides.set(pass, makeGuide(pass));
  const path = guides.get(pass);
  const run = new Bus(path, 0, 5.5);
  tr.service.runs = [run];
  const a = run.actor;
  let previous = a.v,
    rack = a.steer,
    hold = 0,
    stopped = false,
    departed = false,
    finished = false;
  return (through) => {
    if (finished) return;
    if ((previous - a.v) * 30 > 4.751 && process.env.TRACE_BUS)
      console.log("brake", {
        pass,
        edge: a.edge,
        travel: a.travel,
        v: a.v,
        previous,
        accel: run.accel,
        others: tr.agents.map((p) => [p.edge, p.t, p.v]),
        player: through?.edge,
      });
    stats.busBrake = Math.max(stats.busBrake, (previous - a.v) * 30);
    stats.busRack = Math.max(stats.busRack, Math.abs(a.steer - rack) * 30);
    previous = a.v;
    rack = a.steer;
    if (a.v < 0.03 && through && Math.abs(through.player.v) < 0.03) {
      stats.busHold = Math.max(stats.busHold, ++hold / 30);
      if (hold >= 90) stopped = true;
    } else hold = 0;
    if (stopped && !departed && a.v > 1) {
      stats.busRestart++;
      departed = true;
    }
    function compare(key, p, size, min) {
      const gap = hullDistance(a, busBody, p, size);
      stats[key] = Math.min(stats[key], gap);
      if (gap < min)
        return [
          key,
          { gap, station: a.travel, bus: a.edge, speed: a.v, other: p.edge },
        ];
    }
    let fail;
    if (through)
      fail = compare(
        "busPlayer",
        through.centre,
        cars[through.player.index],
        0.6,
      );
    for (const p of tr.agents)
      fail ??= compare("busTraffic", p, cars[trafficModel(p.slot)], 0.15);
    for (const w of tr.school.walkers)
      fail ??= compare("busFoot", w, { length: 0.58, width: 0.58 }, 0.48);
    for (const p of barryCars)
      fail ??= compare("busParked", p, cars[p.index], 0.26);
    if (a.travel >= path.terminus - 1e-5 && a.v < 0.02) {
      finished = true;
      stats.busTrips++;
      tr.service.runs = [];
    }
    return fail;
  };
}
