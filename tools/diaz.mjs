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
      const { Traffic } = await import("/core/traffic.ts");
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
      return async (
        edge,
        t,
        mode = 2,
        eye,
        target,
        crowd = false,
        look = 0,
      ) => {
        const c = vehicle(0, net.point(edge, t, true));
        view.mode = mode;
        view.look = look;
        view.edge = edge;
        await view.world.update(c);
        const traffic = new Traffic(net, 0, 736, rain);
        if (crowd)
          for (const [slot, i, f] of [
            [5, 56483, 0.43],
            [1, 228517, 0.24],
            [3, 228512, 0.23],
            [2, 228506, 0.54],
            [4, 209522, 0.3],
          ]) {
            const p = net.point(i, f, true);
            traffic.agents.push({
              ...p,
              edge: i,
              t: f,
              slot,
              v: 0,
              indicator: 0,
              next: 0,
              target: 0.8,
              braking: slot === 4,
              wait: 0,
              done: false,
            });
          }
        let count = 0;
        for (const [i, lane] of net.diaz) {
          for (let j = 0; j <= 32; j++) {
            const p = lane.position(j / 32);
            assertClear(p, i);
            count++;
          }
        }
        function assertClear(p, i) {
          if (view.world.blocked(p, cars[10].width, cars[10].length))
            throw new Error("Edificio en la curva " + i);
        }
        for (let i = 0; i < 6; i++) {
          view.render(c, traffic.participants, 2 + i * 0.075, night || rain);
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
        return {
          height: net.roadHeight(c, edge),
          checked: count,
          loaded: view.world.sectors.size,
          visible: view.actors.filter((a) => a.visible).length,
        };
      };
    },
    { low, rain, night },
  );
  const shots = [
    ["plan", 228517, 0.44, 2, [46405, 240, 11667.1], [46405, 149, 11667], true],
    ["ramp", 209521, 0.51, 2, [46375, 169, 11730], [46404, 151, 11680], true],
    ["west", 64197, 0.67, 2, null, null, true],
    ["north", 211563, 0.03, 2, null, null, true],
    ["east", 229151, 0.41, 2, null, null, true],
    ["cab", 228517, 0.32, 1],
    ["ring", 228515, 0.13, 2, null, null, false, -0.37],
    ["exit", 229178, 0.25, 2],
    ["below", 208466, 0.51, 1],
    ["return", 208423, 0.63, 2],
  ];
  for (const [id, ...params] of shots) {
    const data = await draw.evaluate(
      async (draw, args) => draw(...args),
      params,
    );
    console.log(id, JSON.stringify(data));
    await page.screenshot({
      path:
        ".cache/diaz-" +
        (low ? "low-" : "") +
        (rain ? "rain-" : "") +
        (night ? "night-" : "") +
        id +
        ".png",
    });
    assert.equal(data.loaded, low ? 9 : 25);
    assert.equal(data.checked, 49 * 33);
    assert.equal(data.visible, params[5] ? 5 : 0);
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
