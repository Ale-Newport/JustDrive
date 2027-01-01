// Repeated positions along a deterministic camera path. This measures
// the two fleet lookups, excluding road support, rendering and traffic AI.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { net } from "./load-network.mjs";
import { Fleet } from "../core/fleet.ts";
import { Loops } from "../core/loops.ts";
import { Traffic } from "../core/traffic.ts";
import { approach } from "../core/venues.ts";

const loops = new Loops(
  net,
  gunzipSync(readFileSync("public/fleet/loops.bin")),
);
const mall = approach(net, "Centro Comercial Siete Palmas");
function stats(ms) {
  ms.sort((a, b) => a - b);
  const at = (q) => +ms[Math.ceil(q * ms.length) - 1].toFixed(4);
  return {
    count: ms.length,
    median: at(0.5),
    p95: at(0.95),
    p99: at(0.99),
    peak: at(1),
  };
}
const routes = [
  ["Hoya", 20021, 0.23],
  ["Felo", mall.edge, mall.t],
  ["GC-23", 208466, 0.5],
];
for (const [site, edge, t] of routes) {
  const traffic = new Traffic(net, 3, 42, true, 17 + 40 / 60);
  const fleet = (traffic.fleet = new Fleet(net, loops, 3, 42, 17 + 40 / 60));
  const base = net.point(edge, t, true),
    p = { ...base };
  traffic.populate(p);
  const active = new Set(traffic.agents.map((a) => a.slot));
  const frame = [],
    updates = [],
    frames = [];
  let count = 0,
    x = 0,
    z = 0;
  // Sweep a 460 m strip and return. Include searches far enough apart
  // to refresh the spatial index. Keep the same fixed controlled cars.
  for (let second = -12; second < 120; second++) {
    const u = 230 * Math.sin(second / 17);
    p.x = base.x + u * Math.cos(base.yaw);
    p.z = base.z + u * Math.sin(base.yaw);
    const start = performance.now();
    fleet.near(p, active);
    const ms = performance.now() - start;
    if (second >= 0) updates.push(ms);
    for (let i = 0; i < 60; i++) {
      const time = second + i / 60;
      const before = performance.now();
      traffic.distant(p, time, frame);
      const elapsed = performance.now() - before;
      if (second < 0) continue;
      frames.push(elapsed);
      count += frame.length;
      for (const car of frame) {
        x += car.x;
        z += car.z;
      }
    }
  }
  console.log(
    JSON.stringify({
      site,
      updates: stats(updates),
      frames: stats(frames),
      count,
      x,
      z,
    }),
  );
}
