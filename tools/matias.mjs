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
      const { vehicle, cars, advance } = await import("/core/vehicle.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const { FreeCamera } = await import("/apps/web/free-camera.ts");
      const { atCourt, axis, matias, cycleLine, arenaCrossings, courtPoint } =
        await import("/core/matias.ts");
      const { OuterWalks } = await import("/core/cycling.ts");
      const net = await load();
      await net.loadSurface();
      const view = new View(net, {
        ...settings,
        quality: low ? 0 : 2,
        weather: rain ? 2 : 0,
        water: rain ? 3 : 0,
        solarDate: "2026-07-12",
        hour: night ? 22 : 14,
      });
      return async ([name, u, mode, eye, target, bikes = []]) => {
        const site = atCourt(u, axis(u) + 1.56),
          edge = net.nearest(site, 8).edge;
        const c = vehicle(0, { ...site, yaw: net.segment(edge).yaw });
        view.mode = mode;
        view.edge = edge;
        view.look = 0;
        view.free = undefined;
        await view.world.update(c);
        advance(
          c,
          { gas: 0, steer: 0, brake: 1, hand: false, clutch: 1 },
          net.contactPlane(c, edge, cars[0]),
          rain,
        );
        view.world.avenueWalkers = [];
        if (name.endsWith("Walk")) {
          const outer = new OuterWalks();
          for (const t of [0, 2.4, 3.5, name === "southWalk" ? 6.2 : 9.1])
            outer.update(t, c, [], [], [], true);
          if (!outer.person?.walking) throw new Error("Falta el peatón");
          view.world.avenueWalkers = [outer.person];
        }
        view.world.riders = bikes.map(([u, dir], id) => ({
          ...cycleLine(u, dir),
          u,
          dir,
          id,
          v: 4,
          crank: id,
          lean: 0,
          travel: 4,
        }));
        if (eye) {
          const point = ([u, q, h]) => {
            const p = atCourt(u, q);
            return { ...p, y: net.height(p.x, p.z) + h };
          };
          const p = point(eye),
            t = point(target);
          view.free = Object.assign(new FreeCamera(matias.yaw), {
            x: p.x - c.x,
            z: p.z - c.z,
            height: eye[2],
            yaw: Math.atan2(t.z - p.z, t.x - p.x),
            pitch: Math.atan2(t.y - p.y, Math.hypot(t.x - p.x, t.z - p.z)),
          });
        }
        for (let i = 0; i < 6; i++) {
          view.render(c, [], 2 + i / 30, night || rain);
          await new Promise((r) => requestAnimationFrame(r));
        }
        let contrast;
        const crossing =
          arenaCrossings[["south", "middle", "north"].indexOf(name)];
        if (crossing && !night) {
          view.renderer.render(view.scene, view.cam);
          const { stripes, lo, hi } = crossing;
          const source = view.renderer.domElement;
          const { width, height } = source;
          const ctx = new OffscreenCanvas(width, height).getContext("2d");
          ctx.drawImage(source, 0, 0);
          const { data } = ctx.getImageData(0, 0, width, height);
          const sample = (q) => {
            const row = [];
            for (let i = -7; i <= 7; i++) {
              const { x, z } = courtPoint(crossing, (lo + hi) / 2 + 0.1 * i, q);
              const p = view.cam.position
                .clone()
                .set(
                  x - c.x,
                  net.height(x, z) - net.roadHeight(c, edge),
                  z - c.z,
                )
                .project(view.cam);
              const X = Math.floor(((p.x + 1) * width) / 2),
                Y = Math.floor(((1 - p.y) * height) / 2);
              if (X < 0 || X >= width || Y < 0 || Y >= height)
                throw new Error("Paso fuera del encuadre");
              const j = 4 * (X + width * Y);
              row.push((data[j] + data[j + 1] + data[j + 2]) / 3);
            }
            return row.sort((a, b) => a - b)[7];
          };
          contrast = stripes.map(([q], i) => {
            const gaps = [];
            if (i) gaps.push(sample((q + stripes[i - 1][0]) * 0.5));
            if (i + 1 < stripes.length)
              gaps.push(sample((q + stripes[i + 1][0]) * 0.5));
            return Math.round(sample(q) - Math.max(...gaps));
          });
        }
        const path = view.world.bikePath;
        return {
          contrast,
          name,
          edge,
          way: net.way(edge)[0],
          blocked: view.world.blocked(c, cars[0].width, cars[0].length),
          sectors: view.world.sectors.size,
          walker: view.world.avenueWalkers.some((p) =>
            view.world.pedestrians(2, c).includes(p),
          ),
          bikes: view.world.cyclists.filter((b) => b.root.visible).length,
          triangles: path.geometry.getAttribute("position").count / 3,
        };
      };
    },
    { low, rain, night },
  );
  for (const shot of [
    ["south", 15, 2, [-0.84, 0, 10], [-0.64, 0, 0]],
    ["southWalk", 16, 2, [-10, -1.46, 1.58], [0, 0, 0.81]],
    [
      "northWalk",
      541,
      2,
      [551, -3.84, 1.58],
      [561.8, -5.7, 0.95],
      [[556.8, 1]],
    ],
    ["stadium", 20, 1],
    ["garden", 205, 2, [212, 3, 1.63], [241, 6, 1.38]],
    ["oval", 16, 2, [28, -0.38, 4], [38, 0.05, 0]],
    [
      "access",
      240,
      2,
      [243, 1, 2.4],
      [285, 5, 1.3],
      [
        [260, -1],
        [273, 1],
      ],
    ],
    [
      "split",
      265,
      2,
      [268, 0, 17],
      [283, 5, 0.1],
      [
        [280, 1],
        [292, -1],
      ],
    ],
    [
      "cycle",
      290,
      2,
      [283, 9, 1.55],
      [300, 6, 1.2],
      [
        [293, 1],
        [290, -1],
      ],
    ],
    [
      "approach",
      307,
      1,
      null,
      null,
      [
        [318, -1],
        [324, 1],
      ],
    ],
    [
      "arena",
      319,
      2,
      [324, -1.2, 1.65],
      [348, 7, 1.05],
      [
        [329, -1],
        [339, 1],
      ],
    ],
    ["middle", 319, 2, [335.7, 1.5, 10], [335.9, 1.5, 0]],
    ["hall", 349, 2, [362, 58, 9.25], [387, 68, 11]],
    ["terrace", 330, 2, [303, 47, 5], [336, 58, 8]],
    ["northbound", 389, 0],
    ["lane", 442, 2, [429, 1.7, 1.47], [474, 4, 0.5], [[445, -1]]],
    [
      "bend",
      525,
      1,
      null,
      null,
      [
        [537, 1],
        [546, -1],
      ],
    ],
    ["northPlaza", 531, 2, [582, 106, 14], [533, 67, 0]],
    ["north", 543, 2, [561.52, -6, 10], [561.72, -6, 0]],
    [
      "end",
      543,
      2,
      [548, -3, 1.67],
      [566, -5, 1.4],
      [
        [557, -1],
        [568, 1],
      ],
    ],
  ]) {
    if (process.argv.includes("--walk") && !shot[0].endsWith("Walk")) continue;
    if (
      process.argv.includes("--buildings") &&
      !["hall", "terrace", "northPlaza", "access", "lane"].includes(shot[0])
    )
      continue;
    if (
      process.argv.includes("--steps") &&
      !["south", "middle", "north"].includes(shot[0])
    )
      continue;
    const row = await draw.evaluate((fn, params) => fn(params), shot);
    console.log(JSON.stringify(row));
    await page.screenshot({
      path:
        ".cache/matias-" +
        (low ? "low-" : "") +
        (rain ? "rain-" : "") +
        (night ? "night-" : "") +
        row.name +
        ".png",
    });
    if (row.contrast) {
      assert.equal(row.contrast.length, 7);
      assert.ok(Math.min(...row.contrast) > 15);
    }
    assert.equal(row.walker, row.name.endsWith("Walk"));
    assert.equal(row.way, 822224350);
    assert.equal(row.bikes, shot[5]?.length ?? 0);
    assert.equal(row.sectors, low ? 9 : 25);
    assert.equal(row.blocked, false);
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
