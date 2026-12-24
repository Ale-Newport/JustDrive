import { juanBand, juanRoads, juanPoint } from "../core/juan-carlos.ts";
import { archTurn } from "../core/archivero-turn.ts";
// node --import tsx tools/gregorio-drive.mjs [--full]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { drivePedals, extend } from "./pilar-path.mjs";
import {
  gregorioPosition,
  gregorio as centre,
  gregorioPavement,
} from "../core/gregorio.ts";
import {
  gregorioRoute,
  gregorioEntries,
  gregorioExits,
} from "../core/gregorio-lanes.ts";
import { profesorPavement } from "../core/profesor-road.ts";
import { vehicle, gearRPM, advance, cars } from "../core/vehicle.ts";
import { bodyCenter } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { distance } from "../core/network.ts";
import { at } from "../core/light-frame.ts";
const full = process.argv.includes("--full");
function drive(point, length, index, film, kmh, key) {
  const car = vehicle(index, point(0)),
    spec = cars[index];
  car.v = kmh / 3.6;
  car.gear = 1;
  for (const w of car.tyres) w.omega = car.v / spec.wheel;
  car.rpm = gearRPM(car, 1);
  let travel = 0,
    error = 0,
    load = Infinity,
    paint = 0,
    rim = Infinity;
  let edge = net.nearest(car, 14).edge;
  const state = () =>
    JSON.stringify({
      key,
      index,
      film,
      kmh,
      edge,
      travel,
      load,
      rim,
      error,
      x: car.x - centre.x,
      z: car.z - centre.z,
      paint,
    });
  for (let j = 0; j < 3900; j++) {
    const p = bodyCenter(car, spec);
    while (
      travel <= length &&
      distance(p, point(travel + 0.025)) < distance(p, point(travel))
    )
      travel += 0.025;
    error = Math.max(error, distance(p, point(travel)));
    if (travel >= length) return { error, load, paint, rim };
    edge = net.nearest(car, 16, false, edge).edge;
    const input = drivePedals(point, travel, spec, car, edge, kmh / 3.6);
    for (let k = 0; k < 4; k++) {
      const plane = net.contactPlane(car, edge, spec);
      if (plane.patches?.some((w) => w.paintShare > 0)) paint++;
      advance(car, input, plane, !!film, true, false, undefined, film);
      const pos = bodyCenter(car, spec),
        r = distance(pos, centre);
      if (r < 51 && !gregorioPavement(pos) && !profesorPavement(pos))
        throw Error("Fuera " + state());
      if (sackCurb(car, net.way(edge)[0])) throw Error("Bordillo " + state());
      for (const w of car.tyres) load = Math.min(load, w.load);
      rim = Math.min(rim, r - centre.radius - spec.width / 2);
      if (error > 1 || load <= 0 || rim < 0) throw Error(state());
    }
  }
  throw Error("No completado " + state());
}
function run(key, point, length, speed, turn = false) {
  let maxError = 0,
    minLoad = Infinity,
    onPaint = 0,
    minRim = Infinity,
    count = 0;
  for (const i of full ? cars.keys() : [0, 6])
    for (const film of [0, 3.2]) {
      const { error, load, rim, paint } = drive(
        point,
        length,
        i,
        film,
        speed,
        key,
      );
      maxError = Math.max(error, maxError);
      minLoad = Math.min(load, minLoad);
      minRim = Math.min(rim, minRim);
      onPaint += paint;
      count++;
    }
  if (turn) assert.ok(onPaint > 0, key);
  console.log(
    JSON.stringify({ key, count, length, maxError, minLoad, minRim, onPaint }),
  );
}
if (process.argv.includes("--juan")) {
  for (const road of juanRoads) {
    for (const lane of [-1, 0, 1]) {
      const point = (s) => {
        const u = road.from + 4 + s;
        const { mid, half } = juanBand(road, u);
        return juanPoint(road, u, mid + (lane * half * 2) / 3);
      };
      run(
        "Juan Carlos I " + road.ref + " / " + lane,
        point,
        road.to - road.from - 8,
        25,
        true,
      );
    }
  }
} else if (process.argv.includes("--albahaca")) {
  for (const [edge, next] of [
    [-57046, -57045],
    [20883, 57045],
  ]) {
    const route = extend(archTurn(net, edge, next), [], []);
    const first = route.position(0),
      last = route.position(route.length);
    run(
      "Albahaca " + edge,
      (s) =>
        s < 0
          ? at(s, 0, first)
          : s > route.length
            ? at(s - route.length, 0, last)
            : route.position(s),
      route.length,
      16,
    );
  }
} else {
  for (const r of [26.44, 31.02, 35.55])
    run("R" + r, (s) => gregorioPosition(0.68 - s / r, r), 2 * Math.PI * r, 25);
  for (const [i, e] of gregorioEntries.entries())
    for (const [j, x] of gregorioExits.entries()) {
      const route = extend(gregorioRoute(net, e, x), [], []);
      const first = route.position(0),
        last = route.position(route.length);
      const start = i === 2 ? 81 : 0,
        finish = route.length - (j === 2 ? 81 : 0);
      const point = (s) =>
        s < 0
          ? at(s, 0, first)
          : s > route.length
            ? at(s - route.length, 0, last)
            : route.position(s);
      run(
        i + "-" + j,
        (s) => point(s + start),
        finish - start,
        i === 2 ? 15 : 18,
        true,
      );
    }
}
