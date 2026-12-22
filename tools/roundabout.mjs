import { JunctionLesson, junctionSite } from "../core/junction-lesson.ts";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { net } from "./load-network.mjs";
import { clamp } from "../core/network.ts";
import { vehicle, step, advance, cars } from "../core/vehicle.ts";
import { RingLesson, ringSite } from "../core/roundabout.ts";
import { YieldLesson } from "../core/yield-lesson.ts";
import { feriaSite } from "../core/feria-lanes.ts";
const junction = process.argv.includes("--alferez");
const feria = process.argv.includes("--feria");
const demo = junction ? "junction" : feria ? "yield" : "ring";
const success = junction
  ? "Giro completado"
  : feria
    ? "Cesión completada"
    : "Segunda salida completada";

// Record pedals and steering offline against the production terrain. The
// browser receives only Gamepad API readings and the indicator key.
function recording() {
  const start = junction
      ? junctionSite(net)
      : feria
        ? feriaSite(net)
        : ringSite(net),
    wet = true;
  const c = vehicle(0, net.point(start.edge, start.t, true)),
    u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 },
    l = junction
      ? new JunctionLesson(net)
      : feria
        ? new YieldLesson()
        : new RingLesson();
  let i = start.edge;
  const inputs = [];
  for (let n = 1; n < (junction ? 38 : 32) * 120; n++) {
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
      net.contactPlane(c, i, cars[0]),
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
    page.screenshot({ path: ".cache/" + demo + "-" + name + ".png" });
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
  await click(junction ? "venue:14" : feria ? "venue:13" : "venue:3");
  assert.match(
    await page.locator("#street").innerText(),
    junction ? /Alférez Provisional/ : /Hoya del Enamorado/,
  );
  await page.fill(
    "#query",
    junction
      ? "Alférez Provisional · Avenida de La Feria"
      : feria
        ? "Glorieta de Hoya del Enamorado y La Feria"
        : "Glorieta de Hoya",
  );
  const place = page.locator("#matches button").first();
  assert.match(
    await place.innerText(),
    junction || feria ? /La Feria/ : /Lomo San Lázaro/,
  );
  await place.click();
  await photo("map");
  await click("academy");
  await click(junction ? "lesson:10" : feria ? "lesson:12" : "lesson:13");
  await photo("setup");
  await click(demo + "Demo");
  await prompt("Reduce");
  await photo("begin");
  await prompt("Cede el paso");
  if (feria || junction)
    await page.waitForFunction(
      () => document.querySelector("#speed").innerText === "0",
    );
  else await page.waitForTimeout(5400);
  assert.equal(await page.locator("#speed").innerText(), "0");
  await photo("yield");
  await page.keyboard.press("c");
  await page.waitForTimeout(1900);
  await photo("driver");
  await prompt(junction ? "Comprueba ambos lados" : "Comprueba la izquierda");
  await prompt(
    junction
      ? "Gira a la derecha"
      : feria
        ? "Primera salida · Avenida"
        : "Mantén el exterior",
  );
  await photo("enter");
  await prompt(
    junction
      ? "Cancela el intermitente"
      : feria
        ? "Detente antes del paso"
        : "Sal por la derecha",
  );
  await photo("second");
  await prompt(success);
  await click(demo + "Practice");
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
  await prompt("Reduce");
  await prompt("Cede el paso");
  await prompt(junction ? "Comprueba ambos lados" : "Comprueba la izquierda");
  if (!feria && !junction) {
    await prompt("Mantén el exterior");
    await prompt("Indica a la derecha");
  }
  await page.keyboard.press("x");
  await prompt(
    junction
      ? "Cancela el intermitente"
      : feria
        ? "Detente antes del paso"
        : "Sal por la derecha",
  );
  if (junction) await page.keyboard.press("x");
  await photo("rain");
  await prompt(success);
  if (!junction) await page.keyboard.press("x");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 540));
  assert.match(
    report,
    junction
      ? /Alférez Provisional · Giro completado/
      : feria
        ? /La Feria · Cesión completada/
        : /Glorieta · Segunda salida completada/,
  );
  if (junction) assert.match(report, /Margen al STOP/);
  if (feria) assert.match(report, /Margen al paso/);
  assert.match(report, /Espera en parado/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Reduce");
  await page.keyboard.down("w");
  await prompt(
    junction ? "sin completar la parada" : "Entrada antes de que pasara",
  );
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    junction ? /sin completar la parada/ : /Entrada antes de que pasara/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
