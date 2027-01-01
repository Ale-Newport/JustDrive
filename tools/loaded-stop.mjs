// node --import tsx tools/loaded-stop.mjs
// Symmetric and single-seat loads on both slopes of the Hoya straight.
// Begin 68 metres from the crossing, 40 km/h in neutral, wheels rolling.
// Keep the brake applied for one more second to detect creep or roll-back.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { angle, distance } from "../core/network.ts";
import {
  cars,
  vehicle,
  drivingSpec,
  cabinPose,
  advance,
} from "../core/vehicle.ts";
import { payloadLabels } from "../core/payload.ts";

// --wet-control repeats with wet material friction and zero standing water.
// Integrate the magnitude of the four hydraulic drag forces separately
// from the loss of grip caused by the water supporting part of each tyre.
const control = process.argv.includes("--wet-control");
function stop(index, loadout, edge, film, pedal) {
  const wet = control || film > 0;
  const start = net.point(edge, 1 - 68 / net.len(edge), true);
  const car = vehicle(index, start, loadout);
  const spec = drivingSpec(car);
  car.v = 40 / 3.6;
  car.gear = 0;
  car.on = true;
  for (const w of car.tyres) w.omega = car.v / spec.wheel;
  const input = {
    gas: 0,
    brake: pedal,
    clutch: 1,
    steer: 0,
    direct: true,
    hand: false,
  };
  let halted,
    steps = 0,
    lateral = 0,
    yaw = 0,
    hot = 0,
    hold = 0,
    dragNs = 0,
    maxLift = 0,
    slope;
  while (steps < 1200) {
    const road = net.contactPlane(car, edge, spec);
    slope ??= road.grade;
    advance(car, input, road, wet, false, false, undefined, film);
    steps++;
    const p = cabinPose(car);
    lateral = Math.max(
      lateral,
      Math.abs(
        (p.z - start.z) * Math.cos(start.yaw) -
          (p.x - start.x) * Math.sin(start.yaw),
      ),
    );
    yaw = Math.max(yaw, Math.abs(angle(p.yaw - start.yaw)));
    for (const w of car.tyres) {
      hot = Math.max(hot, w.brakeTemp - 20);
      if (control) {
        dragNs += w.waterDrag / 120;
        if (w.load > 0) maxLift = Math.max(maxLift, w.waterLoad / w.load);
      }
    }
    if (!halted && car.v === 0) halted = { ...p, steps, dist: car.dist };
    if (halted) {
      hold = Math.max(hold, distance(halted, p));
      if (steps >= halted.steps + 120) break;
    }
  }
  const id = JSON.stringify({ index, loadout, edge, film, pedal });
  assert.ok(halted && steps === halted.steps + 120, id);
  const result = {
    index,
    loadout,
    edge,
    film,
    pedal,
    slope,
    dist: halted.dist,
    time: halted.steps / 120,
    lateral,
    yaw,
    hot,
    hold,
    ...(control ? { wet, dragNs, maxLift } : {}),
  };
  assert.ok(
    [result.dist, result.time, lateral, yaw, hot, hold].every(Number.isFinite),
    id,
  );
  assert.ok(
    result.dist > 0 &&
      result.dist < 60 &&
      lateral < 1 &&
      hold < 0.02 &&
      hot > 0,
    JSON.stringify(result),
  );
  if (control) {
    assert.ok(Number.isFinite(dragNs) && Number.isFinite(maxLift), id);
    if (film) assert.ok(dragNs > 0 && maxLift > 0 && maxLift < 0.75, id);
    else assert.ok(dragNs === 0 && maxLift === 0, id);
  }
  return result;
}
const results = [];
for (const edge of [26556, -26556])
  for (const film of [0, 3])
    for (const pedal of [0.46, 1])
      for (const index of cars.keys())
        for (const loadout of payloadLabels.keys())
          results.push(stop(index, loadout, edge, film, pedal));
console.log(JSON.stringify({ loads: payloadLabels, results }));
