import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net } from "./load-network.mjs";
import { clamp } from "../core/network.ts";
import { vehicle, step, advance, cars } from "../core/vehicle.ts";
import { ChangeLesson } from "../core/change.ts";
import { changeSite } from "../core/fondos.ts";

// Record pedals and steering offline against the production terrain. The
// browser receives only Gamepad API readings and the indicator key.
function recording() {
  const course = net.withPassingCourse();
  const start = changeSite(net),
    wet = true;
  const c = vehicle(0, net.point(start.edge, start.t, true)),
    u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 },
    l = new ChangeLesson(start.edge);
  let i = start.edge;
  const inputs = [];
  for (let n = 1; n < 32 * 120; n++) {
    const t = n * step,
      turn = l.drive(c, u, t);
    if (n % 12 === 1) i = net.nearest(c, 35, false, i).edge;
    l.move(c);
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
      course.contactPlane(c, i, cars[0]),
      wet,
      false,
      false,
    );
    l.check(c, turn, false);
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
    page.screenshot({ path: ".cache/change-" + name + ".png" });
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
  await page.click("#place");
  await click("venue:9");
  assert.match(await page.locator("#street").innerText(), /Fondos del Segura/);
  await photo("map");
  await click("academy");
  await click("lesson:14");
  assert.match(await page.innerText("dialog"), /Circuito simulado/);
  await photo("setup");
  await click("changeDemo");
  await prompt("Arranca");
  assert.match(await page.innerText("#streetNow"), /Circuito simulado/);
  await photo("begin");
  await prompt("Observa el espejo");
  await page.keyboard.press("c");
  await page.waitForTimeout(6200);
  await photo("mirror");
  await prompt("Espera a que haya espacio");
  await photo("pass");
  await page.keyboard.press("c");
  await prompt("Cambia al carril");
  await prompt("Endereza");
  await photo("enter");
  await prompt("Cambio de carril completado");
  await click("changePractice");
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
  await prompt("Arranca");
  await prompt("Observa el espejo");
  await prompt("Señaliza a la izquierda");
  await page.keyboard.press("z");
  await prompt("Cambia al carril");
  await prompt("Endereza");
  await photo("rain");
  await prompt("Cancela el intermitente");
  await page.keyboard.press("z");
  await prompt("Cambio de carril completado");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 540));
  assert.match(report, /Fondos del Segura · Cambio de carril completado/);
  assert.match(report, /Al cruzar la línea/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Arranca");
  await page.keyboard.down("w");
  await prompt("Observa el espejo");
  await page.keyboard.down("a");
  await prompt("Carril ocupado");
  await page.keyboard.up("a");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(await page.locator("dialog").innerText(), /Carril ocupado/);
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("academy");
  await click("lesson:14");
  await click("changeTraffic");
  for (let i = 0; i < 2; i++) {
    await page
      .locator("#streetNow")
      .filter({ hasText: "Circuito simulado" })
      .waitFor();
    await page.locator("#entry").waitFor({ state: "detached" });
    await photo("traffic-" + i);
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    assert.match(
      await page.innerText("dialog"),
      /Circuito simulado con tráfico/,
    );
    if (!i) await click("repeat");
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
