import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1540, height: 940 },
    deviceScaleFactor: 1.6,
  });
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 320));
  });
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled", { timeout: 75000 });
  const cars = new Set();
  for (let i = 0; i < 12; i++) {
    const name = await page.locator("#model").innerText();
    cars.add(name);
    await page
      .locator("#vehicle")
      .screenshot({ path: ".cache/preview-" + i + ".png" });
    await page.click("#next");
  }
  if (process.argv.includes("--wheels")) {
    const result = await page.evaluate(async () => {
      const { vehicleMesh, animateCar, dispose } =
        await import("/apps/web/car.ts");
      const { cars, vehicle } = await import("/core/vehicle.ts");
      const errors = [];
      for (let i = 0; i < cars.length; i++) {
        const car = vehicle(i, { x: 0, z: 0, yaw: 0 }),
          s = cars[i],
          model = vehicleMesh(i);
        for (let j = 0; j < 4; j++) {
          car.tyres[j].steer = j < 2 ? 0.37 : 0;
          car.tyres[j].angle = 1.28;
        }
        animateCar(model, car, false, false, 0);
        model.updateMatrixWorld(true);
        for (let j = 0; j < 4; j++) {
          const axle = model.getObjectByName("tyre" + j);
          const wheel = axle.getObjectByName("casing");
          const matrix = wheel.matrixWorld.elements;
          const pos = wheel.geometry.getAttribute("position");
          let radius = 0;
          for (let k = 0; k < pos.count; k++)
            radius = Math.max(radius, Math.hypot(pos.getY(k), pos.getZ(k)));
          const u = Math.hypot(...matrix.slice(4, 7)) * radius;
          const v = Math.hypot(...matrix.slice(8, 11)) * radius;
          errors.push(
            Math.max(
              Math.abs(u - s.wheel),
              Math.abs(v - s.wheel),
              Math.abs(matrix[12] - ((j % 2 ? 1 : -1) * s.track) / 2),
              Math.abs(matrix[14] - ((j < 2 ? -1 : 1) * s.base) / 2),
              Math.abs(matrix[13] + 0.017 - s.wheel),
            ),
          );
        }
        dispose(model);
      }
      return { count: errors.length, max: Math.max(...errors) };
    });
    console.log("Ruedas", result);
    assert.equal(result.count, 48);
    assert.ok(result.max < 1e-5);
  }
  assert.equal(cars.size, 12);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
