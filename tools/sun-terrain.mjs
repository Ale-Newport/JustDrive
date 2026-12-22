import { net } from "./load-network.mjs";
import { solarHorizon } from "../core/horizon.ts";
import { sunlight } from "../core/daylight.ts";
import { clutchSite } from "../core/clutch-lesson.ts";
import { approach, venues } from "../core/venues.ts";
import assert from "node:assert/strict";
// Independent fine reference along the same bearing using all installed
// terrain sectors, rather than the resident surface used for remote terrain.
function reference(p, eye, sun) {
  const azimuth = Math.atan2(sun.z, sun.x);
  const e = Math.cos(azimuth),
    s = Math.sin(azimuth);
  let angle = -Math.atan(Math.sqrt((2 * eye) / 6371000)),
    range = 0;
  for (let d = 20; d < 80000; d += 5) {
    const x = p.x + e * d,
      z = p.z + s * d;
    if (x < 0 || x > 56000 || z < 0 || z > 56000) break;
    const h = net.groundHeight(x, z);
    const a = Math.atan2(h - eye - (d * d) / (2 * 6371000), d);
    if (a > angle) {
      angle = a;
      range = d;
    }
  }
  return { angle: (angle * 180) / Math.PI, range };
}
const errors = [];
for (const { edge, t } of [
  clutchSite(net),
  ...[13, 18, 19].map((i) => approach(net, venues[i].name)),
]) {
  const p = net.point(edge, t, true),
    eye = net.roadHeight(p, edge) + 1.24;
  for (const date of ["2026-03-20", "2026-06-21", "2026-09-23", "2026-12-21"]) {
    for (const setting of [false, true]) {
      let a = setting ? 15 * 60 : 4 * 60,
        b = setting ? 22 * 60 : 11 * 60;
      const sample = (m) => {
        const sun = sunlight(date, Math.floor(m / 60), m % 60, p);
        return { sun, ...solarHorizon(net, p, eye, sun) };
      };
      while (b - a > 1) {
        const t = (a + b) >> 1;
        if (sample(t).visible > 0.5 === setting) a = t;
        else b = t;
      }
      const peak = sample(b),
        ref = reference(p, eye, peak.sun);
      errors.push(Math.abs(ref.angle - peak.angle));
      console.log(
        edge,
        date,
        setting ? "puesta" : "salida",
        Math.floor(b / 60),
        String(b % 60).padStart(2, "0"),
        peak.angle.toFixed(3),
        peak.distance.toFixed(),
        ref.angle.toFixed(3),
        ref.range,
      );
    }
  }
}
errors.sort((a, b) => a - b);
console.log({
  samples: errors.length,
  median: errors[(errors.length / 2) | 0],
  max: errors.at(-1),
});
assert.ok(errors.every(Number.isFinite));
