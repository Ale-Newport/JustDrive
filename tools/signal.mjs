import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net } from "./load-network.mjs";
import { clamp } from "../core/network.ts";
import { vehicle, step, advance, cars } from "../core/vehicle.ts";
import { SignalLesson } from "../core/light-lesson.ts";
import { signalSite } from "../core/lights.ts";

const night = process.argv.includes("--night");
const success = night
  ? "Conducción nocturna completada"
  : "Semáforo completado";
// Record pedals and steering offline against the production terrain. The
// browser receives only Gamepad API readings.
function recording() {
  const start = signalSite(net, night),
    wet = true;
  const c = vehicle(0, net.point(start.edge, start.t, true)),
    u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 },
    l = new SignalLesson(net, night);
  let i = start.edge;
  const inputs = [];
  for (let n = 1; n < 37 * 120; n++) {
    const t = n * step;
    l.drive(c, u, t);
    if (n % 12 === 1) i = net.nearest(c, 35, false, i).edge;
    l.move(t);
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
    l.check(c, t, false, true);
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
  await page.goto(
    process.argv.slice(2).find((arg) => !arg.startsWith("--")) ||
      "http://127.0.0.1:5173/",
  );
  await page.waitForSelector("#go:enabled");
  const photo = (name) =>
    page.screenshot({
      path: (night ? ".cache/night-" : ".cache/signal-") + name + ".png",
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
  if (night) {
    await click("time");
    await page.fill("#solarDate", "2026-06-21");
    await page.locator('[data-key="hour"]').fill("20");
    await page.keyboard.press("Tab");
    assert.match(await page.innerText("#sunInfo"), /21.06.2026 · 20:00/);
    assert.doesNotMatch(await page.innerText("#sunInfo"), /Luces de cruce/);
    await page.fill("#solarDate", "2026-12-21");
    await page.keyboard.press("Tab");
    assert.match(await page.innerText("#sunInfo"), /Luces de cruce/);
    await click("dawn");
    assert.match(await page.innerText("#sunInfo"), /08:01/);
    await click("dusk");
    assert.match(await page.innerText("#sunInfo"), /17:59/);
    await click("close");
  }
  await page.click("#place");
  await click("venue:10");
  assert.match(await page.locator("#street").innerText(), /Hoya del Enamorado/);
  await photo("map");
  await click("academy");
  await click(night ? "lesson:22" : "lesson:11");
  await photo("setup");
  await click(night ? "nightDemo" : "signalDemo");
  await prompt("Arranca");
  await photo("begin");
  await prompt("Ámbar");
  await photo("amber");
  await prompt("Rojo");
  await page.keyboard.press("c");
  await prompt("Espera al peatón");
  await photo("pass");
  await prompt("Mantén el freno");
  await photo("stop");
  await page.keyboard.press("c");
  await prompt("Comprueba el paso y avanza");
  await prompt(success);
  await click(night ? "nightPractice" : "signalPractice");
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
  if (night) {
    await prompt("Enciende");
    await page.keyboard.press("l");
    await prompt("suelta el freno");
    await page.keyboard.press("Space");
    await page.keyboard.press("v");
  }
  await prompt("Arranca");
  await prompt("Rojo");
  await prompt("Espera al peatón");
  await photo("rain");
  await prompt("Mantén el freno");
  await prompt(success);
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 540));
  assert.ok(report.includes("Hoya del Enamorado · " + success));
  if (night) {
    assert.match(report, /luces de cruce/);
    assert.match(report, /21.12.2026 · 22:00/);
  }
  assert.match(report, /distancia a la línea/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  if (night) {
    await prompt("Enciende");
    await page.keyboard.press("Space");
  } else await prompt("Arranca");
  await page.keyboard.down("w");
  await prompt(night ? "sin luces de cruce" : "Superaste los 30");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    night ? /sin luces de cruce/ : /Superaste los 30/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
