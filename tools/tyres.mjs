import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 840 },
  });
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 480));
  });
  const url = "http://127.0.0.1:5173/";
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);
  const mode = process.argv.includes("--rain")
    ? "rain"
    : process.argv.includes("--low")
      ? "low"
      : process.argv.includes("--night")
        ? "night"
        : "dry";
  const car = Number(process.argv[2]) || 0;
  const draw = await page.evaluateHandle(
    async ({ mode, car }) => {
      const { load } = await import("/core/network.ts");
      const { vehicle, cars, advance } = await import("/core/vehicle.ts");
      const { upperPoint } = await import("/core/alferez-sur.ts");
      const { station, lane } = await import("/core/fondos.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const { FreeCamera } = await import("/apps/web/free-camera.ts");
      const net = await load();
      await net.loadSurface();
      const spec = cars[car];
      const rain = mode === "rain",
        night = mode === "night";
      const view = new View(net, {
        ...settings,
        car,
        quality: mode === "low" ? 0 : 2,
        weather: rain ? 2 : 0,
        water: rain ? 2 : 0,
        hour: night ? 20 : 15,
        minute: 12,
        solarDate: "2026-12-21",
        fov: 42,
      });
      view.mode = 0;
      view.free = new FreeCamera(0);
      return async ([name, edge, n, eye, target]) => {
        const p =
          edge === 56430
            ? upperPoint(94, 1.6)
            : edge === 56546
              ? station(90, lane(90, 1))
              : net.point(edge, 0.23, true);
        const c = vehicle(car, p);
        c.gear = 1;
        for (let j = 0; j < n; j++) {
          const u = {
            steer: name === "lock" ? 0.78 : 0,
            direct: true,
            brake: j < 120 ? 1 : j >= 360 ? 0.58 : 0,
            gas: j >= 120 && j < 360 ? 0.68 : 0,
            clutch: 0,
            hand: false,
          };
          advance(
            c,
            u,
            net.contactPlane(c, edge, spec),
            rain,
            true,
            false,
            undefined,
            rain ? 2 : 0,
          );
        }
        view.braking = n <= 120 || n > 360;
        view.edge = edge;
        await view.world.update(c);
        const point = ([x, y, z]) => {
          const s = Math.sin(c.yaw),
            d = Math.cos(c.yaw);
          const u = spec.base * (0.5 - spec.staticFront) - z;
          return { x: u * d - s * x, z: u * s + d * x, y };
        };
        const a = point(eye),
          b = point(target);
        Object.assign(view.free, {
          x: a.x,
          z: a.z,
          height: a.y,
          yaw: Math.atan2(b.z - a.z, b.x - a.x),
          pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)),
        });
        for (let k = 0; k < 8; k++) {
          view.render(c, [], n / 120, rain || night);
          await new Promise((r) => requestAnimationFrame(r));
        }
        const wheels = c.tyres.map((t, j) => {
          const pivot = view.model.getObjectByName("tyre" + j);
          const casing = pivot.getObjectByName("casing");
          return [
            t.load,
            casing.depth * 1000,
            t.angle,
            casing.material.map.offset.x,
            pivot.position.y * view.model.scale.y,
          ];
        });
        return {
          name,
          kmh: 3.6 * c.v,
          deg: (c.pitch * 180) / Math.PI,
          wheels,
          loaded: view.world.sectors.size,
        };
      };
    },
    { mode, car },
  );
  for (const setup of [
    ["lock", 20021, 120, [1.72, 0.39, -2.16], [0.8, 0.36, -1.3]],
    ["park", 20021, 120, [-4.7, 1.48, -5.15], [0, 0.69, 0]],
    ["climb", 56430, 315, [-4.8, 0.87, 4.7], [0, 0.63, 0]],
    ["brake", 56430, 399, [-1.95, 0.34, -1.62], [-0.8, 0.34, -1.3]],
    ["lateral", 56546, 398, [5.8, 0.78, 1.42], [0, 0.73, 0]],
    ["rear", 56546, 398, [1.87, 0.38, 1.92], [0.81, 0.31, 1.31]],
  ]) {
    const row = await draw.evaluate((fn, args) => fn(args), setup);
    assert.ok(row.loaded > 0);
    for (const [load, depth, angle, offset, height] of row.wheels) {
      assert.ok(
        load > 0 && depth > 0 && depth < 22 && height > 0.14 && height < 0.5,
      );
      assert.ok(Math.abs(offset * 2 * Math.PI + angle) < 1e-7);
    }
    console.log(JSON.stringify(row));
    await page.screenshot({
      path: ".cache/tyres-" + car + "-" + mode + "-" + row.name + ".png",
    });
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
