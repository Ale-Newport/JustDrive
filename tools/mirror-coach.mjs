// Start Vite, then node tools/mirror-coach.mjs [--night] [--medium].
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const night = process.argv.includes("--night");
const quality = process.argv.includes("--medium") ? 1 : 2;
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  for (const line of [24, 26]) {
    const issues = [];
    const page = await browser.newPage({
      viewport:
        quality === 1
          ? { width: 1280, height: 720 }
          : { width: 1920, height: 1080 },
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
      async ({ quality, night, line }) => {
        const { load } = await import("/core/network.ts");
        const { vehicle } = await import("/core/vehicle.ts");
        const { View } = await import("/apps/web/view.ts");
        const { settings } = await import("/apps/web/state.ts");
        const { screenPane } = await import("/core/mirrors.ts");
        const { Bus, paradaPaths, avenuePaths } =
          await import("/core/transit.ts");
        const net = await load();
        await net.loadSurface();
        const path = (line === 24 ? paradaPaths(net) : avenuePaths(net))[0];
        const station = path.stops[0].station - 3;
        const a = new Bus(path, station).actor;
        const start = path.at(station + 13);
        const car = vehicle(
          0,
          net.point(start.edge, net.project(start, start.edge).t, true),
        );
        const view = new View(
          net,
          {
            ...settings,
            quality,
            car: 0,
            weather: night ? 2 : 0,
            water: night ? 3 : 0,
            solarDate: "2026-07-12",
            hour: night ? 22 : 7,
            minute: night ? 35 : 24,
            mirrorHud: 1,
          },
          car,
        );
        view.edge = start.edge;
        view.mode = 1;
        view.wiping = night;
        await view.world.update(car);
        const draw = () => {
          view.lastMirror = -1;
          view.render(car, [a], 11.32, true, { x: 0, z: 0 });
        };
        draw();
        const g = view.buses.get(a.bus);
        const canvas = view.renderer.domElement,
          w = canvas.width,
          h = canvas.height;
        const pane = screenPane(1, w / h);
        const x = Math.ceil((pane.x - pane.w * 0.5) * h),
          y = Math.ceil((pane.y - pane.h * 0.5) * h);
        const W = Math.floor(pane.w * h),
          H = Math.floor(pane.h * h);
        const ctx = new OffscreenCanvas(W, H).getContext("2d", {
          willReadFrequently: true,
        });
        const read = () => {
          ctx.drawImage(canvas, x, y, W, H, 0, 0, W, H);
          return ctx.getImageData(0, 0, W, H).data;
        };
        // Freeze the pose, the rain and the reflected scene. Change exactly
        // one lamp circuit per comparison and read the actual displayed pane.
        const animate = g.animate.bind(g);
        let dark = false;
        g.animate = (...args) => {
          const result = animate(...args);
          if (dark) g.marker.emissiveIntensity = 0.04;
          return result;
        };
        draw();
        const base = read();
        dark = true;
        draw();
        const noMarkers = read();
        dark = false;
        a.indicator = -1;
        draw();
        const flashing = read();
        const jpeg = canvas.toDataURL("image/jpeg", 0.94);
        const film = view.mirrorFilms.get(1).value;
        const loadRight = film.x;
        film.x = 0;
        view.onScreen.render(view.renderer, [1]);
        const clear = read();
        const change = (on, off) => {
          let pixels = 0,
            peak = 0,
            total = 0;
          for (let j = 0; j < on.length; j += 4) {
            const d = on[j] - off[j];
            if (d > 8) {
              pixels++;
              total += d;
              peak = Math.max(peak, d);
            }
          }
          return { pixels, peak, total };
        };
        let drops = 0;
        for (let i = 0; i < flashing.length; i += 4)
          if (Math.abs(flashing[i + 1] - clear[i + 1]) > 4) drops++;
        return {
          jpeg,
          edge: view.edge,
          ref: path.stops[0].ref,
          altitude: +view.solar.altitude.toFixed(2),
          markers: change(base, noMarkers),
          indicator: change(flashing, base),
          loadRight,
          drops,
          W,
          H,
        };
      },
      { quality, night, line },
    );
    await page.close();
    writeFileSync(
      `.cache/mirror-${line}-${quality}-${night ? "night" : "sun"}.jpg`,
      Buffer.from(jpeg.split(",")[1], "base64"),
    );
    console.log(JSON.stringify({ line, night, quality, ...sample }));
    assert.deepEqual(issues, []);
    assert.ok(sample.indicator.peak > 18 && sample.indicator.pixels >= 2);
    assert.ok(sample.markers.peak > 8 && sample.markers.pixels >= 4);
    assert.ok(
      night
        ? sample.drops > 10 && sample.loadRight > 0
        : !sample.drops && !sample.loadRight,
    );
  }
} finally {
  await browser.close();
}
