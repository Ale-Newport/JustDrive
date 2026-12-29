import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net } from "./load-network.mjs";
import { clamp } from "../core/network.ts";
import { vehicle, step, advance, cars } from "../core/vehicle.ts";
import { BrakingLesson, brakingSite } from "../core/braking.ts";

// Record pedals and steering offline against the production terrain. The
// browser receives only Gamepad API readings on the marked street.
function recording() {
  const start = brakingSite(net),
    wet = true;
  const c = vehicle(0, net.point(start.edge, start.t, true)),
    u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 },
    l = new BrakingLesson(start, c);
  let i = start.edge;
  const inputs = [];
  for (let n = 1; n < 18 * 120; n++) {
    l.drive(c, u, n * step);
    if (n % 12 === 1) i = net.nearest(c, 35, false, i).edge;

    const brake = u.hand ? 0.42 : u.brake;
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
    l.check(c, { ...u, brake: b }, false);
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
    page.screenshot({ path: ".cache/braking-" + name + ".png" });
  const prompt = async (text) => {
    await page
      .locator("#nav")
      .filter({ hasText: text })
      .waitFor({ timeout: 26000 })
      .catch(async (err) => {
        console.error(
          await page.locator("#nav").innerText(),
          await page.locator("#modeNow").innerText(),
        );
        throw err;
      });
    console.log(
      await page.locator("#modeNow").innerText(),
      await page.locator("#nav").innerText(),
      await page.locator("#speed").innerText(),
    );
  };
  await click("settings");
  await page.locator('[data-key="quality"]').selectOption("2");
  await page.keyboard.press("Escape");
  await page.click("#place");
  await click("venue:5");
  assert.match(await page.locator("#street").innerText(), /Hoya del Enamorado/);
  await page.fill("#query", "Estanque de Juan Pablo");
  const place = page.locator("#matches button").first();
  assert.match(await place.innerText(), /Estanque de Juan Pablo/);
  await place.click();
  await photo("map");
  await page.click("#go");
  await page.waitForSelector("#streetNow:not(:empty)");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => Number(document.querySelector("#speed").innerText) > 24,
  );
  await page.keyboard.up("w");
  await photo("drive");
  await page.keyboard.down("s");
  await page.waitForFunction(
    () => Number(document.querySelector("#speed").innerText) === 0,
  );
  await page.keyboard.up("s");
  assert.match(
    await page.locator("#streetNow").innerText(),
    /Hoya del Enamorado/,
  );
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await click("close");
  await page.click("#place");
  await click("venue:4");
  assert.match(await page.locator("#street").innerText(), /Manuel de Falla/);
  await click("academy");
  await click("lesson:7");
  await photo("setup");
  await click("brakingDemo");
  await prompt("Acelera");
  await prompt("Frena con suavidad");
  await photo("approach");
  await prompt("Mantén el freno");
  await prompt("Comprueba el paso");
  await prompt("Cruza suavemente");
  await photo("table");
  await prompt("Frenada completada");
  await click("brakingPractice");
  await click("traffic");
  await click("trafficSet:0");
  await click("weather");
  await click("weatherSet:2");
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
  await prompt("Acelera");
  await page.keyboard.press("c");
  await prompt("Frena con suavidad");
  await photo("rain");
  await prompt("Mantén el freno");
  await prompt("Comprueba el paso");
  await prompt("Cruza suavemente");
  await prompt("Frenada completada");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 660));
  assert.match(report, /Frenada progresiva · Objetivo completado/);
  assert.match(report, /Compresión por el resalto 3[0-9] mm/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await photo("report");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Acelera");
  await page.keyboard.down("w");
  await prompt("Sin parada antes de la rampa");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    /Sin parada antes de la rampa/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
