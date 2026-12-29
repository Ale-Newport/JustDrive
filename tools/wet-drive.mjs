// npm run dev, then node --import tsx tools/wet-drive.mjs [--night] [--medium] [hoya felo giro escaleritas]
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { cars, vehicle, advance, gearRPM } from "../core/vehicle.ts";
import { distance } from "../core/network.ts";
import { pilarAccess } from "../core/pilar-lanes.ts";
import { bodyCenter } from "../core/contact.ts";
import { net } from "./load-network.mjs";
import { drivePedals, extend } from "./pilar-path.mjs";

function drive(site) {
  const turn = site === "giro";
  const spec = cars[0];
  const route = turn && extend(pilarAccess(56631, 56632), [56630], []);
  let edge = { hoya: 20018, felo: 19417, escaleritas: 60105, giro: 56630 }[
    site
  ];
  let travel = net.len(edge) - 7;
  const start = turn
    ? route.position(travel)
    : net.point(edge, site === "felo" ? 0.65 : 0.19, true);
  const c = vehicle(0, start);
  c.v = (turn ? 9 : 36) / 3.6;
  c.gear = turn ? 1 : 2;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  c.rpm = gearRPM(c, c.gear);
  const frames = [];
  let pedals;
  for (let i = 0; i < 720 && frames.length < 14; i++) {
    if (i % 4 === 0) {
      if (turn) {
        const body = bodyCenter(c, spec);
        while (
          travel < route.length &&
          distance(route.position(travel + 0.025), body) <
            distance(route.position(travel), body)
        )
          travel += 0.025;
        edge = net.nearest(c, 14, false, edge).edge;
        pedals = drivePedals(route.position, travel, spec, c, edge, 2.5);
      } else {
        pedals = {
          hand: false,
          clutch: 1,
          gas: 0,
          brake: i >= 20 ? 0.57 : 0,
          steer: 0,
        };
      }
    }
    advance(
      c,
      pedals,
      net.contactPlane(c, edge, spec),
      true,
      true,
      false,
      undefined,
      3,
    );
    if (i % 2 === 1 && (turn ? travel >= net.len(56630) + 3.6 : i >= 36)) {
      frames.push({
        car: structuredClone(c),
        edge,
        pedals,
        t: 12 + (i + 1) / 120,
      });
    }
  }
  assert.equal(frames.length, 14);
  const from = frames[6].car,
    to = frames.at(-1).car;
  assert.ok(turn ? Math.abs(to.yaw - from.yaw) > 0.009 : from.v - to.v > 0.15);
  return frames;
}

const night = process.argv.includes("--night");
const quality = process.argv.includes("--medium") ? 1 : 2;
const selected = process.argv.slice(2).filter((s) => !s.startsWith("--"));
const sites = selected.length
  ? selected
  : ["hoya", "felo", "giro", "escaleritas"];
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  for (const site of sites) {
    const frames = drive(site);
    const page = await browser.newPage({
      viewport:
        quality === 2
          ? { width: 1920, height: 1080 }
          : { width: 1280, height: 720 },
    });
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text().slice(-800));
    });
    const url = "http://127.0.0.1:5173/";
    await page.route(url, (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
      }),
    );
    await page.goto(url);
    const { jpeg, ...sample } = await page.evaluate(
      async (opts) => (await import("/tools/check-wet.mjs")).checkWet(opts),
      { quality, night, frames },
    );
    await page.close();
    writeFileSync(
      `.cache/wet-${site}-${quality}-${night ? "night" : "day"}.jpg`,
      Buffer.from(jpeg.split(",")[1], "base64"),
    );
    const first = frames[6].car,
      last = frames.at(-1).car;
    console.log(
      JSON.stringify({
        site,
        quality,
        night,
        edge: frames.at(-1).edge,
        kmh: [first.v, last.v].map((v) => +(v * 3.6).toFixed(2)),
        turn: +(((last.yaw - first.yaw) * 180) / Math.PI).toFixed(3),
        ...sample,
      }),
    );
    assert.deepEqual(issues, []);
    // Check both sampling stability and the survival of the reflection.
    // Escaleritas has lane coordinates. It used to pass the first half
    // of this test simply by never sampling the reflected image.
    const row = sample.rows[site === "escaleritas" ? 1 : 0];
    assert.ok(row && row.n > 40000 && row.pairs > 30000, site);
    assert.ok(
      row.lit > 0.55 && row.reflection > 3 && row.contrast > 0.12,
      site,
    );
    assert.ok(
      row.mae < 1 && row.temporal < 1.4 && row.large < row.n * 0.04,
      site,
    );
  }
} finally {
  await browser.close();
}
