// node --import tsx tools/pilar-brake.mjs
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { cars, vehicle, advance, gearRPM } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { pilarRoute } from "../core/pilar-lanes.ts";
function brake(index, dir, speed, film, control) {
  const route = pilarRoute(dir),
    spec = cars[index];
  const p = route.position(
    route.hold - 0.43 - (1 - spec.staticFront) * spec.base,
  );
  const edge = route.edges[0].edge;
  const car = vehicle(index, p);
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
    !car.v,
    JSON.stringify({ speed, index, dir, film, mixed, v: car.v }),
  );
  return { dist: car.dist, mixed };
}

for (const film of [0, 3])
  for (const speed of [20, 28]) {
    const cases = [];
    for (const approach of ["SW", "WS", "ES"])
      for (const [j] of cars.entries()) {
        const { dist, mixed } = brake(j, approach, speed, film, false);
        const delta = dist - brake(j, approach, speed, film, true).dist;
        cases.push({ dist, delta, mixed });
      }
    assert.ok(cases.every((c) => c.mixed > 0 && c.dist > 0 && c.dist < 8));
    const bounds = (k) => [
      Math.min(...cases.map((c) => c[k])),
      Math.max(...cases.map((c) => c[k])),
    ];
    console.log(
      JSON.stringify({
        speed,
        film,
        cases: cases.length,
        dist: bounds("dist"),
        delta: bounds("delta"),
        mixed: bounds("mixed"),
        longer: cases.filter((c) => c.delta > 0).length,
      }),
    );
  }
