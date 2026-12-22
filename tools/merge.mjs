import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net } from "./load-network.mjs";
import { advance, cars, step } from "../core/vehicle.ts";
import { MergeLesson } from "../core/merge.ts";
import { hoyaBay } from "../core/parking.ts";

function recording() {
  const bay = hoyaBay(net),
    m = new MergeLesson(net, bay),
    c = m.player;
  const u = { gas: 0, brake: 0, hand: false, steer: 0, clutch: 0 };
  const samples = [];
  for (let n = 1; n < 28 * 120; n++) {
    const t = n * step,
      turn = m.drive(c, u, t);
    m.move(t, true);
    samples.push([u.gas, u.brake, u.steer]);
    advance(
      c,
      { ...u, hand: t < 4 },
      net.contactPlane(c, bay.edge, cars[0]),
      true,
    );
    m.check(c, turn, false);
  }
  console.log(m.attempt);
  assert.ok(m.attempt.done);
  return samples;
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
    page.screenshot({ path: ".cache/merge-" + name + ".png" });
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

  if (process.argv[3])
    assert.ok(
      await page.locator('script[src*="' + process.argv[3] + '"]').count(),
    );
  await click("academy");
  await click("lesson:8");
  await photo("setup");
  await click("mergeDemo");
  await prompt("Observa y señaliza");
  await prompt("Deja pasar");
  await photo("row");
  await page.keyboard.press("c");
  await page.waitForTimeout(4800);
  await photo("mirror");
  await prompt("Espera a que se aleje");
  await photo("pass");
  await page.keyboard.press("c");
  await prompt("Vigila el frontal");
  await page.waitForTimeout(4600);
  await photo("depart");
  await prompt("Incorporación completada");
  await photo("lane");
  await click("mergePractice");
  assert.match(await page.locator("#street").innerText(), /Hoya del Enamorado/);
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

  await prompt("Observa y señaliza");
  await page.keyboard.press("z");
  await prompt("Deja pasar");
  await page.keyboard.press("Space");
  await prompt("Comprueba el ángulo muerto");
  await prompt("Vigila el frontal");
  await page.waitForTimeout(5200);
  await photo("rain");
  await prompt("Cancela el intermitente");
  await page.keyboard.press("z");
  await prompt("Incorporación completada");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 540));
  assert.match(report, /Hoya del Enamorado · Incorporación completada/);
  assert.match(report, /Intermitente previo/);
  assert.match(report, /Margen mínimo al coche de delante 3[0-9] cm/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");

  await prompt("Observa y señaliza");
  await page.keyboard.press("Space");
  await page.keyboard.down("w");
  await prompt("Faltó esperar");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(await page.locator("dialog").innerText(), /Faltó esperar/);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
