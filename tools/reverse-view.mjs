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
    viewport: { width: 1280, height: 720 },
  });
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const url = process.argv[2] || "http://127.0.0.1:5173/";
  // Use the development modules unchanged, with the three fields the instruments read.
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><body style="margin:0"><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);

  let initial;
  const night = process.argv.includes("--night");
  const setup = await page.evaluateHandle(async (night) => {
    const { load } = await import("/core/network.ts");
    const { vehicle, cars } = await import("/core/vehicle.ts");
    const { hoyaBay, offset } = await import("/core/parking.ts");
    const { View } = await import("/apps/web/view.ts");
    const { settings } = await import("/apps/web/state.ts");
    const net = await load();
    await net.loadSurface();
    const bay = hoyaBay(net),
      car = vehicle(0, net.point(bay.edge, bay.t, true));
    const view = new View(net, {
      ...settings,
      quality: 2,
      hour: night ? 23 : 12,
    });
    const centre = offset(
      bay.center,
      (cars[0].staticFront - 0.5) * cars[0].base - 0.48,
      0,
    );
    await view.world.update(car);
    view.edge = bay.edge;
    view.mode = 1;
    return { view, car, centre };
  }, night);
  for (const [name, mode, look, tilt, seat, back, gear] of [
    ["front", 1, 0, 0, 0, 0, 1],
    ["left", 1, -0.92, 0, 0, 0, 1],
    ["right", 1, 0.92, 0, 0, 0, 1],
    ["passenger", 4, 0, 0, 0, 0, -1],
    ["reverse", 1, 0, 0, 0, 0, -1],
    ["gear", 1, 0.28, -0.48, 0, 0, -1],
    ["low", 1, 0, 0, -12, 16, 1],
    ["high", 1, 0, 0, 15, -9, 1],
    ["off", 1, 0, 0, 0, 0, -1],
    ["exterior", 0, 0, 0, 0, 0, -1],
    ["reset", 1, 0, 0, 0, 0, 1],
  ]) {
    const state = await setup.evaluate(
      async (
        { view, car, centre },
        { name, mode, look, tilt, seat, back, gear, night },
      ) => {
        view.s.seat = seat;
        view.s.seatBack = back;
        view.s.parkingAid = name !== "off";
        view.mode = mode;
        view.look = look;
        view.tilt = tilt;
        car.gear = gear;
        if (name === "reverse") Object.assign(car, centre);
        for (let i = 0; i < 5; i++) {
          view.render(car, [], (view.time || 0) + 0.14, night);
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        // Instrument lettering uses logical units. The backing canvas
        // doubles both dimensions in medium and high quality.
        const panel = view.panel.image;
        const scale = panel.width / 512;
        const width = 152 * scale;
        const pixels = panel
          .getContext("2d")
          .getImageData(180 * scale, 65 * scale, width, 45 * scale).data;
        let extent = 0;
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i] > 165 && pixels[i + 1] > 105 && pixels[i + 2] < 100)
            extent = Math.max(extent, ((i / 4) % width) / scale + 180);
        return {
          scan: view.scan?.nearest ?? -1,
          video: view.reverse.screen.visible,
          nav: view.reverse.navigation.visible,
          extent,
          version: view.panel.version,
          lamps: view.reverseLamp.intensity,
        };
      },
      { name, mode, look, tilt, seat, back, gear, night },
    );
    console.log(name, state);
    if (mode === 1 || mode === 4) {
      assert.equal(state.video, gear < 0 && name !== "off");
      assert.equal(state.nav, !state.video);
      if (name === "reverse") assert.ok(Math.abs(state.scan - 1.385) < 0.005);
    }
    if (gear < 0) assert.ok(state.lamps > 4);
    if (name === "front") initial = state;
    if (name === "reverse") {
      assert.ok(state.extent > 256 && initial.extent > state.extent + 5);
      assert.ok(state.version > initial.version);
    }
    if (name === "reset")
      assert.ok(Math.abs(state.extent - initial.extent) <= 1);
    await page.screenshot({
      path: ".cache/seat-" + (night ? "night-" : "") + name + ".png",
    });
  }
  await setup.evaluate(({ view }) => view.destroy());
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
