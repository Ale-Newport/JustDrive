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
  page.setDefaultTimeout(90000);
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled");
  const photo = (name) =>
    page.screenshot({
      path: ".cache/water-" + name + ".png",
    });
  if (process.argv[3])
    assert.ok(
      await page.locator('script[src*="' + process.argv[3] + '"]').count(),
    );
  await click("settings");
  await page.locator('[data-key="quality"]').selectOption("2");
  await page.keyboard.press("Escape");
  await click("weather");
  await click("water");
  await photo("setup");
  await click("waterSet:2");
  assert.match(await page.innerText("#weather"), /Lluvia · 2 mm/);
  await page.reload();
  await page.waitForSelector("#go:enabled");
  assert.match(await page.innerText("#weather"), /Lluvia · 2 mm/);
  await click("traffic");
  await click("trafficSet:0");
  const ready = async () => {
    await page.waitForSelector("#streetNow:not(:empty)");
    await page.locator("#entry").waitFor({ state: "detached" });
    await page
      .locator("#modeNow")
      .filter({ hasText: /Agua [0-2]\.\d mm/ })
      .waitFor();
    assert.match(await page.innerText("#streetNow"), /Hoya del Enamorado/);
  };
  await page.click("#go");
  await ready();
  const key = page.keyboard;
  const waitForSpeed = async (limit) =>
    page.waitForFunction((speed) => {
      const v = Number(document.querySelector("#speed").textContent);
      return speed ? v >= speed : v === 0;
    }, limit);
  await key.press("l");
  await key.down("w");
  await waitForSpeed(19);
  await photo("exterior");
  await key.up("w");
  await key.down("s");
  await waitForSpeed(0);
  await key.press("c");
  await page.waitForTimeout(350);
  await photo("glass");
  await key.press("v");
  await page.locator("#status").filter({ hasText: "Limpia" }).waitFor();
  await page.waitForTimeout(315);
  await photo("blades");
  await key.press("v");
  await page.waitForTimeout(1350);
  assert.doesNotMatch(await page.innerText("#status"), /Limpia/);
  await photo("parked");
  console.log(await page.innerText("#modeNow"));
  await key.press("Escape");
  assert.match(await page.innerText("#telemetry"), /Agua por rueda/);
  await key.up("s");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 540));
  assert.match(report, /Lluvia · Hasta 2 mm/);
  assert.match(report, /Resistencia máxima del agua [1-9]/);
  await photo("report");
  await key.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("weather");
  await click("weatherSet:0");
  assert.equal(await page.innerText("#weather"), "Despejado");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await ready();
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
