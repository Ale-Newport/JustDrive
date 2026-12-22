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
      const { upperParking } = await import("/apps/web/alferez-sur.ts");
      const { upperPoint, upperWalk, upperRoad } =
        await import("/core/alferez-sur.ts");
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
      const rows = upperParking(net);
      return async (
        edge,
        t,
        mode = 2,
        look = 0,
        tilt = 0,
        eye,
        target,
        meet = false,
        clock = 2,
      ) => {
        const c = vehicle(0, net.point(edge, t, true));
        view.mode = mode;
        view.look = look;
        view.tilt = tilt;
        view.edge = edge;
        await view.world.update(c);
        const traffic = new Traffic(net, 0, 736, rain);
        if (meet) {
          const add = (edge, t, slot) =>
            traffic.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              slot,
              v: 6,
              next: 0,
              target: 0.85,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          add(edge, t - 16 / net.len(edge), 0);
          add(-edge, 1 - t - 10.6 / net.len(edge), 5);
        }
        let van;
        for (let j = 0; j < 7; j++) {
          if (meet && j === 2) {
            van = view.actors[5];
            traffic.agents[0].x += 390;
            traffic.populate(c);
          }
          if (meet) traffic.tick(1 / 30, 2 + j / 30, c, edge);
          view.render(
            c,
            traffic.participants,
            clock + j * 0.075,
            night || rain,
          );
          if (
            meet &&
            j >= 2 &&
            (!van ||
              van !== view.actors[5] ||
              !van.visible ||
              view.actors[0].visible)
          )
            throw Error(
              "El coche que sale de la escena cambió el modelo de la furgoneta",
            );
          await new Promise((r) => requestAnimationFrame(r));
        }
        if (clock > 2) {
          const node = net.to(56432);
          const time = clock + 0.45;
          const ref = upperWalk(node, time);
          const group = view.world
            .pedestrians(time, c)
            .filter((p) => Math.hypot(p.x - ref.x, p.z - ref.z) < 0.01);
          if (
            net.controls.get(node)[1] !== upperRoad.node ||
            group.length !== 1 ||
            group[0].walking !== clock >= 34
          )
            throw Error(
              "La escena del paso de Alférez no coincide con su fase",
            );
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
        const position = upperPoint(131);
        return {
          road: net.way(edge)[1],
          visible: view.actors.filter((a) => a.visible).length,
          loaded: view.world.sectors.size,
          rows: rows.length,
          blocked: rows.filter((p) =>
            view.world.blocked(p, cars[p.index].width, cars[p.index].length),
          ).length,
          player: view.world.blocked(c, cars[0].width, cars[0].length),
          dist: +Math.hypot(position.x - c.x, position.z - c.z).toFixed(2),
        };
      };
    },
    { low, rain, night },
  );
  const shots = [
    ["hoya-van", 20021, 0.355, 2, 0, 0, null, null, true],
    ["upper-van", 56430, 0.468, 2, 0, 0, null, null, true],
    ["hoya-hood", 20021, 0.355, 0, 0.68, 0.05],
    ["rise", 20021, 0.743, 2, -1.49, 0.103],
    ["approach", 56429, 0.291, 0],
    ["cross", 56429, 0.365],
    ["south", 56430, 0.468, 0],
    ["inside", 56430, 0.468, 1],
    ["wall", 56430, 0.685, 2, 1.35, -0.056],
    ["house", 56431, 0.2, 2, 1.18, 0.124],
    ["school", 56431, 0.6, 0],
    ["park", -56432, 0.76, 0],
    ["walk", 56432, 0.65],
    ["waiting", -56433, 0.39, 2, 0.14, 0, null, null, false, 31],
    ["walking", -56433, 0.39, 2, 0.14, 0, null, null, false, 37],
    ["turn", -56430, 0.32],
    ["stairs", 56431, 0.2, 2, 0, 0, [45920, 199, 11486], [45897, 198, 11508]],
    ["alley", 56431, 0.2, 2, 0, 0, [45921, 195, 11515], [45907, 199, 11513]],
    ["garden", 56431, 0.2, 2, 0, 0, [45852, 189, 11470], [45898, 194, 11494]],
    ["roof", 56431, 0.15, 2, 0, 0, [45934, 226, 11469], [45893, 194, 11510]],
    ["slope", 20021, 0.743, 2, 0, 0, [45839, 211, 11448], [45885, 188, 11478]],
  ];
  for (const [id, ...params] of shots) {
    const data = await draw.evaluate(
      async (draw, args) => draw(...args),
      params,
    );
    console.log(id, JSON.stringify(data));
    await page.screenshot({
      path:
        ".cache/upper-" +
        (low ? "low-" : "") +
        (rain ? "rain-" : "") +
        (night ? "night-" : "") +
        id +
        ".png",
    });
    assert.equal(data.visible, id.endsWith("-van") ? 1 : 0);
    assert.equal(data.loaded, low ? 9 : 25);
    assert.equal(data.rows, 49);
    assert.equal(data.blocked, 0);
    assert.equal(data.player, false);
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
