// Experimental trip along the through road. No new public service or stops.
import { angle, clamp } from "../core/network.ts";
import { Bus, busBody } from "../core/transit.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import { barryCars } from "../core/barry.ts";
import { net } from "./load-network.mjs";
import { barryRoutes, extend } from "./pilar-path.mjs";

const guides = new Map();
function makeGuide(pass) {
  const approach = pass === "ES" ? [89702] : [-228915, -228914, -228913];
  const exit = pass === "ES" ? [228913, 228914, 228915] : [-89702];
  const route = extend(
    barryRoutes().find((r) => r.barry === pass),
    approach,
    exit,
  );
  const { length, position } = route;
  const crossings = [],
    curves = [],
    ends = [];
  let station = 0;
  for (const leg of route.edges) {
    station += leg.length;
    ends.push({ edge: leg.edge, station });
    if (net.controls.has(net.to(leg.edge))) crossings.push(ends.at(-1));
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
