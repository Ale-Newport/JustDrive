// Compare the actual WebGL output of a detailed moving car with the
// uncombined model under the same light. No timing claims from readback.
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
    const { indexRigid } = await import("/apps/web/pack-panels.ts");
    const { TrafficCars } = await import("/apps/web/traffic-cars.ts");
    const { trafficModel } = await import("/core/contact.ts");
    const { vehicleMesh, animateCar } = await import("/apps/web/car.ts");
    const { vehicleLight } = await import("/apps/web/vehicle-light.ts");
    const { carGlass } = await import("/apps/web/glass-faces.ts");
    const T = await import("/node_modules/.vite/deps/three.js");
    const renderer = new T.WebGLRenderer({ antialias: false });
    const w = 448,
      h = 288;
    const target = new T.WebGLRenderTarget(w, h);
    renderer.setRenderTarget(target);
    const cam = new T.PerspectiveCamera(36, w / h, 0.1, 100),
      scene = new T.Scene();
    scene.background = new T.Color(0x394251);
    const sun = new T.DirectionalLight(0xfff0d7, 2.4);
    sun.position.set(-2, 6, 2);
    scene.add(sun, new T.HemisphereLight(0xdfecff, 0xdedacc, 0.85));
    const pool = new TrafficCars(true, vehicleLight);
    const rows = [];
    function draw(car) {
      scene.add(car);
      renderer.render(scene, cam);
      const data = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, data);
      scene.remove(car);
      return {
        data,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    }
    for (let n = 0; n < 8; n++) {
      const slot = n + 8,
        index = trafficModel(slot);
      const ref = vehicleMesh(index, true, true, slot + 1000, undefined, true);
      ref.traverse((o) => {
        if (
          !o.isMesh ||
          o.name === "occupied" ||
          o.geometry.index ||
          o.geometry.attributes.position.count < 96
        )
          return;
        const copy = o.geometry.clone();
        indexRigid(copy);
        if (copy.index) o.geometry = copy;
      });
      carGlass(ref);
      vehicleLight(ref);
      const car = pool.create(slot);
      for (const [end, brake, light, turn, fog, reverse] of [
        [1, true, true, -1, false, false],
        [1, false, false, 1, false, true],
        [-1, false, true, 2, true, false],
        [-1, false, false, 0, false, false],
      ]) {
        cam.position.set(end * 2.85, 1.37, end * 4.85);
        cam.lookAt(0, 0.73, end * 0.68);
        for (const m of [ref, car])
          animateCar(
            m,
            undefined,
            brake,
            light,
            turn,
            undefined,
            true,
            fog,
            reverse,
          );
        const a = draw(ref),
          b = draw(car);
        let max = 0,
          changed = 0,
          above = 0;
        for (let i = 0; i < a.data.length; i += 4) {
          let delta = 0;
          for (let j = i; j < i + 4; j++)
            delta = Math.max(delta, Math.abs(a.data[j] - b.data[j]));
          if (delta > 0) changed++;
          if (delta > 1) above++;
          max = Math.max(max, delta);
        }
        rows.push({
          index,
          end,
          turn,
          calls: [a.calls, b.calls],
          triangles: [a.triangles, b.triangles],
          max,
          changed,
          above,
        });
      }
      pool.discard(car);
    }
    target.dispose();
    renderer.dispose();
    return rows;
  });
  console.log(JSON.stringify(rows));
  assert.deepEqual(errors, []);
  for (const r of rows) {
    assert.ok(r.calls[1] < r.calls[0]);
    assert.equal(r.triangles[0], r.triangles[1]);
    assert.equal(r.changed, 0);
  }
} finally {
  await browser.close();
}
