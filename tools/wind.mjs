import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net, loadShelter } from "./load-network.mjs";
import { clamp } from "../core/network.ts";
import { vehicle, step, advance, cars } from "../core/vehicle.ts";
import { WindLesson, windSite, success } from "../core/wind-lesson.ts";
const shelter = loadShelter();
// Record pedals and steering offline against the production terrain. The
// browser receives only Gamepad API readings.
function recording() {
  const start = windSite(net),
    wet = true;
  const c = vehicle(0, net.point(start.edge, start.t, true)),
    u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 },
    l = new WindLesson();
  let i = start.edge;
  const inputs = [];
  for (let n = 1; n < 28 * 120; n++) {
    const t = n * step;
    l.drive(c, u, t);
    if (n % 12 === 1) i = net.nearest(c, 35, false, i).edge;
    const wind = shelter.bodyWind(3, 42, t, c, i, cars[c.index].length);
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
      wind,
    );
    l.check(c, wind, false);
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
    page.screenshot({
      path: ".cache/wind-" + name + ".png",
    });
  const prompt = async (text) => {
    await page
      .locator("#nav")
      .filter({ hasText: text })
      .waitFor({ timeout: 48000 });
    console.log(
      await page.locator("#modeNow").innerText(),
      await page.locator("#nav").innerText(),
      await page.locator("#speed").innerText(),
    );
  };
  await click("weather");
  await click("wind");
  await click("windSet:4");
  assert.match(await page.innerText("#weather"), / · E$/);
  await click("academy");
  await click("lesson:5");
  await photo("setup");
  await click("windDemo");
  await prompt("Avanza");
  await prompt("Mantén el centro");
  await photo("demo");
  await page.keyboard.press("c");
  await prompt(success);
  await click("windPractice");
  assert.match(await page.innerText("#weather"), / · O$/);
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
  await prompt("Avanza");
  await page.keyboard.press("v");
  await prompt("Mantén el centro");
  assert.match(await page.innerText("#modeNow"), /km\/h/);
  await photo("wet");
  await prompt(success);
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 540));
  assert.ok(report.includes("Hoya del Enamorado · " + success));
  assert.match(report, /Racha transversal máxima/);
  assert.match(report, /Rachas del oeste/);
  assert.match(report, /110 m/);
  await photo("report");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Avanza");
  await page.keyboard.down("w");
  await prompt(/salió del carril|Superaste los 30/);
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    /salió del carril|Superaste los 30/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
