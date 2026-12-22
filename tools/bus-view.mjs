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
  const rain = process.argv.includes("--rain");
  const setup = await page.evaluateHandle(async (rain) => {
    const { load } = await import("/core/network.ts");
    const { vehicle } = await import("/core/vehicle.ts");
    const { Traffic } = await import("/core/traffic.ts");
    const { approach, venues } = await import("/core/venues.ts");
    const { View } = await import("/apps/web/view.ts");
    const { settings } = await import("/apps/web/state.ts");
    const net = await load();
    await net.loadSurface();
    const view = new View(net, {
      ...settings,
      quality: 2,
      weather: rain ? 2 : 0,
    });
    const start = approach(net, venues[6].name);
    const car = vehicle(0, net.point(start.edge, start.t, true));
    await view.world.update(car);
    const traffic = new Traffic(net, 2, 35);
    traffic.populate(car);
    const actors = [];
    for (let i = 0; i < 30 * 36; i++) {
      traffic.tick(1 / 30, i / 30, car, start.edge);
      if (i % 3 === 0) actors.push(structuredClone(traffic.service.actors));
    }
    return { view, net, vehicle, actors };
  }, rain);
  for (const [name, time, index, camera, edge = 30835, t = 0.45] of [
    ["arrival", 2, 0, [8, 1.55, -6, 1.36]],
    ["front", 8, 0, [9, 1.41, 4, 1.41]],
    ["tail", 9, 0, [-10, 1.4, -3.3, 1.55]],
    ["board", 8, 0, [8, 1.6, 4.4, 1.36, 3.8]],
    ["other", 12, 1, [-12, 2, -6, 1.3]],
    ["both", 12, 0, [14, 8, -11, 0]],
    ["merge", 18, 0, [11, 1.65, -4, 1.4]],
    ["road", 24, 0, [13, 1.5, -4, 1.33]],
    ["driver", 5, 0, null, 222416, 0.91],
    ["south", 10, 0, null, -30835, 0.74],
    ["layout", 14, 0, [15, 60, -10, 0, 18]],
    ["grounds", 18, 0, [52, 64, -45, 0, 10]],
    ["remote", 0, 0, null, 165293, 0.5],
    ["return", 7, 0, null, 222417, 0.35],
  ]) {
    const data = await setup.evaluate(
      async (
        { view, net, vehicle, actors },
        { time, index, camera, edge, t },
      ) => {
        const c = vehicle(0, net.point(edge, t, true)),
          list = edge === 165293 ? [] : actors[time * 10];
        const a = list[index];
        view.edge = edge;
        view.mode = 2;
        await view.world.update(c);
        for (let j = 0; j < 7; j++) {
          view.render(c, list, time + j * 0.023, false);
          await new Promise((r) => requestAnimationFrame(r));
        }
        if (camera) {
          const { offset } = await import("/core/parking.ts");
          const [u, h, q, y, w = 0] = camera;
          const eye = offset(a, u, q),
            at = offset(a, w, 0);
          const base = net.roadHeight(c, edge);
          view.cam.position.set(
            eye.x - c.x,
            h + net.roadHeight(eye, a.edge) - base,
            eye.z - c.z,
          );
          view.cam.lookAt(
            at.x - c.x,
            net.roadHeight(at, a.edge) + y - base,
            at.z - c.z,
          );
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        }
        let signs = 0,
          buses = 0,
          broken = 0;
        view.root.traverseVisible((o) => {
          if (o.name.startsWith("Parada ")) signs++;
          if (o.name.startsWith("Guagua 35")) buses++;
          if (!o.matrixWorld.elements.every(Number.isFinite)) broken++;
        });
        const parked = view.world.parked.filter(
          (p) => Math.hypot(p.x - c.x, p.z - c.z) < 130,
        );
        return {
          buses,
          signs,
          broken,
          blocked: parked.filter((p) => view.world.blocked(p, 1.98, 4.83))
            .length,
          parked: parked.length,
          doors: a?.doors,
          stop: a?.platform,
        };
      },
      { time, index, camera, edge, t },
    );
    await page.screenshot({
      path: ".cache/guagua-" + (rain ? "wet-" : "") + name + ".png",
    });
    console.log(name, JSON.stringify(data));
    assert.equal(data.broken + data.blocked, 0);
    assert.equal(data.buses, edge === 165293 ? 0 : 2);
    if (edge !== 165293) assert.ok(data.signs >= 2);
    if (name === "board") assert.equal(data.doors, 1);
  }
  await setup.evaluate(({ view }) => view.destroy());
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
