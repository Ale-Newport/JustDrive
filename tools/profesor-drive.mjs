// node --import tsx tools/profesor-drive.mjs [--full] [--archivero | --paseo]
import { archCars } from "../core/archivero.ts";
import { hullDistance } from "../core/contact.ts";
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { extend, drivePedals } from "./pilar-path.mjs";
import {
  profesorEntries,
  profesorExits,
  profesorRoute,
} from "../core/profesor-lanes.ts";
import {
  profesorRadius,
  profesorWays,
  profesorMouth,
  profesorPavement,
} from "../core/profesor-road.ts";
import { profesorRing } from "../core/profesor-ring.ts";
import { cars, advance, vehicle, gearRPM } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { bodyCenter } from "../core/contact.ts";
import { distance } from "../core/network.ts";
import { at } from "../core/light-frame.ts";

function drive(route, index, speed, film, stop) {
  const first = route.edges[0].position(0),
    last = route.position(route.length);
  const point = (s) =>
    s < 0
      ? at(s, 0, first)
      : s > route.length
        ? at(s - route.length, 0, last)
        : route.position(s);
  const c = vehicle(index, first),
    spec = cars[index];
  c.v = speed / 3.6;
  c.gear = 1;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  c.rpm = gearRPM(c, 1);
  let travel = 0,
    dwell = 0,
    error = 0,
    load = Infinity,
    rim = Infinity,
    margin = Infinity,
    paint = 0,
    clearance = Infinity;
  let edge = route.edges[0].edge;
  const state = () => ({
    entry: route.profesor,
    exit: route.edges.at(-1).edge,
    index,
    speed,
    film,
    stop,
    travel,
    error,
    load,
    rim,
    margin,
    dwell,
    edge,
  });
  for (let j = 0; j < (long ? 200 : 90) * 30; j++) {
    const body = bodyCenter(c, spec);
    while (
      travel <= route.length &&
      distance(point(travel + 0.025), body) < distance(point(travel), body)
    )
      travel += 0.025;
    error = Math.max(error, distance(point(travel), body));
    if (travel >= route.length) {
      assert.ok(
        !stop || (dwell >= 45 && margin > 0.1),
        JSON.stringify(state()),
      );
      assert.ok(paint > 0, JSON.stringify(state()));
      return { error, load, rim, margin, paint, clearance };
    }
    edge = net.nearest(c, 14, false, edge).edge;
    const way = net.way(edge)[0];
    assert.ok(
      profesorWays.has(way) || profesorMouth(way),
      JSON.stringify(state()),
    );
    let limit = speed / 3.6;
    const distanceToLine = route.bar - travel - spec.length * 0.5;
    const braking = stop && dwell < 45;
    if (braking) {
      margin = Math.min(margin, distanceToLine);
      if (distanceToLine < 2 && Math.abs(c.v) < 0.03) dwell++;
      limit = Math.min(
        limit,
        Math.sqrt(3.1 * Math.max(0, distanceToLine - 1.42)),
      );
    }
    const input = drivePedals(point, travel, spec, c, edge, limit);
    if (braking && (distanceToLine < 1.46 || dwell)) {
      input.gas = 0;
      input.brake = 0.55;
    }
    for (let k = 0; k < 4; k++) {
      const plane = net.contactPlane(c, edge, spec);
      if (plane.patches?.some((w) => w.paintShare > 0)) paint++;
      advance(c, input, plane, !!film, true, false, undefined, film);
      const p = bodyCenter(c, spec),
        r = profesorRadius(p);
      if (r < 29 && !profesorPavement(p))
        throw Error("Fuera de la calzada " + JSON.stringify(state()));
      if (long && way === 32879957) {
        for (const v of archCars) {
          if (Math.abs(p.x - v.x) > 9 || Math.abs(p.z - v.z) > 9) continue;
          clearance = Math.min(
            clearance,
            hullDistance(p, spec, v, cars[v.index]),
          );
          if (clearance < 0.48)
            throw Error(
              "Aparcamiento " + JSON.stringify({ ...state(), clearance }),
            );
        }
      }
      if (sackCurb(c, way))
        throw Error(
          "Bordillo " +
            JSON.stringify({
              ...state(),
              where: [c.x - profesorRing.x, c.z - profesorRing.z, c.yaw],
              hit: sackCurb(c, way),
            }),
        );
      rim = Math.min(rim, r - profesorRing.radius - spec.width / 2);
      for (const w of c.tyres) load = Math.min(load, w.load);
      if (load <= 0 || rim < 0) throw Error(JSON.stringify(state()));
    }
  }
  throw Error("Recorrido sin terminar " + JSON.stringify(state()));
}
const full = process.argv.includes("--full");
const long = process.argv.includes("--paseo");
const arch = long || process.argv.includes("--archivero");
let total = 0;
for (const entry of profesorEntries)
  for (const exit of profesorExits) {
    if (arch && entry !== 20885 && exit !== 20887) continue;
    const legs =
      entry === 30841
        ? [30839, 30840]
        : arch && entry === 20885
          ? long
            ? [20883, 20884]
            : [20884]
          : [];
    const route = extend(
      profesorRoute(net, entry, exit),
      legs,
      exit === -30841
        ? [-30840, -30839]
        : arch && exit === 20887
          ? [20889]
          : [],
    );
    if (arch && !long && exit === 20887) route.length -= net.len(20889) - 28;
    route.bar += legs.reduce((s, i) => s + net.len(i), 0);
    const runs = [];
    for (const index of full ? cars.keys() : [0, 10])
      for (const film of [0, 3])
        for (const speed of full ? [14, 21] : [19])
          for (const stop of [false, true]) {
            runs.push(drive(route, index, speed, film, stop));
            total++;
          }
    const min = (key) => Math.min(...runs.map((r) => r[key]));
    const peak = Math.max(...runs.map((r) => r.error));
    console.log({
      entry,
      exit,
      runs: runs.length,
      error: peak,
      minimumLoad: min("load"),
      ...(long && entry === 20885 ? { parked: min("clearance") } : {}),
      rim: min("rim"),
      margin: min("margin"),
      paint: min("paint"),
    });
    assert.ok(peak < 0.85);
  }
console.log({ total });
