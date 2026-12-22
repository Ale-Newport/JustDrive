import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, gearRPM, vehicle, cars } from "../core/vehicle.ts";
import {
  arenaCrossings,
  arenaWay,
  courtPoint,
  matias,
} from "../core/matias.ts";
import { arenaCurb } from "../core/parking.ts";

// Same initial velocity and full pedal at every crossing. A control
// preserves the gradient and water, removing only the enamel.
const input = { gas: 0, brake: 1, clutch: 1, steer: 0, hand: false };
function stop(crossing, index, dir, film, control = false) {
  const origin = courtPoint(
    crossing,
    (crossing.lo + crossing.hi) / 2 - dir * 5.7,
    dir * 1.65,
  );
  const c = vehicle(index, {
    ...origin,
    yaw: matias.yaw + crossing.turn + (dir < 0 ? Math.PI : 0),
  });
  c.v = 40 / 3.6;
  c.gear = cars[index].ev ? 1 : 2;
  for (const w of c.tyres) w.omega = c.v / cars[index].wheel;
  c.rpm = gearRPM(c, c.gear);
  let paint = 0,
    mixed = 0,
    edge = 0;
  for (let n = 0; n < 120 * 6; n++) {
    if (n % 8 === 0) {
      edge = net.nearest(c, 8, false, edge).edge;
      assert.equal(net.way(edge)[0], arenaWay);
    }
    const ground = net.contactPlane(c, edge, cars[index]);
    for (const patch of ground.patches) {
      if (control) {
        if (patch.material === "paint") patch.material = "asphalt";
        patch.height -= 0.001 * (patch.paintShare ?? 0);
        delete patch.paintShare;
      }
      const share = patch.paintShare ?? 0;
      paint = Math.max(paint, share);
      if (share > 0.01 && share < 0.99) mixed++;
    }
    assert.equal(arenaCurb(c), undefined);
    advance(
      c,
      input,
      ground,
      film >= 0,
      false,
      false,
      undefined,
      Math.max(0, film),
    );
    if (c.v === 0) break;
  }
  assert.equal(c.v, 0);
  assert.ok(c.dist > 4 && c.dist < 18);
  if (!control) assert.ok(paint > 0 && mixed > 0);
  return c.dist;
}
const results = [];
for (const crossing of arenaCrossings)
  for (const dir of [-1, 1])
    for (const index of cars.keys()) {
      const dry = stop(crossing, index, dir, -1);
      const rain = stop(crossing, index, dir, 3);
      const control = stop(crossing, index, dir, 3, true);
      assert.ok(rain > dry && rain > control);
      results.push({
        node: crossing.node,
        dir,
        index,
        dry,
        rain,
        control,
        delta: rain - control,
      });
    }
function extent(rows, key) {
  const x = rows.map((r) => r[key]);
  return [Math.min(...x), Math.max(...x)].map((x) => +x.toFixed(4));
}
for (const crossing of [...arenaCrossings, {}]) {
  const rows = results.filter(
    (r) => !crossing.node || r.node === crossing.node,
  );
  console.log(
    JSON.stringify({
      node: crossing.node ?? "total",
      runs: rows.length * 3,
      longer: rows.filter((r) => r.delta > 0).length,
      dry: extent(rows, "dry"),
      rain: extent(rows, "rain"),
      control: extent(rows, "control"),
      delta: extent(rows, "delta"),
    }),
  );
}
