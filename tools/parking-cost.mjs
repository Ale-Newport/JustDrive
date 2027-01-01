// Compare identical views and detailed cars. Include wheel travel, glazing,
// plates and lighting in the draw. Count storage only for the six surfaces
// per model that change. Read pixels outside the timer queries.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const url = "http://127.0.0.1:5173/";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 1200));
  });
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><body></body>',
    }),
  );
  await page.goto(url);
  const rows = await page.evaluate(async () => {
    const { ParkedFleet } = await import("/apps/web/fleet.ts");
    const { loadDetail, surfacesOf, RowModels } =
      await import("/apps/web/row-models.ts");
    const { pairedDraws, pairedStats } = await import("/tools/paired-gpu.mjs");
    const { vehicleLight } = await import("/apps/web/vehicle-light.ts");
    const T = await import("/node_modules/.vite/deps/three.js");
    const r = new T.WebGLRenderer(),
      gl = r.getContext();
    const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    if (!timer) throw Error("Falta temporizador de GPU");
    const w = 1920,
      h = 1080,
      target = new T.WebGLRenderTarget(w, h);
    const cam = new T.PerspectiveCamera(54, w / h, 0.1, 100),
      scene = new T.Scene();
    scene.background = new T.Color(0x394251);
    const sun = new T.DirectionalLight(0xfff0d7, 2.4);
    sun.position.set(-2, 6, 2);
    scene.add(sun, new T.HemisphereLight(0xdfecff, 0xdedacc, 0.85));
    const fleet = new ParkedFleet(),
      detail = await loadDetail(),
      models = new RowModels(detail);
    const parts = [];
    for (let i = 0; i < detail.length; i++) {
      const c = fleet.create(i, 201 + i, [0.013, -0.012, 0.003, 0.008]);
      c.position.set(i % 2 ? -2.95 : 2.95, 0, -Math.floor(i / 2) * 5.8);
      c.rotation.y = ((i % 2 ? 1 : -1) * Math.PI) / 2 + 0.03 * Math.sin(i);
      const surfaces = surfacesOf(c),
        before = surfaces.map((m) => m.geometry);
      models.attach(c, i);
      surfaces.forEach((m, j) =>
        parts.push({ m, before: before[j], after: m.geometry }),
      );
      vehicleLight(c);
      scene.add(c);
    }
    function storage(key) {
      let bytes = 0,
        vertices = 0;
      const arrays = new Set();
      for (const p of parts) {
        const g = p[key];
        vertices += g.attributes.position.count;
        for (const a of [...Object.values(g.attributes), g.index]) {
          if (a && !arrays.has(a)) {
            bytes += a.array.byteLength;
            arrays.add(a);
          }
        }
      }
      return { vertices, bytes };
    }
    r.setRenderTarget(target);
    function draw(current) {
      for (const p of parts) p.m.geometry = current ? p.after : p.before;
      r.render(scene, cam);
    }
    const read = () => {
      const data = new Uint32Array(w * h);
      r.readRenderTargetPixels(target, 0, 0, w, h, new Uint8Array(data.buffer));
      return data;
    };
    const views = [];
    for (const z of [6, -35]) {
      cam.position.set(0, 1.56, z);
      cam.lookAt(0, 0.35, -14.5);
      const calls = [],
        triangles = [];
      for (const state of [false, true]) {
        draw(state);
        calls.push(r.info.render.calls);
        triangles.push(r.info.render.triangles);
      }
      const a = read();
      draw(false);
      const b = read();
      let changed = 0,
        covered = 0;
      for (let j = 0; j < a.length; j++) {
        if (a[j] !== b[j]) changed++;
        if (a[j] !== a[0]) covered++;
      }
      const gpu = pairedStats(await pairedDraws(gl, timer, draw));
      views.push({ z, covered, changed, calls, triangles, gpu });
    }
    target.dispose();
    r.dispose();
    return {
      w,
      h,
      surfaces: parts.length,
      before: storage("before"),
      after: storage("after"),
      views,
    };
  });
  console.log(JSON.stringify(rows));
  assert.deepEqual(errors, []);
  assert.ok(rows.after.bytes < rows.before.bytes);
  for (const view of rows.views) {
    assert.ok(view.covered > 50000 && view.triangles[0] > 100000);
    assert.equal(view.triangles[0], view.triangles[1]);
    assert.equal(view.calls[0], view.calls[1]);
    assert.equal(view.changed, 0);
  }
} finally {
  await browser.close();
}
