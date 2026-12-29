// With npm run dev active. Run node --import tsx tools/coach-turn.mjs [--day] [--medium|--low].
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Bus, busPaths } from "../core/transit.ts";
import { angle } from "../core/network.ts";
const night = !process.argv.includes("--day");
const quality = process.argv.includes("--low")
  ? 0
  : process.argv.includes("--medium")
    ? 1
    : 2;
function drive() {
  const path = busPaths(net)[0];
  const bus = new Bus(path);
  const frames = [];
  for (let i = 0; i < 3000; i++) {
    const a = bus.actor,
      v = a.v,
      yaw = a.yaw;
    bus.tick(
      1 / 30,
      net,
      { x: 0, z: 0, yaw: 0 },
      0,
      [],
      [],
      () => false,
      night,
    );
    if (a.travel > 354) break;
    if (a.travel < 346 + 3 * frames.length) continue;
    assert.equal(a.edge, 222416);
    assert.ok(
      a.braking && v > a.v && Math.abs(angle(a.yaw - yaw)) * 30 > 0.04,
      JSON.stringify({ a, v, i }),
    );
    frames.push({
      actor: structuredClone(a),
      t: (i + 1) / 30,
      start: path.at(a.travel - 13),
    });
  }
  assert.equal(frames.length, 3);
  return frames;
}
const frames = drive();
const url = "http://127.0.0.1:5173/";
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 808 },
  });
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);
  const capture = await page.evaluateHandle(
    async (data) => (await import("/tools/check-coach.mjs")).inspect(data),
    { quality, night, frames },
  );
  const labels = frames.map(() => new Set());
  for (const eye of ["back", "left", "right", "front", "cab"])
    for (const k of [1, 0, 2]) {
      const row = await capture.evaluate((fn, args) => fn(args), [k, eye]);
      console.log(JSON.stringify(row));
      if (k === 1)
        await page.screenshot({
          path:
            ".cache/turn-" + quality + "-" + Number(night) + "-" + eye + ".jpg",
          quality: 95,
        });
      assert.ok(row.gap > 4);
      for (const id of Object.keys(row.group)) labels[k].add(Number(id));
      function check(id, min) {
        const r = row.group[id];
        assert.ok(r && r.n >= min, JSON.stringify({ eye, k, id, r }));
        return r;
      }
      if (eye === "cab" || eye === "back") {
        for (let id = 10; id <= 20; id++) {
          const r = check(id, id === 20 ? 85 : 24);
          assert.ok(
            r.red - r.before > 22 && r.red > r.green + 38 && r.over < 0.05,
            JSON.stringify({ eye, id, k, r }),
          );
        }
      }
      if (eye === "left" || eye === "right") {
        for (const id of eye === "left" ? [1, 3] : [2, 4]) {
          const r = check(id, 950);
          assert.ok(r.level > 3 && r.level < 77 && r.over < 0.01);
        }
      }
      if (eye === "front") {
        for (let id = 21; id <= 24; id++) {
          const r = check(id, 50);
          assert.ok(
            r.level > 85 && r.level < 241,
            JSON.stringify({ eye, id, k, r }),
          );
        }
      }
    }
  for (const set of labels) {
    for (let i = 1; i <= 4; i++) assert.ok(set.has(i));
    for (let i = 10; i <= 42; i++) assert.ok(set.has(i));
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
