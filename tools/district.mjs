import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  mkdirSync(".cache", { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1380, height: 820 },
  });
  page.setDefaultTimeout(75000);
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") issues.push(msg.text().slice(0, 320));
  });
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]')
      .first()
      .click();
  await page.waitForSelector("#go:enabled");
  await click("layers");
  const photo = page.waitForResponse((r) =>
    r.url().includes("palmas/palmas.jpg"),
  );
  await click("aerial");
  const layer = await photo;
  assert.ok(layer.ok());
  await layer.finished();
  await page.waitForTimeout(450);
  await page.screenshot({ path: ".cache/ortho-map.png" });
  await click("settings");
  await click("controls");
  await click("calibrate");
  await page.waitForSelector("#live:not(:empty)");
  await page.selectOption("#function", "gear3");
  await click("controls");
  await click("close");
  const rain = process.argv.includes("--rain");
  if (rain) {
    await click("weather");
    await click("weatherSet:2");
  }
  const bearing = () =>
    page
      .locator("#pin")
      .evaluate((p) => parseFloat(p.style.getPropertyValue("--heading")));
  const first = await bearing();
  await page.click("#place");
  await click("flip");
  assert.ok(Math.abs(Math.abs(first - (await bearing())) - Math.PI) < 0.001);
  await page.click("#go");
  await page.waitForSelector("#streetNow:not(:empty)");
  await page.keyboard.press("c");
  await page.keyboard.down("w");
  await page.waitForFunction(() =>
    document.querySelector("#modeNow").textContent.includes("0.04 km"),
  );
  await page.keyboard.up("w");
  await page.keyboard.down("s");
  await page.waitForFunction(
    () => Number(document.querySelector("#speed").innerText) === 0,
  );
  await page.waitForTimeout(250);
  console.log(await page.locator("#modeNow").innerText());
  await page.screenshot({
    path: rain ? ".cache/lluvia.png" : ".cache/crossing.png",
  });
  if (rain) {
    await page.keyboard.press("v");
    await page.getByText("Limpia", { exact: false }).first().waitFor();
    await page.waitForTimeout(600);
    await page.screenshot({ path: ".cache/limpia.png" });
  }
  assert.match(
    await page.locator("#streetNow").innerText(),
    /Hoya del Enamorado/,
  );
  await page.keyboard.up("s");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.deepEqual(issues, []);
} finally {
  console.log(issues.slice(0, 4));
  await browser.close();
}
