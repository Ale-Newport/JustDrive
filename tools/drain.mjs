import { net } from "./load-network.mjs";
import { cars, vehicle, advance, step } from "../core/vehicle.ts";
import { curbContact, hoyaBay, centralCurb } from "../core/parking.ts";
import { patchGrip } from "../core/surface.ts";
import { eastLip, westLip, homeSite } from "../core/home.ts";
import { at, frame, central, centralLip } from "../core/light-frame.ts";
import assert from "node:assert/strict";

const bay = hoyaBay(net);
const signal = process.argv.includes("--central");
const site = signal ? central : homeSite;
// Coast along each gutter at parking speed with a single wheel track
// centred over a grate. The control deletes only its local effects.
// These runs omit parked vehicles, pedestrians and traffic.
function run(index, dir, side, film, control) {
  const spec = cars[index],
    u = signal ? frame(net.segment(20018).a).u + 12.32 : 60.32;
  const lip = signal ? centralLip(u, side) : (side > 0 ? westLip : eastLip)(u);
  const q = side * (lip - 0.22 - spec.track / 2);
  const c = vehicle(index, at(u - 4.5 * dir, q, site));
  c.yaw += dir < 0 ? Math.PI : 0;
  c.v = 12 / 3.6;
  c.gear = 0;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;

  const i = side * dir > 0 ? 1 : 0;
  const peaks = [0, 0, 0, 0];
  let maxLoad = 0,
    minLoad = Infinity,
    drift = 0,
    drop = 0,
    water = 0,
    grip = 1,
    count = 0;
  for (let n = 0; n < 6 / step; n++) {
    const p = frame(c, site);
    if ((p.u - u) * dir > 4.5) break;
    const plane = net.contactPlane(c, dir * (signal ? 20018 : -bay.edge), spec);
    if (control)
      plane.patches = plane.patches.map((p) =>
        p.drainShare ? { material: "asphalt", height: 0 } : p,
      );
    assert.equal(signal ? centralCurb(c) : curbContact(c, bay), undefined);
    advance(
      c,
      { gas: 0, brake: 0, steer: 0, clutch: 1, hand: false },
      plane,
      film > 0,
      false,
      false,
      undefined,
      film,
    );
    for (const [j, w] of c.tyres.entries()) {
      const patch = plane.patches[j];
      const nominal =
        (spec.mass * 9.81 * (j < 2 ? spec.staticFront : 1 - spec.staticFront)) /
        2;
      if (patch.drainShare) {
        peaks[j] = Math.max(peaks[j], patch.drainShare);
        grip = Math.min(grip, patchGrip(patch, film > 0));
        if (patch.drainShare > 0.999) {
          water = Math.max(water, w.film);
          count++;
        }
      }
      drop = Math.max(drop, -w.hub);
      maxLoad = Math.max(maxLoad, w.load / nominal);
      minLoad = Math.min(minLoad, w.load / nominal);
    }
    drift = Math.max(drift, Math.abs(p.q - q));
  }
  assert.ok(
    (frame(c, site).u - u) * dir >= 4.5,
    JSON.stringify({
      index,
      side,
      dir,
      film,
      control,
      dist: c.dist,
      v: c.v,
      drift,
    }),
  );
  assert.ok(drift < 0.07 && minLoad > 0);
  assert.equal(peaks[1 - i] + peaks[3 - i], 0);
  if (!control) {
    assert.ok(peaks[i] > 0.999 && peaks[i + 2] > 0.999 && count > 0);
    assert.ok(drop > 0.002);
    assert.ok(Math.abs(grip - (film ? 0.36 : 0.77)) < 1e-8);
    assert.ok(film ? water > 0 && water <= film * 0.35 : water === 0);
  }
  return { maxLoad, minLoad, drift, drop, water, grip, count };
}
const rows = [];
for (const i of cars.keys())
  for (const dir of [-1, 1])
    for (const side of [-1, 1])
      for (const film of [0, 3]) {
        const base = run(i, dir, side, film, true);
        const measured = run(i, dir, side, film, false);
        rows.push({
          i,
          dir,
          side,
          film,
          ...measured,
          extra: measured.maxLoad - base.maxLoad,
        });
      }
for (const film of [0, 3]) {
  const samples = rows.filter((x) => x.film === film);
  console.log({ runs: samples.length, film });
  for (const k of Object.keys(samples[0]).slice(4)) {
    const values = samples.map((x) => x[k]);
    console.log(k, Math.min(...values), Math.max(...values));
  }
}
