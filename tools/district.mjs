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
  await click("settings");
  await click("controls");
  await click("calibrate");
  await page.waitForSelector("#live:not(:empty)");
  await page.selectOption("#function", "gear3");
  await click("controls");
  await click("close");
  await page.click("#place");
  await click("flip");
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
  await page.screenshot({ path: ".cache/crossing.png" });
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
