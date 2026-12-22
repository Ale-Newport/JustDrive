import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 600 },
  });
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 750));
  });
  const url = process.argv[2] || "http://127.0.0.1:5173/";
  // Use the development modules unchanged, with the three fields the instruments read.
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>#view{display:block;width:100vw;height:100vh}</style><body style="margin:0"><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);
  const setup = await page.evaluateHandle(async () => {
    const { load } = await import("/core/network.ts");
    const { vehicle } = await import("/core/vehicle.ts");
    const { View } = await import("/apps/web/view.ts");
    const { settings } = await import("/apps/web/state.ts");
    const { DataUtils } =
      await import("/node_modules/three/build/three.module.js");
    const net = await load();
    await net.loadSurface();
    return { net, vehicle, View, settings, DataUtils };
  });
  for (const [quality, fogRange, edge, t] of [
    [2, 75, -20021, 0.86],
    [1, 40, 56556, 0.53],
    [1, 180, -20021, 0.86],
    [0, 120, -20021, 0.86],
  ]) {
    const scene = await setup.evaluateHandle(
      async (
        { net, vehicle, View, settings, DataUtils },
        { quality, fogRange, edge, t },
      ) => {
        const c = vehicle(0, net.point(edge, t, true));
        const view = new View(
          net,
          {
            ...settings,
            quality,
            fogRange,
            weather: 3,
            hour: 22,
            minute: 0,
            solarRate: 0,
          },
          c,
        );
        view.edge = edge;
        view.mode = 2;
        await view.world.update(c);
        return { c, view, DataUtils };
      },
      { quality, fogRange, edge, t },
    );
    const means = {};
    for (const mode of ["off", "dipped", "main", "fog", "cabin", "rear"]) {
      if (!quality && mode !== "main") continue;
      const result = await scene.evaluate(
        async ({ c, view, DataUtils }, mode) => {
          view.high = mode === "main" || mode === "cabin" || mode === "rear";
          view.fogLights = mode === "fog";
          view.mode = mode === "cabin" ? 1 : mode === "rear" ? 6 : 2;
          for (let j = 0; j < 3; j++) {
            view.render(c, [], 1.2 + j * 0.05, mode !== "off");
            await new Promise((resolve) => requestAnimationFrame(resolve));
          }
          const buf = view.lighting?.ao;
          let sum = 0,
            peak = 0,
            lit = 0,
            near = 0,
            pool = 0;
          if (buf) {
            const pixels = new Uint16Array(buf.width * buf.height * 4);
            view.renderer.readRenderTargetPixels(
              buf,
              0,
              0,
              buf.width,
              buf.height,
              pixels,
            );
            for (let i = 0; i < pixels.length; i += 4) {
              const value = DataUtils.fromHalfFloat(pixels[i + 2]);
              pool += DataUtils.fromHalfFloat(pixels[i + 3]);
              sum += value;
              peak = Math.max(peak, value);
              if (value > 0) {
                lit++;
                if (DataUtils.fromHalfFloat(pixels[i + 1]) < 1.1) near++;
              }
            }
          }
          return {
            mean: buf ? sum / (buf.width * buf.height) : 0,
            peak,
            lit,
            near,
            pool,
            range: view.scene.fog.far,
          };
        },
        mode,
      );
      console.log(quality, fogRange, mode, result);
      assert.deepEqual(issues, []);
      assert.equal(result.range, fogRange);
      assert.ok(Number.isFinite(result.peak));
      assert.equal(result.near, 0);
      if (quality && edge === -20021 && mode === "off")
        assert.ok(Number.isFinite(result.pool) && result.pool > 0);
      means[mode] = result.mean;
      await page.screenshot({
        path: ".cache/mist-" + fogRange + "-" + mode + ".png",
      });
    }
    if (quality) {
      assert.equal(means.off, 0);
      assert.ok(means.main > means.dipped && means.dipped > 0);
      assert.ok(means.fog > means.dipped);
      assert.ok(means.cabin > 0);
      assert.equal(means.rear, 0);
    } else assert.equal(means.main, 0);
    await scene.evaluate(({ view }) => view.destroy());
  }
} finally {
  await browser.close();
}
