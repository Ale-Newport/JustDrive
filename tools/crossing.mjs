import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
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
    page.screenshot({ path: ".cache/cross-" + name + ".png" });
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
  await page.click("#place");
  await click("venue:2");
  assert.match(await page.locator("#street").innerText(), /Hoya del Enamorado/);
  await page.fill("#query", "Juan Pablo II");
  const place = page.locator("#matches button").first();
  assert.match(await place.innerText(), /Parque Juan Pablo II/);
  await place.click();
  await photo("map");
  await click("academy");
  await click("lesson:9");
  await photo("setup");
  await click("crossDemo");
  await prompt("Observa el paso");
  await photo("begin");
  await prompt("Frena progresivamente");
  await prompt("Mantén el freno");
  assert.equal(await page.locator("#speed").innerText(), "0");
  await page.keyboard.press("c");
  await page.waitForTimeout(5370);
  await photo("walker");
  await prompt("Paso despejado");
  await prompt("Paso completado");
  await photo("clear");
  await click("crossPractice");
  await page.click("#go");
  await prompt("Observa el paso");
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 750),
  );
  const advance = async (ms) => {
    for (let n = 0; n < ms; n += 100)
      await page.clock.fastForward(Math.min(100, ms - n));
  };
  await page.keyboard.down("w");
  await advance(3000);
  await page.keyboard.up("w");
  await advance(3400);
  await page.keyboard.down("s");
  await advance(3500);
  await photo("wait");
  await prompt("Mantén el freno");
  await advance(4150);
  await photo("road");
  await advance(6700);
  await prompt("Paso despejado");
  await page.keyboard.up("s");
  await page.keyboard.down("w");
  await advance(3000);
  await page.keyboard.up("w");
  await page.keyboard.down("s");
  await advance(1800);
  await page.clock.resume();
  await prompt("Paso completado");
  await page.keyboard.up("s");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 540));
  assert.match(report, /Paso de peatones · Objetivo completado/);
  assert.match(report, /Espera en parado/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Observa el paso");
  await page.keyboard.down("w");
  await page.waitForTimeout(3000);
  await page.keyboard.up("w");
  await prompt("Has rebasado la línea");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    /Línea rebasada antes de tiempo/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
