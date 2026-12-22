import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net } from "./load-network.mjs";
import { clamp } from "../core/network.ts";
import { vehicle, step, advance, cars } from "../core/vehicle.ts";
import { CycleTraffic, RainLesson } from "../core/cycling.ts";
import { arenaSite } from "../core/matias.ts";

// Record pedals and steering offline against the production terrain. The
// browser receives only Gamepad API readings on the marked street.
function recording() {
  const start = arenaSite(net),
    wet = true;
  const c = vehicle(0, net.point(start.edge, start.t, true)),
    u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 },
    path = new CycleTraffic(),
    l = (path.lesson = new RainLesson());
  let i = start.edge;
  const inputs = [];
  for (let n = 1; n < 34 * 120; n++) {
    l.drive(c, u, n * step);
    if (n % 12 === 1) i = net.nearest(c, 35, false, i).edge;

    if (n % 4 === 0) path.tick(net, step * 4, n * step, c, [], 0);
    const brake = u.brake;
    const request = [u.gas, brake, u.steer];
    const prev = inputs.at(-1) ?? [0, 0, 0];
    const [gas, b, steer] = request.map(
      (v, j) =>
        prev[j] +
        clamp(
          v - prev[j],
          -[3.1, 4.8, 3.8][j] * step,
          [3.1, 4.8, 3.8][j] * step,
        ),
    );
    inputs.push([gas, b, steer]);
    advance(
      c,
      { ...u, hand: false, brake: b, gas, steer },
      net.contactPlane(c, i, cars[0]),
      wet,
      false,
      false,
    );
    l.check(c, true, true, false);
  }
  assert.ok(l.attempt.done);
  return inputs;
}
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
  await page.clock.install();
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  page.setDefaultTimeout(75000);
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled");
  const photo = (name) =>
    page.screenshot({ path: ".cache/rain-" + name + ".png" });
  const prompt = async (text) => {
    await page
      .locator("#nav")
      .filter({ hasText: text })
      .waitFor({ timeout: 26000 });
    console.log(
      await page.locator("#modeNow").innerText(),
      await page.locator("#nav").innerText(),
      await page.locator("#speed").innerText(),
    );
  };
  await click("settings");
  await page.locator('[data-key="quality"]').selectOption("2");
  await page.keyboard.press("Escape");
  await click("academy");
  await click("lesson:23");
  await photo("lesson");
  await click("rainDemo");
  await prompt("Antes de arrancar");
  await prompt("Observa el carril");
  assert.match(
    await page.locator("#streetNow").innerText(),
    /Matías Vega Guerra/,
  );
  await prompt("Frena con suavidad");
  await photo("approach");
  await prompt("Mantén el freno");
  await page.waitForTimeout(1400);
  await photo("wait");
  await page.keyboard.press("c");
  await page.waitForTimeout(1900);
  await photo("mirror");
  await prompt("Paso libre");
  await prompt("Paso del Arena completado");
  await click("rainPractice");
  await page.evaluate((samples) => {
    let index = 0;
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => {
        const [gas, brake, steer] = samples[index++] ?? [0, 1, 0];
        const axis = steer * 0.92 + Math.sign(steer) * 0.08;
        return [
          {
            axes: [axis, 0, 0, 0],
            buttons: [0, 0, 0, 0, 0, 0, brake, gas].map((value) => ({ value })),
          },
        ];
      },
    });
  }, recording());
  await page.click("#go");
  await prompt("Antes de arrancar");
  await page.keyboard.press("l");
  await page.keyboard.press("v");
  await prompt("Observa el carril");
  await page.keyboard.press("c");
  await prompt("Frena con suavidad");
  await photo("wet");
  await prompt("Mantén el freno");
  await page.keyboard.down("3");
  await page.waitForTimeout(920);
  await photo("right");
  await page.keyboard.up("3");
  await prompt("Paso libre");
  await prompt("Paso del Arena completado");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 660));
  assert.match(report, /Lluvia junto al Arena · Objetivo completado/);
  // The formatter drops a trailing zero at whole metres or seconds.
  const values = report.match(
    /Margen a las franjas (\d+(?:[.,]\d+)?) m · Espera en parado (\d+(?:[.,]\d+)?) s/,
  );
  assert.ok(values, report);
  const [margin, waited] = values
    .slice(1)
    .map((s) => Number(s.replace(",", ".")));
  assert.ok(
    margin >= 2 && margin < 5 && waited >= 10 && waited < 11,
    values[0],
  );
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await photo("report");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Antes de arrancar");
  await page.keyboard.down("w");
  await prompt("Faltan luces o limpiaparabrisas");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    /Faltan luces o limpiaparabrisas/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
