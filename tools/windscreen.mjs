import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";

// Compare the same parked scene with and without water on the glass.
// No masks in the shader. Rain in the street and cabin occluders stay put.
const folder = process.argv[2] || ".cache/parabrisas";
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
});
try {
  for (const [quality, night] of [
    [2, false],
    [0, false],
    [2, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(-500));
    });
    const url = "http://127.0.0.1:5173/";
    await page.route(url, (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
      }),
    );
    await page.goto(url);
    const result = await page.evaluate(
      async ({ quality, night }) => {
        const { load } = await import("/core/network.ts");
        const { cars, vehicle, advance } = await import("/core/vehicle.ts");
        const { settings } = await import("/apps/web/state.ts");
        const { View } = await import("/apps/web/view.ts");
        const { homeSite } = await import("/core/home.ts");
        const { at } = await import("/core/light-frame.ts");
        const net = await load();
        await net.loadSurface();
        const car = vehicle(0, at(12, 1.56, homeSite));
        car.yaw = homeSite.yaw;
        const view = new View(
          net,
          {
            ...settings,
            quality,
            car: 0,
            weather: 2,
            water: 3,
            mirrorHud: 0,
            solarDate: "2026-07-12",
            hour: night ? 22 : 14,
            minute: 12,
          },
          car,
        );
        view.mode = 1;
        view.edge = net.nearest(car, 8).edge;
        view.wiping = false;
        await view.world.update(car);
        advance(
          car,
          { gas: 0, steer: 0, brake: 1, hand: false, clutch: 1 },
          net.contactPlane(car, view.edge, cars[0]),
          true,
        );
        const canvas = view.renderer.domElement,
          w = canvas.width,
          h = canvas.height;
        const ctx = new OffscreenCanvas(w, h).getContext("2d", {
          willReadFrequently: true,
        });
        const render = (t) => view.render(car, [], t, true, { x: 1, z: 0 });
        const images = {};
        const shots = {};
        const read = (name) => {
          ctx.drawImage(canvas, 0, 0);
          images[name] = canvas.toDataURL("image/jpeg", 0.97).split(",")[1];
          shots[name] = ctx.getImageData(0, 0, w, h).data;
        };
        for (let i = 0; i < 8; i++) render(i / 30);
        render(1.7);
        render(1.7);
        read("wet");
        const { sweep } = view;
        sweep.soak = sweep.leftSoak = sweep.rightSoak = 0;
        render(1.7);
        read("dry");
        sweep.soak = sweep.leftSoak = sweep.rightSoak = 1;
        view.wiping = true;
        render(1.7);
        render(2.15);
        read("wipe");
        sweep.soak = sweep.leftSoak = sweep.rightSoak = 0;
        render(2.15);
        read("blade");
        function coverage(x, y, dx, dy, a = "wet", b = "dry") {
          let total = 0,
            n = 0;
          for (let j = Math.floor(h * y); j < h * (y + dy); j++)
            for (let i = Math.floor(w * x); i < w * (x + dx); i++) {
              const k = 4 * (j * w + i);
              if (Math.abs(shots[a][k + 1] - shots[b][k + 1]) > 5) n++;
              total++;
            }
          return +((100 * n) / total).toFixed(3);
        }
        const rows = Array.from({ length: 10 }, (_, i) =>
          coverage(0.3, 0.035 + i * 0.04, 0.29, 0.04),
        );
        // Sample both unswept corners separately from the strip above
        // the driver. Stay inside the glass, clear of the mirror stem.
        const corners = [
          [0.205, 0.069],
          [0.83, 0.07],
        ].map(([x, y]) => coverage(x, y, 0.096, 0.065));
        const dash = coverage(0.41, 0.78, 0.2, 0.1);
        const mirror = coverage(0.64, 0.18, 0.132, 0.029);
        const roof = coverage(0.3, 0.002, 0.27, 0.024);
        const swept = coverage(0.4, 0.315, 0.145, 0.105, "wipe", "blade");
        const before = coverage(0.4, 0.315, 0.145, 0.105);
        const unswept = coverage(0.3, 0.035, 0.29, 0.055, "wipe", "blade");
        view.destroy();
        return {
          images,
          counts: {
            w,
            h,
            rows,
            corners,
            dash,
            mirror,
            roof,
            before,
            swept,
            unswept,
          },
        };
      },
      { quality, night },
    );
    const id = quality ? (night ? "noche" : "alta") : "baja";
    for (const [stage, b64] of Object.entries(result.images))
      writeFileSync(
        folder + "/" + id + "-" + stage + ".jpg",
        Buffer.from(b64, "base64"),
      );
    console.log(id, result.counts, errors);
    assert.deepEqual(errors, []);
    const { rows, corners, roof, mirror, dash, swept, before, unswept } =
      result.counts;
    assert.ok(
      [...rows, ...corners].every((n) => n > 1 && n < 25),
      "Falta agua o se tapa la vista",
    );
    assert.ok(Math.max(roof, mirror, dash) < 0.1, "Gotas sobre el interior");
    assert.ok(
      before > 1 && swept < before * 0.15 && unswept > 1,
      "Barrido fuera de las escobillas",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
