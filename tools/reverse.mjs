import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net } from "./load-network.mjs";
import { cars, vehicle, advance, step } from "../core/vehicle.ts";
import {
  ParkingDriver,
  hoyaBay,
  parkingAttempt,
  practiceParking,
} from "../core/parking.ts";

// Record the analogue requests at 120 Hz, before the game's pedal and
// steering ramps. Chrome receives only calibrated Gamepad API samples.
function record(index, rain) {
  const bay = hoyaBay(net),
    c = vehicle(index, net.point(bay.edge, bay.t, true));
  const attempt = parkingAttempt(c, bay),
    pilot = new ParkingDriver(bay);
  const u = { gas: 0, brake: 0, clutch: 0, steer: 0, hand: false };
  const result = [];
  for (let n = 1; n < 17 * 120 && !attempt.done; n++) {
    pilot.drive(c, u, n * step);
    const a = pilot.target;
    result.push([
      a.steer,
      a.gas,
      a.brake,
      a.clutch,
      Number(c.gear === -1),
      Number(a.hand),
    ]);
    advance(c, u, net.contactPlane(c, bay.edge, cars[index]), rain);
    practiceParking(attempt, c, bay, u.hand, false);
  }
  assert.ok(attempt.done);
  return { result, curb: Math.round(attempt.curb * 100) };
}
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
  });
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  page.setDefaultTimeout(45000);
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled");
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.evaluate(() => {
    let frames = [],
      n = 0;
    window.inputReplay = (samples) => {
      frames = samples;
      n = 0;
    };
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => {
        const [steer, gas, brake, clutch, reverse, hand] = frames[
          Math.min(n++, frames.length - 1)
        ] ?? [0, 0, 0, 0, 0, 0];
        const axis = (x) => x * 0.96 + Math.sign(x) * 0.04;
        return [
          { id: "Volante", axes: [axis(steer)], buttons: [] },
          { id: "Pedales", axes: [gas, brake, clutch].map(axis), buttons: [] },
          {
            id: "Palanca",
            axes: [],
            buttons: [reverse, hand].map((value) => ({
              value,
              pressed: !!value,
            })),
          },
        ];
      },
    });
  });
  await click("settings");
  await page.locator('[data-key="quality"]').selectOption("2");
  await click("controls");
  await click("calibrate");
  for (const [index, name] of [
    "steer",
    "gas",
    "brake",
    "clutch",
    "reverse",
    "hand",
  ].entries()) {
    await page.selectOption("#function", name);
    await page.selectOption("#device", { index });
    await page.click("#assign");
  }
  assert.equal(await page.locator("#assigned p").count(), 6);
  await page.keyboard.press("Escape");
  const models = process.argv.slice(3).map(Number);
  for (const index of models.length ? models : [6, 10, 8]) {
    const rain = index !== 6;
    await page.click("#model");
    await click("car:" + index);
    await click("weather");
    await click("weatherSet:" + (rain ? 2 : 0));
    await click("academy");
    await click("lesson:15");
    const photo = (tag) =>
      page.screenshot({ path: ".cache/reverse-" + index + "-" + tag + ".png" });
    if (index === 6) {
      await click("parkDemo");
      await page.waitForSelector("#mini.parking");
      await page.keyboard.press("c");
      for (const [key, tag] of [
        ["1", "left"],
        ["3", "right"],
      ]) {
        await page.keyboard.down(key);
        await page.waitForTimeout(780);
        await photo(tag);
        await page.keyboard.up(key);
        await page.waitForTimeout(550);
      }
      await page.locator("#nav").filter({ hasText: "Contravolante" }).waitFor();
      await photo("demo");
      await page
        .locator("#nav")
        .filter({ hasText: "Estacionamiento completado" })
        .waitFor();
      await photo("demo-end");
    }
    await click("parkPractice");
    const { result, curb } = record(index, rain);
    await page.evaluate((frames) => window.inputReplay(frames), result);
    await page.click("#go");
    await page.waitForSelector("#mini.parking");
    await page.keyboard.press("c");
    if (rain) await page.keyboard.press("v");
    await page
      .locator("#gear")
      .filter({ hasText: "R" })
      .waitFor({ state: "attached" });
    await page.waitForTimeout(3900);
    await photo("turn");
    await page
      .locator("#nav")
      .filter({ hasText: "Estacionamiento completado" })
      .waitFor();
    await photo("end");
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    const report = await page.locator("dialog").innerText();
    console.log(index, rain, report.slice(0, 417));
    assert.match(report, /Estacionamiento en línea · Objetivo completado/);
    assert.match(report, /Contactos 0/);
    assert.match(report, new RegExp("Margen al bordillo " + curb + " cm"));
    assert.match(report, /0 calados/);
    await click("close");
  }
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.match(
    await page.locator("dialog").innerText(),
    /Estacionamiento en línea · Objetivo completado/,
  );
  assert.deepEqual(issues, []);
  console.log("Historial y mandos verificados");
} finally {
  await browser.close();
}
