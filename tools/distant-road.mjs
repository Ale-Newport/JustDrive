// Compare visual support with three exact road probes for each distant car.
// This is an accuracy and work count test, independent of GPU cadence.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { net } from "./load-network.mjs";
import { Fleet } from "../core/fleet.ts";
import { Loops } from "../core/loops.ts";
import { DistantRoad } from "../apps/web/distant-road.ts";
import { approach } from "../core/venues.ts";
import { distance } from "../core/network.ts";
import { trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";

const loops = new Loops(
  net,
  gunzipSync(readFileSync("public/fleet/loops.bin")),
);
const mall = approach(net, "Centro Comercial Siete Palmas");
const places = {
  Hoya: net.point(20021, 0.23, true),
  Felo: net.point(mall.edge, mall.t, true),
  "GC-23": net.point(208466, 0.5, true),
};
const report = [];
const seconds = Number(process.argv[2] ?? 10);
assert.ok(seconds > 0 && seconds <= 90);
for (const [site, eye] of Object.entries(places)) {
  const fleet = new Fleet(net, loops, 3, 42, 17 + 40 / 60);
  fleet.near(eye, new Set());
  const supports = new DistantRoad();
  const exact = net.roadHeight;
  let probes = 0,
    poses = 0,
    peak = null,
    overQuarter = 0,
    overOne = 0,
    square = 0,
    peakCentre = 0,
    peakBumper = 0,
    within = 0;
  let count = false;
  net.roadHeight = function (p, i) {
    if (count) probes++;
    return exact.call(this, p, i);
  };
  try {
    for (let tick = 0; tick < 120 * seconds; tick++) {
      supports.begin(net);
      for (const id of fleet.ids()) {
        const p = fleet.nearby(id, tick / 120, eye, 900, true);
        if (!p) continue;
        const d = distance(p, eye);
        if (d >= 900 || d < 45) continue;
        poses++;
        count = true;
        supports.place(p, eye, true);
        count = false;
        const centre = Math.abs(supports.height - net.roadHeight(p, p.edge));
        const bumper =
          centre +
          (cars[trafficModel(id)].length / 2 + 0.05) *
            Math.abs(supports.grade - net.grade(p, p.edge));
        peakCentre = Math.max(peakCentre, centre);
        peakBumper = Math.max(peakBumper, bumper);
        if (d <= 190) {
          within++;
          assert.equal(bumper, 0);
        }
        // Unzoomed pinhole estimate for a 1080px view at 60° vertical FOV.
        const px = (bumper * 540) / Math.tan(Math.PI / 6) / d;
        if (!peak || peak.px < px)
          peak = { px, tick, id, d, edge: p.edge, t: p.t, centre, bumper };
        if (px > 0.25) overQuarter++;
        if (px > 1) overOne++;
        square += px * px;
      }
    }
  } finally {
    delete net.roadHeight;
  }
  report.push({
    site,
    eye,
    seconds,
    poses,
    within,
    probes,
    direct: poses * 3,
    peakCentre,
    peakBumper,
    overQuarter,
    overOne,
    rmsPx: Math.sqrt(square / poses),
    peak,
  });
}
console.log(JSON.stringify(report, null, 2));
