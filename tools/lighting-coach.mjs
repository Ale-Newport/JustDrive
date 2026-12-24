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

  const quality = Number(process.argv[2] ?? 0);
  const tag = process.argv[3] ?? "coach";
  await page.goto(url);
  const shot = await page.evaluateHandle(async (quality) => {
    const { load } = await import("/core/network.ts");
    const { vehicle, cars, advance } = await import("/core/vehicle.ts");
    const { hullDistance, bodyCenter } = await import("/core/contact.ts");
    const { View } = await import("/apps/web/view.ts");
    const { settings } = await import("/apps/web/state.ts");
    const { FreeCamera } = await import("/apps/web/free-camera.ts");
    const { mimosaAxis } = await import("/core/mimosa.ts");
    const { at } = await import("/core/light-frame.ts");
    const { Bus, busBody, busPaths } = await import("/core/transit.ts");
    const net = await load();
    await net.loadSurface();
    const view = new View(net, {
      ...settings,
      quality,
      weather: 2,
      water: 3,
      solarDate: "2026-07-12",
      hour: 22,
    });
    const path = busPaths(net)[0];
    const stop = path.stops.find((s) => s.ref === 454);
    const bus = new Bus(path, stop.station, 0);
    for (let i = 0; i < 60; i++)
      bus.tick(
        1 / 30,
        net,
        { x: 0, z: 0, yaw: 0 },
        0,
        [],
        [],
        () => false,
        true,
      );
    const actor = bus.actor;
    const W = 1360,
      H = 808;
    const canvas = Object.assign(document.createElement("canvas"), {
      width: W,
      height: H,
    });
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    return async ([u, cab, lights]) => {
      const edge = u > 44 ? 56860 : 56859;
      const pose =
        // Fixed reference pose from the original approach, independent of lane updates.
        u === 52
          ? {
              x: 45771.94533672891,
              z: 9951.378110975671,
              yaw: 2.24501589263199,
            }
          : at(u, 1.38, mimosaAxis);
      const car = vehicle(0, pose);
      const distance = hullDistance(
        bodyCenter(car, cars[0]),
        cars[0],
        actor,
        busBody,
      );
      view.mode = cab ? 1 : 2;
      view.edge = edge;
      view.look = 0;
      view.free = undefined;
      await view.world.update(car);
      advance(
        car,
        { gas: 0, steer: 0, brake: 1, hand: false, clutch: 1 },
        net.contactPlane(car, edge, cars[0]),
        true,
      );
      if (!cab) {
        const p = at(80, 1.3, mimosaAxis),
          q = at(64, 5.1, mimosaAxis);
        view.free = Object.assign(new FreeCamera(car.yaw), {
          x: p.x - car.x,
          z: p.z - car.z,
          height: 1.65,
          yaw: Math.atan2(q.z - p.z, q.x - p.x),
          pitch: Math.atan2(
            net.height(q.x, q.z) - net.height(p.x, p.z) - 0.2,
            Math.hypot(q.x - p.x, q.z - p.z),
          ),
        });
      }
      for (let j = 0; j < 6; j++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        view.render(car, [actor], 19 + j / 30, lights);
      }
      ctx.drawImage(view.renderer.domElement, 0, 0, W, H);
      const pixels = ctx.getImageData(0, 0, W, H).data;
      const model = view.buses.get(0).model;
      const read = (point) => {
        const p = model.localToWorld(point).project(view.cam);
        const x = Math.floor(((1 + p.x) * W) / 2),
          y = Math.floor(((1 - p.y) * H) / 2);
        if (x < 0 || x >= W || y < 0 || y >= H || Math.abs(p.z) > 1) return;
        const i = (y * W + x) * 4;
        return (
          (0.213 * pixels[i] + 0.715 * pixels[i + 1] + 0.072 * pixels[i + 2]) /
          255
        );
      };
      const sample = (point, n, m) => {
        const levels = [];
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            const p = point((i + 0.5) / n, (j + 0.5) / m),
              l = read(model.position.clone().set(...p));
            if (l !== undefined) levels.push(l);
          }
        levels.sort((a, b) => a - b);
        const round = (v) => Math.round(v * 1000) / 1000;
        return {
          count: levels.length,
          mean: round(levels.reduce((a, b) => a + b, 0) / levels.length),
          p90: round(levels[Math.floor(levels.length * 0.9)]),
          over: round(levels.filter((v) => v > 0.95).length / levels.length),
        };
      };
      // Only count the tagged wall quads once, even if a geometry is shared.
      let facade;
      if (u === 52 && !lights && !cab) {
        facade = { walls: 0, batches: 0, bytes: 0 };
        const seen = new Set();
        view.world.root.traverse((o) => {
          const p = o.geometry?.getAttribute("front");
          if (!p || seen.has(p)) return;
          seen.add(p);
          facade.batches++;
          facade.bytes += p.array.byteLength;
          for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) facade.walls++;
        });
        facade.walls /= 6;
      }
      return {
        facade,
        quality,
        u,
        cab,
        lights,
        distance,
        ref: actor.platform,
        side: sample(
          (x, y) => [-1.24, 0.24 + 0.61 * y, -4.8 + 9.6 * x],
          96,
          24,
        ),
        rear: sample(
          (x, y) => [-1.02 + 2.04 * x, 0.22 + 0.79 * y, 5.2],
          72,
          36,
        ),
        pane: sample((x, y) => [-1.04 + 2.08 * x, 1.2 + 1.23 * y, 5.2], 72, 36),
      };
    };
  }, quality);
  const records = [];
  for (const u of [52, 42, 26])
    for (const cab of [false, true])
      for (const lights of [false, true]) {
        const record = await shot.evaluate(
          (fn, args) => fn(args),
          [u, cab, lights],
        );
        records.push(record);
        console.log(JSON.stringify(record));
        if (record.facade)
          assert.ok(
            quality === 0
              ? record.facade.walls > 100 &&
                  Number.isInteger(record.facade.walls)
              : record.facade.bytes === 0,
          );
        assert.equal(record.ref, 454);
        assert.ok(record.distance > 3.7);
        if (u === 52 || lights)
          await page.screenshot({
            path:
              ".cache/" +
              tag +
              "-" +
              [quality, u, +cab, +lights].join("-") +
              ".jpg",
            quality: 94,
          });
      }
  for (let i = 0; i < records.length; i += 2) {
    const dark = records[i],
      lit = records[i + 1];
    const part = lit.cab ? "rear" : "side";
    const a = dark[part],
      b = lit[part];
    assert.ok(a.count > 2200 && a.count === b.count);
    assert.ok(
      b.mean > a.mean + 0.04 && b.p90 < 0.89 && b.over < 0.01,
      JSON.stringify(lit),
    );
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
