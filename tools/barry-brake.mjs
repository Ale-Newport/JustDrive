import assert from "node:assert/strict";
import { at } from "../core/light-frame.ts";
import { distance } from "../core/network.ts";
import { advance, vehicle, cars } from "../core/vehicle.ts";
import { bodyCenter } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { net } from "./load-network.mjs";
import { barryRoutes, drivePedals } from "./pilar-path.mjs";

const routes = new Map(barryRoutes().map((r) => [r.barry, r]));
export function physicalDriver(
  { pass, delay, speed, offset, wait = 3, repeat = false },
  index,
  wet,
  stats,
) {
  const route = routes.get(pass);
  const a = route.edges[0],
    b = route.edges.at(-1),
    L = route.length;
  const point = (s) =>
    s < 0
      ? at(s, 0, a.position(0))
      : s > L
        ? at(s - L, 0, b.position(1))
        : route.position(s);
  const spec = cars[index],
    car = vehicle(index, point(0));
  car.gear = 1;
  const stripe = pass === "ES" ? a.length - 0.88 : L - b.length + 0.12;
  // Front already clear of the east crossing or entering the southern bend.
  let brakeAt =
    L -
    (pass === "SE"
      ? b.length
      : route.edges.slice(-4).reduce((s, e) => s + e.length, 0)) +
    offset;
  let done = false,
    edge = a.edge,
    travel = 0,
    hold = 0,
    second = false,
    start,
    abs = false;
  return (time, requested) => {
    if (done) return;
    const body = bodyCenter(car, spec);
    while (
      travel <= L &&
      distance(point(travel + 0.025), body) < distance(point(travel), body)
    )
      travel += 0.025;
    if (travel >= L) {
      assert.ok(
        (!repeat || second) && hold >= wait * 30 && car.v > 1 && car.on,
        JSON.stringify({
          time,
          index,
          pass,
          delay,
          speed,
          hold,
          travel,
          v: car.v,
        }),
      );
      done = true;
      stats.restarts++;
      return;
    }
    const error = distance(point(travel), body);
    assert.ok(
      error < 0.55,
      JSON.stringify({ time, index, pass, delay, speed, error, travel }),
    );
    stats.pathError = Math.max(stats.pathError, error);
    edge = net.nearest(car, 14, false, edge).edge;
    const left = stripe - travel - spec.length * 0.5 - 5.06;
    const yielding = requested && left > -1.35;
    const limit = yielding
      ? Math.min(speed, Math.sqrt(3.2 * Math.max(0, left)))
      : speed;
    const pedals = drivePedals(point, travel, spec, car, edge, limit);
    // Hold again after accelerating from the first standstill.
    // Trigger by distance, independent of the gearbox and the tyre model.
    if (repeat && !second && hold >= wait * 30) {
      brakeAt = travel + 3.75;
      wait = 4;
      hold = 0;
      start = undefined;
      abs = false;
      second = true;
    }
    const emergency = travel >= brakeAt && hold < wait * 30;
    if (emergency && !start) {
      start = { ...body, v: car.v };
      stats.brakes++;
      if (second) stats.secondEntry = Math.min(stats.secondEntry, car.v);
      else stats.entry = Math.min(stats.entry, car.v);
    }
    if (time < delay || (yielding && left <= 0.06) || emergency) {
      pedals.gas = 0;
      pedals.brake = emergency ? 1 : 0.6;
    }
    for (let k = 0; k < 4; k++) {
      advance(
        car,
        pedals,
        net.contactPlane(car, edge, spec),
        wet,
        true,
        false,
        undefined,
        wet ? 3 : 0,
      );
      assert.ok(
        !sackCurb(car, net.way(edge)[0]),
        JSON.stringify({ pass, index, travel, edge }),
      );
      if (emergency && !hold) {
        const loads = car.tyres.map((w) => w.load);
        const ratio = (loads[0] + loads[1]) / loads.reduce((s, n) => s + n, 0);
        stats.front = Math.max(stats.front, ratio);
        stats.pitch = Math.max(stats.pitch, Math.abs(car.pitch));
        abs ||= car.abs;
      }
    }
    const centre = bodyCenter(car, spec);
    if (emergency && Math.abs(car.v) < 0.03) {
      if (!hold) {
        stats.distance = Math.max(stats.distance, distance(start, centre));
        if (second)
          stats.secondDistance = Math.max(
            stats.secondDistance,
            distance(start, centre),
          );
        if (abs) stats.abs++;
      }
      hold++;
    }
    return { player: car, centre, edge };
  };
}
