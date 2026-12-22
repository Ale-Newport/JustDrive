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
  const venues = process.argv.includes("--venues");
  const ring = process.argv.includes("--ring");
  const park = process.argv.includes("--park");
  const surface = process.argv.includes("--surface");
  const rain = process.argv.includes("--rain");
  const setup = await page.evaluateHandle(
    async ({ high, rain }) => {
      const { load } = await import("/core/network.ts");
      const { vehicle } = await import("/core/vehicle.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const net = await load();
      await net.loadSurface();
      const view = new View(
        net,
        high ? { ...settings, quality: 2, weather: rain ? 2 : 0 } : settings,
      );
      view.mode = 2;
      return { net, view, vehicle };
    },
    { high: venues || park || surface || ring, rain },
  );
  const positions = ring
    ? [
        [209340, 0.26],
        [209341, 0.16],
        [209341, 0.45, -0.53],
        [56440, 0.3, 0, 0, 3],
        [56442, 0.5],
        [26570, 0.42],
        [-26569, 0.8, 0.82, 0, 4],
        [-26569, 0.83, 0.94],
        [42554, 0.17],
        [26579, 0.27],
        [165293, 0.5],
        [209341, 0.25, 0, 0, 3],
      ]
    : surface
      ? [76410, 201042, 184757, 125047, 173906, 191428, 90871, 20021].map(
          (i) => [i, 0.32, 0, -0.096],
        )
      : park
        ? [
            [20021, 0.42, 1.15, 0.05],
            [20021, 0.49, 0, 0, 2],
            [20021, 0.69, 0, 0, 2],
            [20021, 0.86, 0.46, 0.03],
            [20021, 0.91, 0, 0.03],
            [20022, 0.26, 1.25, 0],
            [20022, 0.29, 0, 0, 2],
            [165293, 0.5],
            [20021, 0.936, 0, -0.045],
          ]
        : venues
          ? [
              [211889, 0.12, 0.54, 0.07],
              [211889, 0.43, 1.22, 0.15],
              [211890, 0.08, 0.72, 0.12],
              [-211899, 0.24, -0.94, 0.2],
              [56545, 0.16, -0.66, 0.18],
              [56546, 0.46, -1.23, 0.21],
              [211889, 0.4, 0, 0, 1],
              [211890, 0.42, 0, 0, 1],
              [165293, 0.5],
              [211889, 0.15, 0.42, 0.07],
            ]
          : [
              [56746, 0.22],
              [56746, 0.5],
              [56746, 0.93],
              [21139, 0.5],
              [165293, 0.5],
              [20021, 0.23],
            ];
  for (const [edge, t, look = 0, tilt = 0, inspection = 0] of positions) {
    const data = await setup.evaluate(
      async (
        { net, view, vehicle },
        { edge, t, look, tilt, inspection, ring },
      ) => {
        const c = vehicle(0, net.point(edge, t, true));
        view.edge = edge;
        view.look = look;
        view.tilt = tilt;
        await view.world.update(c);
        for (let frame = 0; frame < 4; frame++) {
          view.render(c, [], 1 + frame * 0.1, net.way(edge)[8] < 0);
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        if (inspection === 4) {
          const x = 45677.6 - c.x,
            z = 11706.2 - c.z;
          view.cam.position.set(x + 4, 58, z + 37);
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 3) {
          const x = 45736.58 - c.x,
            z = 11663.48 - c.z;
          view.cam.position.set(x + 4, 65, z + 25);
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 2) {
          const x = -32,
            z = 4;
          view.cam.position.set(x + 55, 47, z + 24);
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection) {
          // Diagnostic overhead view of the same meshes. Not a driving camera.
          const stadium = edge === 211889;
          const x = (stadium ? 45136 : 45115) - c.x,
            z = (stadium ? 11595 : 11302) - c.z;
          view.cam.position.set(
            x + 92,
            stadium ? 187 : 94,
            z + (stadium ? 127 : 95),
          );
          view.cam.lookAt(x, 10, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        }
        const landmarks = view.world.root.children.filter(
          (o) =>
            o.name ===
            (ring
              ? "Hoya · Lomo San Lázaro"
              : [20021, 20022].includes(edge)
                ? "Parque Juan Pablo II"
                : "Ciudad Deportiva de Siete Palmas"),
        );
        return {
          pavement:
            net.contactPlane(c, edge, {
              staticFront: 0.59,
              base: 2.6,
              track: 1.55,
            }).patches?.[0]?.material ?? "asphalt",
          count: landmarks.length,
          triangles:
            (landmarks[0]?.geometry.attributes.position.count ?? 0) / 3,
          parked: ring
            ? view.world.parked.filter(
                (p) => Math.hypot(p.x - 45736.58, p.z - 11663.48) < 100,
              ).length
            : 0,
          blocked:
            view.world.blocked(c, 1.85, 4.4) ||
            (ring &&
              view.world.parked.some(
                (p) =>
                  Math.hypot(p.x - 45736.58, p.z - 11663.48) < 100 &&
                  view.world.blocked(p, 1.85, 4.4),
              )),
          road: net.way(edge)[1] || net.way(edge)[2],
          deck: net.roadHeight(c, edge),
          terrain: net.height(c.x, c.z),
          grade: net.grade(c, edge),
        };
      },
      { edge, t, look, tilt, inspection, ring },
    );
    await page.screenshot({
      path:
        (rain ? ".cache/rain-section-" : ".cache/section-") +
        edge +
        "-" +
        t +
        ".png",
    });
    console.log(edge, t, data);
    if (surface)
      assert.equal(
        data.pavement,
        {
          76410: "paving",
          201042: "cobbles",
          184757: "track",
          125047: "concrete",
          173906: "gravel",
          191428: "dirt",
          90871: "mud",
          20021: "asphalt",
        }[edge],
      );
    if (venues || park || ring) {
      assert.equal(data.count, edge === 165293 ? 0 : 1);
      if (data.count) assert.ok(data.triangles > (park ? 6500 : 15000));
      assert.equal(data.blocked, false);
    }
    if (edge === 165293) assert.ok(Math.abs(data.deck - 1351) < 6);
    if (edge === 56746 && t === 0.5) assert.ok(data.terrain > data.deck);
  }
  await setup.evaluate(({ view }) => view.destroy());
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
