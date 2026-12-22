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
  const central = process.argv.includes("--central");
  const low = process.argv.includes("--low"),
    rain = process.argv.includes("--rain"),
    night = process.argv.includes("--night");
  const draw = await page.evaluateHandle(
    async ({ low, rain, night, central }) => {
      const { load } = await import("/core/network.ts");
      const { vehicle, cars, advance } = await import("/core/vehicle.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const { FreeCamera } = await import("/apps/web/free-camera.ts");
      const {
        homeSite,
        southLane,
        homeStrokes,
        homeDrains,
        centralStrokes,
        centralBlue,
        centralDrains,
      } = await import("/core/home.ts");
      const {
        at,
        central: signal,
        signalMarks,
      } = await import("/core/lights.ts");
      const { paint } = await import("/core/surface.ts");
      const pointAt = (u, q) => at(u, q, central ? signal : homeSite);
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
      return async ([name, u, mode, eye, target]) => {
        const site = pointAt(u, central ? 1.56 : southLane(u)),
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
        if (eye) {
          const point = ([u, q, h]) => {
            const p = pointAt(u, q);
            return { ...p, y: net.height(p.x, p.z) + h };
          };
          const p = point(eye),
            t = point(target);
          view.free = Object.assign(new FreeCamera(homeSite.yaw), {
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
        let coverage;
        const crossing = name === "crossing" || name === "dots";
        if (crossing) {
          const panels = [];
          for (const sector of view.world.sectors.values()) {
            sector.traverse((o) => {
              const uv = o.geometry?.getAttribute("pavingType");
              if (!uv) return;
              const p = (i) => [uv.getY(i), uv.getZ(i)];
              for (let i = 0; i < uv.count; i += 3)
                if (uv.getX(i) === -5) {
                  panels.push([p(i), p(i + 1), p(i + 2)]);
                }
            });
          }
          // Check actual streamed triangles, including lateral parking strips
          // and both sides of the 20021/20022 stop-line seam.
          const gaps = [];
          const contains = ([a, b, c], x, z) => {
            const cross = (p, q) =>
              (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
            const l = cross(a, b),
              m = cross(b, c),
              r = cross(c, a);
            return Math.min(l, m, r) >= -1e-5 || Math.max(l, m, r) <= 1e-5;
          };
          let samples = 0;
          for (const {
            a: [u, q],
            b: [v, r],
            width,
          } of central
            ? [...centralStrokes, ...centralBlue, ...centralDrains]
            : [...homeStrokes, ...homeDrains]) {
            const length = Math.hypot(v - u, r - q);
            for (const t of [0.01, 0.5, 0.99])
              for (const offset of [-0.47, 0, 0.47]) {
                const x = u + (v - u) * t - ((r - q) * offset * width) / length;
                const z = q + (r - q) * t + ((v - u) * offset * width) / length;
                samples++;
                if (!panels.some((panel) => contains(panel, x, z)))
                  gaps.push([x, z]);
              }
          }
          coverage = { samples, gaps, triangles: panels.length };
        }
        let contrast;
        if (crossing && !night) {
          view.renderer.render(view.scene, view.cam);
          const stripes = central
            ? signalMarks(signal)
                .slice(0, 20)
                .map(({ left, right, lo, hi }) => [
                  (left + right) / 2,
                  (lo + hi) / 2,
                  left,
                  right,
                ])
            : paint.slice(2).map(([a, b, l, r]) => [(l + r) / 2, 208.74, l, r]);
          const source = view.renderer.domElement;
          const { width, height } = source;
          const ctx = new OffscreenCanvas(width, height).getContext("2d");
          ctx.drawImage(source, 0, 0);
          const { data } = ctx.getImageData(0, 0, width, height);
          const sample = (q, u) => {
            const row = [];
            for (let i = -7; i <= 7; i++) {
              const { x, z } = pointAt(u + (central ? 0.014 : 0.1) * i, q);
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
          contrast = stripes.map(([q, u, l, r], i) => {
            const gaps = [];
            if (i % 10) gaps.push(sample((l + stripes[i - 1][3]) * 0.5, u));
            if (i % 10 < 9) gaps.push(sample((r + stripes[i + 1][2]) * 0.5, u));
            return Math.round(sample(q, u) - Math.max(...gaps));
          });
        }
        let optics;
        if (name === "lens") {
          optics = [20018, -20019].map((id) => {
            const head = view.world.signals.get(id);
            if (!head) throw Error("Falta semáforo " + id);
            const meshes = [];
            head.group.traverse((o) => {
              if (o.isMesh) meshes.push(o);
            });
            const body = meshes.filter((o) => o.name === "signal-housing");
            const halos = meshes.filter((o) => o.name === "halo");
            const states = [];
            for (const phase of [
              ["red", "green", 1],
              ["amber", "red", 2],
              ["green", "red", 3],
              ["red", "flash", 0.35],
              ["red", "flash", 0.78],
            ]) {
              head.show(...phase);
              states.push(halos.map((o) => Number(o.visible)).join(""));
            }
            head.show("red", "green", 2);
            return {
              id,
              staticMeshes: body.length,
              children: meshes.length,
              states,
            };
          });
        }
        const path = view.world.park;
        return {
          coverage,
          optics,
          contrast,
          name,
          edge,
          way: net.way(edge)[0],
          blocked: view.world.blocked(c, cars[0].width, cars[0].length),
          sectors: view.world.sectors.size,
          triangles: path.geometry.getAttribute("position").count / 3,
        };
      };
    },
    { low, rain, night, central },
  );
  for (const shot of central
    ? [
        ["exit", -202, 2, [-214, -3.18, 2.1], [-201, -9, 0.45]],
        ["north", -146, 2, [-149, 1.3, 1.6], [-118, 1.5, 0.4]],
        ["avenue", -95, 1],
        ["inbound", -75, 2, [-75, 1.46, 1.35], [-39, 0.8, 0.86]],
        ["private", -52, 2, [-53, -3.3, 2.4], [-46, -9, 0.45]],
        ["hill", -47, 2, [-46, -1.1, 7.34], [-47, -28, 3.8]],
        ["watch", -48, 2, [-53, 9.3, 1.47], [-23, 13.2, 1.26]],
        ["entry", -44, 2, [-45, 11.3, 1.67], [-41.8, 20.8, 1.43]],
        ["garden", -42, 2, [-35, 23.8, 6.42], [-43, 14, 0.32]],
        ["diagonal", -39, 2, [-43, 14.6, 13], [-42.86, 14.6, 0]],
        ["square", -37, 2, [-65, 16, 14], [-29, 11, 0.33]],
        ["walk", -24, 2, [-31, 16, 1.53], [-54, 12, 1.37]],
        ["corner", -22, 2, [-21, 1.73, 1.4], [2, 1.2, 1.4]],
        ["blue", -16, 2, [-17, 2.8, 3.8], [-11, 4.2, 0]],
        ["bay", -16, 2, [-15.3, 7.15, 1.52], [-5, 4.8, 0.4]],
        ["cab", -12, 1],
        ["approach", -12, 2, [-9, 1.7, 1.31], [5, 0.14, 0.53]],
        ["dots", -11, 2, [0.81, 0, 10.2], [1, 0, 0]],
        ["lamp", -8, 2, [-5, 4.55, 1.51], [-0.41, 5.83, 2.31]],
        ["lens", -8, 2, [-2.15, 5.61, 2.95], [-0.65, 5.81, 2.87]],
        ["lip", -7, 2, [-2.8, 4.72, 0.66], [1.3, 5.8, 0.09]],
        ["pedestrian", 10, 2, [1.3, 8.35, 1.66], [0.68, -7.3, 1.1]],
        ["reverse", 17, 2, [12, -1.62, 1.44], [-2, -1.03, 0.72]],
        ["portal", 20, 2, [10, 3.4, 2.6], [-4, -13, 4]],
        ["link", 29, 2, [34, -2.36, 1.36], [19, -2, 0.15]],
      ]
    : [
        ["start", 42, 1],
        ["bay", 44, 2, [34, 1, 1.48], [60, 1.44, 0.84]],
        ["inlay", 66, 2, [62, -1.47, 2], [68, -1.1, 0.1]],
        ["gutter", 70, 2, [58.7, -4.65, 0.83], [60.4, -5.43, 0]],
        ["houses", 100, 2, [87, 0.38, 1.67], [116, -6.8, 2.1]],
        ["palm", 137, 2, [116, 31, 5], [150, 31, 1.6]],
        ["stairs", 149, 2, [144, 30.6, 2.25], [164, 30.6, 0]],
        ["steps", 148, 2, [151, 21.5, 6.1], [167, 31, 0.1]],
        ["landing", 157, 2, [187, 32, 12], [162, 32, 0]],
        ["treads", 156, 2, [158, 30.6, 1.36], [166, 30.6, 0.32]],
        ["venue", 174, 1],
        ["approach", 180, 2, [190, 1.3, 1.32], [212, 1.12, 0.55]],
        ["signal", 190, 2, [200, 1.42, 1.32], [211, -0.36, 0]],
        ["crossing", 192, 2, [208.5, 0, 10.22], [208.74, 0, 0]],
        ["access", 202, 2, [218, -4.43, 2.4], [211, -6.5, 0]],
        ["return", 201, 2, [217, -1.95, 1.38], [200, -0.55, 0.5]],
        ["sport", 224, 2, [201, 30, 9.5], [226, 34, 0]],
        ["south", 235, 2, [257, 29, 17], [223, 35, 0]],
      ]) {
    const select = process.argv.slice(2).filter((s) => !s.startsWith("--"));
    if (select.length && !select.includes(shot[0])) continue;
    const row = await draw.evaluate((fn, params) => fn(params), shot);
    console.log(JSON.stringify(row));
    await page.screenshot({
      path:
        (central ? ".cache/central47-" : ".cache/park46-") +
        (low ? "low-" : "") +
        (rain ? "rain-" : "") +
        (night ? "night-" : "") +
        row.name +
        ".png",
    });
    if (row.optics)
      for (const test of row.optics) {
        assert.equal(test.staticMeshes, 5);
        assert.equal(test.children, 15);
        assert.deepEqual(test.states, [
          "10001",
          "01010",
          "00110",
          "10001",
          "10000",
        ]);
      }
    if (row.coverage) assert.equal(row.coverage.gaps.length, 0);
    if (row.contrast) {
      assert.equal(row.contrast.length, central ? 20 : 10);
      assert.ok(Math.min(...row.contrast) > 15);
    }
    assert.equal(row.way, 32196776);
    assert.equal(row.sectors, low ? 9 : 25);
    assert.equal(row.blocked, false);
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
