// node --import tsx tools/parking-hold.mjs
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { venues, approach } from "../core/venues.ts";
import { cars, advance, vehicle, shift } from "../core/vehicle.ts";
const lever = { hand: true, steer: 0, gas: 0, brake: 0, clutch: 1 };
const labels =
  /^Diego Betancor Suárez|Valeriano García Vilela|^Alférez Provisional · (Avenida de La Feria|Descenso junto al cebreado)|^Siete Palmas · Paseo de Pintor Felo Monzón|^Hoya del Enamorado · (Vía de servicio|Salida hacia Diego)/;
const sites = venues.filter((v) => labels.test(v.name));
const fixed = {
  sites: sites.length,
  held: 0,
  minGrade: 1,
  maxGrade: -1,
  maxUtilisation: 0,
  releases: 0,
  minRoll: 1,
};
let maxPedalDistance = 0,
  stops = 0;
function ready(i, p) {
  const c = vehicle(i, p);
  assert.ok(shift(c, 0, 1));
  return c;
}
for (const v of sites) {
  const { edge, t } = approach(net, v.name),
    p = net.point(edge, t, true);
  let peak = 0;
  for (const i of cars.keys())
    for (const wet of [false, true]) {
      const plane = net.contactPlane(p, edge, cars[i]);
      fixed.minGrade = Math.min(fixed.minGrade, plane.grade);
      fixed.maxGrade = Math.max(fixed.maxGrade, plane.grade);
      const c = ready(i, p);
      for (let j = 0; j < 240; j++)
        advance(c, lever, plane, wet, false, false, undefined, wet ? 3 : 0);
      assert.equal(c.dist, 0, `${v.name}, ${i}, lluvia=${wet}`);
      for (const [j, w] of c.tyres.entries()) {
        const used = Math.hypot(w.force, w.lateral) / (w.grip * w.load);
        assert.ok(used <= 1 + 1e-10);
        peak = Math.max(peak, used);
        if (j < 2) assert.ok(Math.abs(w.force) < 1e-7);
      }
      fixed.held++;
      for (let j = 0; j < 120; j++)
        advance(
          c,
          { ...lever, hand: false },
          net.contactPlane(c, edge, cars[i]),
          wet,
          false,
          false,
          undefined,
          wet ? 3 : 0,
        );
      if (Math.abs(plane.grade) > 0.03) {
        assert.ok(plane.grade * c.v < 0, `${v.name}, ${i}`);
        fixed.releases++;
        fixed.minRoll = Math.min(fixed.minRoll, c.dist);
      }
      const a = ready(i, p);
      a.v = -Math.sign(plane.grade) * 2;
      for (let j = 0; j < 480; j++)
        advance(
          a,
          { ...lever, brake: 1 },
          net.contactPlane(a, edge, cars[i]),
          wet,
          false,
          false,
          undefined,
          wet ? 3 : 0,
        );
      assert.equal(a.v, 0, `${v.name}, ${i}, pedal`);
      maxPedalDistance = Math.max(maxPedalDistance, a.dist);
      stops++;
    }
  fixed.maxUtilisation = Math.max(fixed.maxUtilisation, peak);
  console.log(v.name, edge, peak.toFixed(5));
}
console.log(JSON.stringify({ fixed, stops, maxPedalDistance }));
const trials = {};
for (const grade of [-0.19, 0.19])
  for (const rear of [0, 1, 2])
    for (const wet of [true, false])
      for (const brake of [0, 1]) {
        const stat = { held: 0, slid: 0, maxDistance: 0 };
        for (const i of cars.keys()) {
          const plane = {
            grade,
            bank: 0,
            twist: 0,
            patches: [0, 1, 2, 3].map((j) => ({
              material: j >= 4 - rear ? "paint" : "asphalt",
              height: 0,
            })),
          };
          const c = ready(i, { x: 0, z: 0, yaw: 0 });
          for (let n = 0; n < 360; n++)
            advance(c, { ...lever, brake }, plane, wet);
          if (!c.dist) stat.held++;
          else {
            assert.ok(grade * c.v < 0);
            stat.slid++;
            stat.maxDistance = Math.max(stat.maxDistance, c.dist);
          }
          if (brake || !wet) assert.equal(c.dist, 0);
        }
        trials[[grade, rear, wet, brake].join("/")] = stat;
      }
console.log(JSON.stringify(trials));
