import assert from "node:assert/strict";
import { cars, vehicle, advance, step } from "../core/vehicle.ts";
function run(index, kmh, mode) {
  const c = vehicle(index, { x: 0, z: 0, yaw: 0 });
  c.v = kmh / 3.6;
  c.gear = 0;
  const road = {
    grade: 0,
    bank: 0,
    twist: 0,
    patches: [0, 1, 2, 3].map((i) => ({
      height: 0,
      material:
        i % 2 === (mode === "left" ? 0 : mode === "right" ? 1 : -1)
          ? "paint"
          : "asphalt",
    })),
  };
  const release = [0, 0, 0, 0],
    reapply = [0, 0, 0, 0],
    peak = [0, 0, 0, 0];
  let work = 0,
    different = 0;
  const u = { brake: 1, steer: 0, gas: 0, clutch: 1, hand: false };
  for (let i = 1; i < 1500 && c.v * Math.sign(kmh) > 0; i++) {
    advance(c, u, road, mode !== "dry");
    if (
      c.tyres[0].valve !== c.tyres[1].valve ||
      c.tyres[2].valve !== c.tyres[3].valve
    )
      different++;
    c.tyres.forEach((v, j) => {
      if (v.valve === -1) release[j]++;
      if (v.valve === 2) reapply[j]++;
      if (Math.abs(c.v) > 2) peak[j] = Math.max(peak[j], v.brakeSlip);
      assert.ok(
        v.appliedBrake >= 0 &&
          v.appliedBrake <= v.brakeLimit + 0.001 &&
          v.brakePower >= 0,
      );
      work += v.brakePower * step;
    });
  }
  assert.ok(Math.abs(c.v) < 0.05 && Number.isFinite(c.dist));
  const energy = work / (0.5 * cars[index].mass * (kmh / 3.6) ** 2);
  const record = {
    index,
    kmh,
    mode,
    distance: c.dist,
    lateral: c.z,
    heading: c.yaw,
    release,
    reapply,
    different,
    peak,
    energy,
  };
  assert.ok(energy > 0 && energy < 1.07);
  if (kmh > 35 && mode !== "dry")
    assert.ok(release.every((v) => v > 0) && reapply.every((v) => v > 0));
  return record;
}
const results = [];
for (let index = 0; index < cars.length; index++) {
  for (const kmh of [-15, 30, 60, 90]) {
    const [dry, wet, l, r] = ["dry", "wet", "left", "right"].map((mode) =>
      run(index, kmh, mode),
    );
    assert.ok(dry.distance < wet.distance && wet.distance < l.distance);
    assert.ok(
      Math.abs(l.distance - r.distance) < 0.001 &&
        Math.abs(l.lateral + r.lateral) < 0.001,
    );
    assert.ok(Math.abs(wet.lateral) < 1e-6 && Math.abs(dry.lateral) < 1e-6);
    if (kmh > 0) assert.ok(l.different > 0 && l.lateral > 0);
    results.push(dry, wet, l, r);
  }
}
console.table(
  results
    .filter((v) => v.index === 0 && v.kmh === 60)
    .map((v) => ({
      mode: v.mode,
      m: v.distance.toFixed(2),
      z: v.lateral.toFixed(2),
      release: v.release.join("/"),
      reapply: v.reapply.join("/"),
      different: v.different,
      peak: Math.max(...v.peak).toFixed(3),
    })),
);
console.log(results.length, "stops");
for (const kmh of [-15, 30, 60, 90]) {
  const group = results.filter((v) => v.kmh === kmh);
  console.log(
    kmh,
    "km/h",
    Math.max(...group.flatMap((v) => v.peak)).toFixed(3),
    "peak slip",
    Math.max(...group.map((v) => Math.abs(v.lateral))).toFixed(2),
    "m offset",
  );
}
