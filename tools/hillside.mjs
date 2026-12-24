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
      const { upperPoint, upperWalk, upperRoad, upperCrossings } =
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
        const junction = meet === "flick";
        if (junction) {
          const { haraldLane } = await import("/core/harald-lanes.ts");
          // Two stop lines and a turning van, kept on the production arcs.
          for (const [slot, entry, exit, d] of [
            [5, 56433, -56534, 24],
            [2, 56534, -56433, 18.3],
            [6, 56534, 56434, 7.5],
          ]) {
            const lane = haraldLane(net, entry, exit);
            const first = lane.edges[0];
            const index = d > first.length ? 1 : 0;
            const leg = lane.edges[index];
            lane.index = index;
            const t = (index ? d - first.length : d) / leg.length;
            traffic.agents.push({
              ...leg.position(t),
              edge: leg.edge,
              lane,
              slot,
              t,
              v: 0,
              indicator: Math.sign(exit),
              next: exit,
              target: 0.8,
              braking: slot !== 5,
              wait: 0,
              done: false,
            });
          }
          for (const e of [56433, -56434, 56534])
            for (const out of net.choices(e)) {
              for (const leg of haraldLane(net, e, out).edges)
                for (let k = 0; k <= 60; k++) {
                  const p = leg.position(k / 60);
                  if (view.world.blocked(p, cars[10].width, cars[10].length))
                    throw Error("La furgoneta entra en un edificio");
                }
            }
        }
        if (meet === true) {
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
          if (meet === true && j === 2) {
            van = view.actors[5];
            traffic.agents[0].x += 390;
            traffic.populate(c);
          }
          if (meet === true) traffic.tick(1 / 30, 2 + j / 30, c, edge);
          view.render(
            c,
            traffic.participants,
            clock + j * 0.075,
            night || rain,
          );
          if (
            meet === true &&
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
          const edgeWalk = edge === 56533 || edge === -56435 ? edge : 56432;
          const node = net.to(edgeWalk);
          const { flickWalk, flickPerson } = await import("/core/harald.ts");
          const walk = flickWalk(net.controls.get(node)[1]);
          const time = clock + 0.45;
          const ref = walk
            ? flickPerson(walk, node, time)
            : upperWalk(node, time);
          const group = view.world
            .pedestrians(time, c)
            .filter((p) => Math.hypot(p.x - ref.x, p.z - ref.z) < 0.01);
          if (
            (!walk && net.controls.get(node)[1] !== upperRoad.node) ||
            group.length !== 1 ||
            group[0].walking !== (walk ? true : clock >= 34)
          )
            throw Error(
              "La escena del paso de Alférez no coincide con su fase",
            );
        }
        const crossing =
          typeof eye === "number" ? upperCrossings[eye] : undefined;
        let contrast;
        if (crossing) {
          const { x, z } = upperPoint(crossing.u);
          const y = net.height(x, z);
          eye = [x, y + 10, z + 0.47];
          target = [x, y, z];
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
          const { grade, bank } = net.contactPlane(c, edge, cars[c.index]);
          view.world.reflection?.render(
            view.renderer,
            view.scene,
            view.root,
            view.cam,
            clock + 0.45,
            Math.cos(c.yaw),
            Math.sin(c.yaw),
            grade,
            undefined,
            bank,
          );
          view.renderer.render(view.scene, view.cam);
          if (crossing && !night) {
            // Compare each painted centre with the two neighbouring gaps in
            // the actual WebGL frame. Use a short median to tolerate wear.
            const { u, stripes } = crossing;
            const source = view.renderer.domElement;
            const { width, height } = source;
            const sheet = new OffscreenCanvas(width, height);
            const ctx = sheet.getContext("2d");
            ctx.drawImage(source, 0, 0);
            const data = ctx.getImageData(0, 0, width, height).data;
            const sample = (q) => {
              const { x, z, yaw } = upperPoint(u, q);
              const row = [];
              for (let i = -8; i <= 8; i++) {
                const X = x + 0.1 * i * Math.cos(yaw),
                  Z = z + 0.1 * i * Math.sin(yaw);
                const p = view.cam.position
                  .clone()
                  .set(...shift([X, net.height(X, Z), Z]))
                  .project(view.cam);
                const j =
                  4 *
                  (Math.floor(((p.x + 1) * width) / 2) +
                    width * Math.floor(((1 - p.y) * height) / 2));
                row.push((data[j] + data[j + 1] + data[j + 2]) / 3);
              }
              return row.sort((a, b) => a - b)[8];
            };
            contrast = stripes.map(([q], i) => {
              const gaps = [];
              if (i) gaps.push(sample((q + stripes[i - 1][0]) / 2));
              if (i + 1 < stripes.length)
                gaps.push(sample((q + stripes[i + 1][0]) / 2));
              return Math.round(sample(q) - Math.max(...gaps));
            });
          }
        }
        const position = upperPoint(131);
        return {
          contrast,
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
  const flick = process.argv.includes("--harald");
  const shots = flick
    ? [
        [
          "plan",
          56433,
          0.42,
          2,
          0,
          0,
          [45906, 247, 11604],
          [45906, 194, 11603],
        ],
        ["north", 56433, 0.14, 0],
        ["main", 56433, 0.64],
        ["south", -56435, 0.77, 0],
        ["island", -56434, 0.26, 2, 0.56, -0.1],
        ["east", 56533, 0.257, 0],
        ["cab", 56533, 0.257, 1],
        ["residence", -56434, 0.21, 2, 0.48, 0.12],
        ["slip", -56434, 0.45, 2, 1.08, -0.095],
        ["stop", 56534, 0.15, 2, 0.14, -0.095],
        ["walk-east", 56533, 0.57, 2, 0, 0, null, null, false, 24],
        ["walk-south", -56435, 0.64, 2, 0, 0, null, null, false, 36],
        ["traffic", -56434, 0.258, 2, 0.61, 0.05, null, null, "flick"],
        [
          "queue",
          -56434,
          0.25,
          2,
          0,
          0,
          [45922.4, 204.4, 11616],
          [45907, 194, 11602],
          "flick",
        ],
        [
          "courtyard",
          56433,
          0.15,
          2,
          0,
          0,
          [45931, 207, 11625],
          [45903, 194, 11596],
        ],
      ]
    : [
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
        ["zebra-north", 56429, 0.365, 2, 0, 0, 0],
        ["zebra", 56432, 0.65, 2, 0, 0, 1],
        ["walk", 56432, 0.65],
        ["waiting", -56433, 0.39, 2, 0.14, 0, null, null, false, 31],
        ["walking", -56433, 0.39, 2, 0.14, 0, null, null, false, 37],
        ["turn", -56430, 0.32],
        [
          "stairs",
          56431,
          0.2,
          2,
          0,
          0,
          [45920, 199, 11486],
          [45897, 198, 11508],
        ],
        [
          "alley",
          56431,
          0.2,
          2,
          0,
          0,
          [45921, 195, 11515],
          [45907, 199, 11513],
        ],
        [
          "garden",
          56431,
          0.2,
          2,
          0,
          0,
          [45852, 189, 11470],
          [45898, 194, 11494],
        ],
        [
          "roof",
          56431,
          0.15,
          2,
          0,
          0,
          [45934, 226, 11469],
          [45893, 194, 11510],
        ],
        [
          "slope",
          20021,
          0.743,
          2,
          0,
          0,
          [45839, 211, 11448],
          [45885, 188, 11478],
        ],
      ];
  for (const [id, ...params] of shots) {
    if (process.argv.includes("--hoya") && !id.startsWith("hoya-")) continue;
    if (process.argv.includes("--zebra") && !id.startsWith("zebra")) continue;
    if (process.argv.includes("--queue") && id !== "queue") continue;
    const data = await draw.evaluate(
      async (draw, args) => draw(...args),
      params,
    );
    console.log(id, JSON.stringify(data));
    await page.screenshot({
      path:
        (flick ? ".cache/flick-" : ".cache/upper-") +
        (low ? "low-" : "") +
        (rain ? "rain-" : "") +
        (night ? "night-" : "") +
        id +
        ".png",
    });
    assert.equal(
      data.visible,
      ["traffic", "queue"].includes(id) ? 3 : id.endsWith("-van") ? 1 : 0,
    );
    if (id.startsWith("zebra") && !night) {
      assert.equal(data.contrast.length, id === "zebra" ? 11 : 8);
      assert.ok(data.contrast.every((x) => x > 20));
    }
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
