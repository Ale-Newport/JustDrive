import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { success, MotorwayLesson, motorwaySite } from "../core/motorway.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { net } from "./load-network.mjs";

// Exercise the stock input path in the second run. Only the three analogue
// control values are sent to the browser. No car poses or test hooks.
function controls() {
  const lesson = new MotorwayLesson(net);
  const { t, edge: start } = motorwaySite(net);
  const c = vehicle(0, net.point(start, t, true));
  const u = { gas: 0, brake: 0, steer: 0, hand: false, clutch: 0 };
  const samples = [];
  let edge = start;
  for (let j = 1; j <= 120 * 34; j++) {
    if (lesson.drive(c, u, j * step)) break;
    if (j % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
    lesson.move();
    samples.push([u.gas, u.brake, u.steer]);
    advance(c, u, net.contactPlane(c, edge, cars[0]));
    lesson.check(c);
  }
  assert.ok(lesson.attempt.done, lesson.attempt.error);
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
  page.setDefaultTimeout(210000);
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled");
  const photo = (name) =>
    page.screenshot({
      path: ".cache/motorway-" + name + ".png",
    });
  const prompt = async (text) => {
    try {
      await page
        .locator("#nav")
        .filter({ hasText: text })
        .waitFor({ timeout: 110000 });
    } catch (error) {
      console.log(
        "Último estado",
        await page
          .locator("body")
          .innerText()
          .then((s) => s.slice(0, 420)),
      );
      await photo("timeout");
      throw error;
    }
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

  await click("lesson:19");
  await photo("setup");
  await click("motorDemo");
  await prompt("Ramal");
  await page.keyboard.press("c");
  await prompt("Turismo a la izquierda");
  await photo("demo");
  await prompt("Sigue la curva");
  await photo("bend");
  await prompt(success);
  await photo("exit");
  await click("motorPractice");
  await page.click("#go");
  await prompt("Suelta el freno de mano");
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 430),
  );
  await page.keyboard.down("Space");
  await page.clock.fastForward(52);
  await page.keyboard.up("Space");
  await page.evaluate((samples) => {
    let tick = 0;
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => {
        const [gas, brake, steer] = samples[tick++] ?? [0, 1, 0];
        return [
          {
            axes: [steer * 0.92 + Math.sign(steer) * 0.08, 0, 0, 0],
            buttons: [0, 0, 0, 0, 0, 0, brake, gas].map((value) => ({ value })),
          },
        ];
      },
    });
  }, controls());
  await page.clock.resume();
  await prompt(
    /Ramal · Máx|50–80 km\/h|Turismo a la izquierda|Continúa por la derecha|Sigue la curva|Reduce antes|Respeta|Mantén la carrocería|Enlace completado/,
  );
  // Timing on the handbrake changes when the car on the left is nearest.
  // Its warning can take priority over the speed cue throughout the ramp.
  await prompt(
    /50–80 km\/h|Turismo a la izquierda|Continúa por la derecha|Sigue la curva|Reduce antes|Respeta|Mantén la carrocería|Enlace completado/,
  );
  await photo("practice");
  await prompt(
    /Enlace completado|Respeta|Mantén la carrocería|Reduce antes|Repite sin|Deja dos/,
  );
  assert.equal(await page.innerText("#nav"), success);
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 740));
  assert.ok(report.includes("Ramal sur · " + success));
  assert.match(report, /Fin del cebreado/);
  assert.match(report, /Intervalo mínimo/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await photo("report");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Suelta el freno de mano");
  await page.keyboard.down("Space");
  await prompt("Ramal");
  await page.keyboard.up("Space");
  await page.keyboard.down("w");
  await prompt("Reduce antes de superar");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    /Reduce antes de superar/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
