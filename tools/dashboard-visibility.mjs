// Start the Vite server first. Measure geometric visibility, not legibility
// of a font or the driver's ability to read it while moving.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(-300));
  });
  const url = "http://127.0.0.1:5173/";
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow">Calle Hoya del Enamorado</div><div id="nav">Gira a la derecha</div></div></body>',
    }),
  );
  await page.goto(url);
  const rows = await page.evaluate(async () => {
    const { load } = await import("/core/network.ts");
    const { vehicle } = await import("/core/vehicle.ts");
    const { View } = await import("/apps/web/view.ts");
    const { settings } = await import("/apps/web/state.ts");
    const T = await import("/node_modules/.vite/deps/three.js");
    const net = await load();
    await net.loadSurface();
    const edge = 20018,
      car = vehicle(0, net.point(edge, 0.19, true));
    const s = {
      ...settings,
      car: 0,
      quality: 2,
      steadyCamera: true,
      steeringDegrees: 900,
      weather: 0,
      solarDate: "2026-07-12",
      hour: 14,
      minute: 12,
    };
    const view = new View(net, s, car);
    view.edge = edge;
    view.mode = 1;
    await view.world.update(car);
    const display = view.cabin.children.find(
      (m) => m.material?.map === view.dash,
    );
    if (!display) throw Error("Falta la pantalla del mapa en la consola");
    const { width: w, height: h } = display.geometry.parameters;
    const ray = new T.Raycaster();
    ray.layers.enableAll();
    const results = [];
    // The full map, street and next manoeuvre, and first/last clock digits.
    const probes = {
      map: [10, 215, 8, 239, 6, 6],
      street: [244, 483, 74, 126, 9, 3],
      turn: [244, 490, 143, 190, 9, 3],
      clock: [97, 163, 264, 281, 6, 2],
    };
    for (const seat of [-20, 0, 20])
      for (const seatBack of [-12, 0, 18])
        for (const fov of [42, 66, 100])
          for (const gaze of ["road", "lever", "navigation"]) {
            const lever = gaze === "lever";
            view.glance(undefined, 1);
            view.glance(gaze === "navigation" ? "navigation" : undefined, 1);
            Object.assign(view.s, { seat, seatBack, fov });
            view.look = lever ? 0.91 : 0;
            view.tilt = lever ? -0.65 : 0;
            view.render(car, [], 11.32, true, { x: 0, z: 0 });
            if (
              !display.visible ||
              (gaze !== "navigation" && view.cam.fov !== fov) ||
              view.viewedMirror !== undefined
            )
              throw Error("Falta la vista de conducción");
            const occluders = [];
            view.cabin.traverseVisible((m) => {
              if (
                m.isMesh &&
                m !== display &&
                (!m.material.transparent || m.material.opacity >= 0.95) &&
                m.material.depthWrite
              )
                occluders.push(m);
            });
            const project = (u, v) =>
              display.localToWorld(
                new T.Vector3((u / 512 - 0.5) * w, (0.5 - v / 300) * h, 0),
              );
            const rowHeight =
              project(242, 162)
                .project(view.cam)
                .distanceTo(project(242, 183).project(view.cam)) * 540;
            for (const wheel of [-135, -45, 0, 45, 135]) {
              view.wheel.rotation.z = (-wheel * Math.PI) / 180;
              view.wheel.updateMatrixWorld(true);
              const row = {
                seat,
                seatBack,
                fov,
                gaze,
                wheel,
                px21: +rowHeight.toFixed(2),
              };
              for (const [name, [u1, u2, v1, v2, n, m]] of Object.entries(
                probes,
              )) {
                let clipped = 0,
                  blocked = 0;
                for (let i = 0; i < n; i++)
                  for (let j = 0; j < m; j++) {
                    const target = project(
                      u1 + ((u2 - u1) * i) / (n - 1),
                      v1 + ((v2 - v1) * j) / (m - 1),
                    );
                    const uv = target.clone().project(view.cam);
                    if (
                      Math.max(Math.abs(uv.x), Math.abs(uv.y), Math.abs(uv.z)) >
                      1
                    ) {
                      clipped++;
                      continue;
                    }
                    ray.setFromCamera(new T.Vector2(uv.x, uv.y), view.cam);
                    ray.far = ray.ray.origin.distanceTo(target) - 0.0001;
                    if (ray.intersectObjects(occluders, false).length)
                      blocked++;
                  }
                row[name] = {
                  clipped,
                  blocked,
                  visible: n * m - clipped - blocked,
                };
              }
              results.push(row);
            }
          }
    return results;
  });
  assert.deepEqual(issues, []);
  mkdirSync(".cache", { recursive: true });
  writeFileSync(
    ".cache/dashboard-visibility.json",
    JSON.stringify(rows, null, 2),
  );
  assert.equal(rows.length, 405);
  for (const gaze of ["road", "lever", "navigation"]) {
    const samples = rows.filter((r) => r.gaze === gaze);
    const clear = (r) => r.street.visible === 27 && r.turn.visible === 27;
    const normal = samples.filter(
      (r) => !r.seat && !r.seatBack && r.fov === 66,
    );
    console.log(
      JSON.stringify({
        gaze,
        samples: samples.length,
        clear: samples.filter(clear).length,
        clock: samples.filter((r) => r.clock.visible === 12).length,
        normal: normal.find((r) => !r.wheel),
      }),
    );
    if (gaze === "road") assert.ok(normal.every(clear));
    if (gaze === "navigation") {
      assert.ok(samples.every(clear));
      assert.ok(
        samples.every(
          (r) => r.map.clipped + r.clock.clipped === 0 && r.px21 > 15,
        ),
      );
    }
  }
} finally {
  await browser.close();
}
