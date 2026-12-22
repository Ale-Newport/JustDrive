import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
// Local development modules. No settings or scores are changed.
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 650 },
  });
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const url = "http://127.0.0.1:5173/";
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><body style="margin:0"><canvas></canvas></body>',
    }),
  );
  await page.goto(url);
  const setup = await page.evaluateHandle(async () => {
    const T = await import("/node_modules/three/build/three.module.js");
    const { vehicleMesh, animateCar, studio, dispose } =
      await import("/apps/web/car.ts");
    const { cars, vehicle } = await import("/core/vehicle.ts");
    const renderer = new T.WebGLRenderer({
      canvas: document.querySelector("canvas"),
      antialias: true,
      preserveDrawingBuffer: true,
    });
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(26, innerWidth / innerHeight, 0.1, 80);
    renderer.setSize(innerWidth, innerHeight);
    scene.background = new T.Color(0x9ba5ab);
    scene.environment = studio();
    scene.environmentIntensity = 0.53;
    const sun = new T.DirectionalLight(0xffefd9, 2.1);
    sun.position.set(-2, 3, 2);
    scene.add(sun, new T.HemisphereLight(0xffffff, 0x64666a, 1.08));
    let model;
    return (index, side, lit, lite) => {
      if (model) {
        scene.remove(model);
        dispose(model);
      }
      const c = vehicle(index, { x: 0, z: 0, yaw: 0 });
      model = vehicleMesh(index, lite, false, 741 + index);
      if (lit) c.gear = -1;
      animateCar(model, c, lit, lit, lit ? -1 : 0);
      scene.add(model);
      const s = cars[index];
      camera.position
        .set(side, 1.43, 5.2)
        .multiplyScalar((s.length + 1.6) / 5.87);
      camera.lookAt(0, s.height * 0.53, 0.67);
      renderer.render(scene, camera);
      return [renderer.info.render.triangles, renderer.info.render.calls];
    };
  });
  for (const index of process.argv.length > 2
    ? process.argv.slice(2).map(Number)
    : Array.from({ length: 12 }, (_, i) => i)) {
    for (const [side, lit, lite] of [
      [0, false, true],
      [3.7, true, false],
    ]) {
      console.log(
        index,
        side,
        await page.evaluate(
          ([draw, ...args]) => draw(...args),
          [setup, index, side, lit, lite],
        ),
      );
      await page.screenshot({
        path: ".cache/bodywork-" + index + (lit ? "-signal" : "") + ".png",
      });
    }
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
