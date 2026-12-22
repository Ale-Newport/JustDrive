import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 860 },
  });
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 320));
  });
  page.setDefaultTimeout(90000);
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled");
  for (const [i, name] of [
    "Estadio de Gran Canaria",
    "Gran Canaria Arena",
  ].entries()) {
    await page.click("#place");
    await page.getByText(name, { exact: true }).first().waitFor();
    await click("venue:" + i);
    assert.match(
      await page.locator("#street").innerText(),
      /Matías Vega Guerra/,
    );
    if (i === 1) {
      await page.fill("#query", name);
      await page.locator("#matches button").first().click();
    }
    await page.screenshot({ path: ".cache/venue-map-" + i + ".png" });
    await page.click("#go");
    await page.waitForSelector("#streetNow:not(:empty)");
    await page.keyboard.press("c");
    await page.keyboard.press("c");
    await page.keyboard.down("w");
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").innerText) > 23,
    );
    await page.keyboard.up("w");
    await page.keyboard.down("s");
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").innerText) === 0,
    );
    await page.keyboard.up("s");
    await page.mouse.move(680, 460);
    await page.mouse.down();
    await page.mouse.move(i ? 805 : 780, 430, { steps: 10 });
    await page.waitForTimeout(600);
    const street = await page.locator("#streetNow").innerText();
    console.log(name, street, await page.locator("#modeNow").innerText());
    assert.match(street, /Matías Vega Guerra/);
    await page.screenshot({ path: ".cache/venue-" + i + ".jpg", quality: 94 });
    await page.mouse.up();
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    await click("close");
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
