import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net } from "./load-network.mjs";
import { clamp } from "../core/network.ts";
import { vehicle, step, advance, cars } from "../core/vehicle.ts";
import { BusLesson, busSite } from "../core/bus-lesson.ts";
import { Traffic } from "../core/traffic.ts";

// Record pedals and steering offline against the production terrain. The
// browser receives only Gamepad API readings on the marked street.
function recording() {
  const start = busSite(net),
    wet = true;
  const c = vehicle(0, net.point(start.edge, start.t, true)),
    u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 },
    l = new BusLesson(start, c);
  const traffic = new Traffic(net, 0, 35);
  traffic.service.runs = [l.lead, l.opposite];
  let i = start.edge;
  const inputs = [];
  for (let n = 1; n < 38 * 120; n++) {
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
    l.waitForDriver();
    if (n % 4 === 0) traffic.tick(4 * step, n * step, c, i);
    inputs.push([gas, b, steer]);
    advance(
      c,
      { ...u, hand: false, brake: b, gas, steer },
      net.contactPlane(c, i, cars[0]),
      wet,
      false,
      false,
    );
    l.check(c, false);
  }
  console.log(l.attempt);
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
    page.screenshot({ path: ".cache/transit-" + name + ".png" });
  const prompt = async (text) => {
    await page
      .locator("#nav")
      .filter({ hasText: text })
      .waitFor({ timeout: 50000 });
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
  await click("venue:6");
  assert.match(await page.locator("#street").innerText(), /Hoya del Enamorado/);
  await page.fill("#query", "IES José Saramago");
  const place = page.locator("#matches button").first();
  assert.match(await place.innerText(), /IES José Saramago/);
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
  await click("venue:7");
  assert.match(await page.locator("#street").innerText(), /Albahaca/);
  await click("academy");
  await click("lesson:9");
  await click("busInfo");
  await photo("setup");
  await click("busDemo");
  await prompt("Deja salir");
  await prompt("Mantén la posición");
  await photo("waiting");
  await page.keyboard.press("c");
  await prompt("La guagua sale");
  await photo("merge");
  await prompt("Detente antes");
  await prompt("Incorporación facilitada");
  await click("busPractice");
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
  await prompt("Deja salir");
  await page.keyboard.press("c");
  await prompt("Frena con suavidad");
  await photo("rain");
  await prompt("Mantén la posición");
  await prompt("La guagua sale");
  await photo("wetExit");
  await prompt("Detente antes");
  await prompt("Incorporación facilitada");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 660));
  assert.match(report, /Salida de la guagua 35 · Objetivo completado/);
  assert.match(report, /Margen antes del paso [1-3]/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await photo("report");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Deja salir");
  await page.keyboard.down("w");
  await prompt("Sin espera detrás de la guagua");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    /Sin espera detrás de la guagua/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
