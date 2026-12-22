import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 808 },
  });
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const url = "http://127.0.0.1:5173/";
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);
  const low = process.argv.includes("--low"),
    rain = process.argv.includes("--rain"),
    night = process.argv.includes("--night");
  const draw = await page.evaluateHandle(
    async ({ low, rain, night }) => {
      const { load } = await import("/core/network.ts");
      const { vehicle, cars } = await import("/core/vehicle.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const { upperParking } = await import("/apps/web/alferez-sur.ts");
      const { upperPoint } = await import("/core/alferez-sur.ts");
      const net = await load();
      await net.loadSurface();
      const view = new View(net, {
        ...settings,
        quality: low ? 0 : 2,
        weather: rain ? 2 : 0,
        water: rain ? 3 : 0,
        solarDate: "2026-12-21",
        hour: night ? 20 : 14,
      });
      const rows = upperParking(net);
      return async (edge, t, mode = 2, look = 0, tilt = 0, eye, target) => {
        const c = vehicle(0, net.point(edge, t, true));
        view.mode = mode;
        view.look = look;
        view.tilt = tilt;
        view.edge = edge;
        await view.world.update(c);
        for (let j = 0; j < 5; j++) {
          view.render(c, [], 2 + j * 0.075, night);
          await new Promise((r) => requestAnimationFrame(r));
        }
        if (eye) {
          const shift = ([x, h, z]) => [
            x - c.x,
            h - net.roadHeight(c, edge),
            z - c.z,
          ];
          view.cam.position.set(...shift(eye));
          view.cam.lookAt(...shift(target));
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        }
        const position = upperPoint(131);
        return {
          road: net.way(edge)[1],
          loaded: view.world.sectors.size,
          rows: rows.length,
          blocked: rows.filter((p) =>
            view.world.blocked(p, cars[p.index].width, cars[p.index].length),
          ).length,
          player: view.world.blocked(c, cars[0].width, cars[0].length),
          dist: +Math.hypot(position.x - c.x, position.z - c.z).toFixed(2),
        };
      };
    },
    { low, rain, night },
  );
  const shots = [
    ["rise", 20021, 0.743, 2, -1.49, 0.103],
    ["approach", 56429, 0.291, 0],
    ["cross", 56429, 0.365],
    ["south", 56430, 0.468, 0],
    ["inside", 56430, 0.468, 1],
    ["wall", 56430, 0.685, 2, 1.35, -0.056],
    ["house", 56431, 0.2, 2, 1.18, 0.124],
    ["school", 56431, 0.6, 0],
    ["park", -56432, 0.76, 0],
    ["walk", 56432, 0.65],
    ["turn", -56430, 0.32],
    ["stairs", 56431, 0.2, 2, 0, 0, [45920, 199, 11486], [45897, 198, 11508]],
    ["alley", 56431, 0.2, 2, 0, 0, [45921, 195, 11515], [45907, 199, 11513]],
    ["garden", 56431, 0.2, 2, 0, 0, [45852, 189, 11470], [45898, 194, 11494]],
    ["roof", 56431, 0.15, 2, 0, 0, [45934, 226, 11469], [45893, 194, 11510]],
    ["slope", 20021, 0.743, 2, 0, 0, [45839, 211, 11448], [45885, 188, 11478]],
  ];
  for (const [id, ...params] of shots) {
    const data = await draw.evaluate(
      async (draw, args) => draw(...args),
      params,
    );
    console.log(id, JSON.stringify(data));
    await page.screenshot({
      path:
        ".cache/upper-" +
        (low ? "low-" : "") +
        (rain ? "rain-" : "") +
        (night ? "night-" : "") +
        id +
        ".png",
    });
    assert.equal(data.loaded, low ? 9 : 25);
    assert.equal(data.rows, 49);
    assert.equal(data.blocked, 0);
    assert.equal(data.player, false);
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
