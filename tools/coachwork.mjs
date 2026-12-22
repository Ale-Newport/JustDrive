import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const tag = process.argv[2] || "fleet";
const issues = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1800, height: 1240 },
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
  const draw = await page.evaluateHandle(async () => {
    const T = await import("/node_modules/three/build/three.module.js");
    const { vehicleMesh, studio, dispose, animateCar } =
      await import("/apps/web/car.ts");
    const { cars, vehicle } = await import("/core/vehicle.ts");
    const renderer = new T.WebGLRenderer({
      canvas: document.querySelector("canvas"),
      antialias: true,
      preserveDrawingBuffer: true,
    });
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(26, 600 / 310, 0.1, 80);
    renderer.setSize(innerWidth, innerHeight);
    renderer.setScissorTest(true);
    scene.background = new T.Color(0xb9c2ca);
    scene.environment = studio();
    scene.environmentIntensity = 0.58;
    const sun = new T.DirectionalLight(0xfff0d7, 1.9);
    scene.add(sun, new T.HemisphereLight(0xffffff, 0x64666a, 1.16));
    const ground = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec2 p;void main(){float a=pow(abs(p.x),4.)+pow(abs(p.y),4.);gl_FragColor=vec4(.04,.053,.066,.84*exp(-5.*a));}",
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    return (kind) => {
      const stats = [];
      for (const [index, s] of cars.entries()) {
        const model = vehicleMesh(
          index,
          kind === "traffic",
          true,
          1000 + index,
        );
        scene.add(model);
        ground.scale.set(s.width * 1.6, s.length * 1.49, 1);
        ground.position.y = -0.018;
        sun.position.set(2, 4, kind === "tail" ? 3 : -3);
        animateCar(
          model,
          vehicle(index, { x: 0, z: 0, yaw: 0 }),
          kind === "tail",
          kind === "traffic",
          0,
        );
        const x = (index % 3) * 600,
          y = 930 - 310 * Math.floor(index / 3);
        renderer.setScissor(x, y, 600, 310);
        renderer.setViewport(x, y, 600, 310);
        const pos =
          kind === "side"
            ? [6.42, 1.04, -0.18]
            : kind === "traffic"
              ? [1.85, 1.24, -6.04]
              : [4.4, 1.83, kind === "tail" ? 4.93 : -4.93];
        camera.position.set(...pos).multiplyScalar((s.length + 1.6) / 5.87);
        camera.lookAt(0, s.height * 0.52, 0);
        renderer.render(scene, camera);
        stats.push([
          renderer.info.render.triangles - 2,
          renderer.info.render.calls - 1,
        ]);
        scene.remove(model);
        dispose(model);
      }
      return stats;
    };
  });
  for (const kind of ["front", "side", "traffic", "tail"]) {
    const counts = await draw.evaluate((fn, k) => fn(k), kind);
    console.log(kind, JSON.stringify(counts));
    assert.ok(counts.every(([t, c]) => t > 3000 && c > 5));
    await page.screenshot({ path: ".cache/" + tag + "-" + kind + ".png" });
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
