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
  const setup = await page.evaluateHandle(async () => {
    const { load } = await import("/core/network.ts");
    const { vehicle } = await import("/core/vehicle.ts");
    const { View } = await import("/apps/web/view.ts");
    const { settings } = await import("/apps/web/state.ts");
    const net = await load();
    await net.loadSurface();
    const view = new View(net, settings);
    view.mode = 2;
    return { net, view, vehicle };
  });
  for (const [edge, t] of [
    [56746, 0.22],
    [56746, 0.5],
    [56746, 0.93],
    [21139, 0.5],
    [165293, 0.5],
    [20021, 0.23],
  ]) {
    const data = await setup.evaluate(
      async ({ net, view, vehicle }, { edge, t }) => {
        const c = vehicle(0, net.point(edge, t, true));
        view.edge = edge;
        await view.world.update(c);
        for (let frame = 0; frame < 4; frame++) {
          view.render(c, [], 1 + frame * 0.1, true);
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        return {
          road: net.way(edge)[1] || net.way(edge)[2],
          deck: net.roadHeight(c, edge),
          terrain: net.height(c.x, c.z),
          grade: net.grade(c, edge),
        };
      },
      { edge, t },
    );
    await page.screenshot({
      path: ".cache/section-" + edge + "-" + t + ".png",
    });
    console.log(edge, t, data);
    if (edge === 165293) assert.ok(Math.abs(data.deck - 1351) < 6);
    if (edge === 56746 && t === 0.5) assert.ok(data.terrain > data.deck);
  }
  await setup.evaluate(({ view }) => view.destroy());
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
