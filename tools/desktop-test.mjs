import { _electron as electron } from "playwright-core";
import assert from "node:assert/strict";
const app = await electron.launch({
  executablePath: process.argv[2],
  args: [
    "--disable-background-networking",
    ...(process.env.CI
      ? [
          "--enable-unsafe-swiftshader",
          "--ignore-gpu-blocklist",
          "--use-gl=angle",
          "--use-angle=swiftshader",
          "--enable-webgl",
        ]
      : []),
  ],
});
try {
  const page = await app.firstWindow();
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.error(m.text().slice(0, 200));
      issues.push(m.text().slice(0, 200));
    }
  });
  console.log(page.url(), await page.title());
  page.setDefaultTimeout(75000);
  await page.waitForSelector("#go:enabled");
  if (process.env.CI) {
    console.log("CI · ANGLE por software · calidad baja");
    await page.evaluate(() =>
      localStorage.setItem(
        "jd-options",
        JSON.stringify({ quality: 0, sound: false, voice: false }),
      ),
    );
    await page.reload();
    await page.waitForSelector("#go:enabled");
    await page.setViewportSize({ width: 1024, height: 640 });
  } else await page.setViewportSize({ width: 1920, height: 1080 });
  await page.click("#go");
  await page.waitForSelector("#streetNow:not(:empty)");
  await page.keyboard.down("w");
  await page.waitForTimeout(3000);
  if (process.env.CI)
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").textContent) > 5,
    );
  await page.keyboard.up("w");
  const speed = Number(await page.locator("#speed").innerText());
  console.log("km/h", speed);
  assert.ok(speed > 5);
  for (const name of ["exterior", "cabina"]) {
    if (name === "cabina") await page.keyboard.press("c");
    const bench = await page.evaluate(async () => {
      const canvas = document.querySelector("#view");
      const start = performance.now(),
        dt = [];
      let last = start;
      await new Promise((resolve) =>
        requestAnimationFrame(function tick(t) {
          if (t > last) dt.push(t - last);
          last = t;
          if (t - start < 6000) requestAnimationFrame(tick);
          else resolve();
        }),
      );
      dt.sort((a, b) => a - b);
      return {
        width: canvas.width,
        height: canvas.height,
        frames: dt.length,
        ms: last - start,
        fps: (dt.length * 1000) / (last - start),
        p95: dt[Math.floor(0.95 * dt.length)],
      };
    });
    console.log(name, bench);
  }
  await page.keyboard.press("Escape");
  console.log(await page.locator("#telemetry").innerText());
  await page.screenshot({ path: ".cache/desktop.png" });
  assert.deepEqual(issues, []);
} finally {
  await app.close();
}
