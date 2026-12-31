import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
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
  if (process.argv[3])
    assert.equal(
      await page.locator('script[src*="' + process.argv[3] + '"]').count(),
      1,
    );
  await click("settings");
  const option = page.locator('input[data-key="hillAssist"]');
  assert.equal(await option.isChecked(), false);
  await option.check();
  await page.setViewportSize({ width: 390, height: 780 });
  await option.scrollIntoViewIfNeeded();
  assert.ok(
    await page
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth),
  );
  await page.screenshot({ path: ".cache/hill-settings.png" });
  await page.setViewportSize({ width: 1360, height: 808 });
  await click("close");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("settings");
  assert.ok(await option.isChecked());
  await click("close");

  // Pick exactly the same stretch and manual car as the lesson,
  // then change to free driving without changing the route origin.
  await click("academy");
  await click("lesson:17");
  await page.getByText("Subida estimada", { exact: false }).first().waitFor();
  assert.match(await page.locator("dialog").innerText(), /Hoya del Enamorado/);
  await click("close");
  await click("drive");
  await page.click("#go");
  await page.waitForSelector("#streetNow:not(:empty)");
  await page.waitForSelector("#entry", { state: "detached" });
  await page.keyboard.down("s");
  await page.keyboard.down("ShiftLeft");
  await page.waitForTimeout(720);
  await page.keyboard.press("e");
  await page.waitForTimeout(470);
  assert.equal(await page.locator("#speed").innerText(), "0");
  await page.keyboard.up("s");
  const status = page
    .locator("#status")
    .filter({ hasText: "Freno en pendiente" });
  await status.waitFor({ timeout: 4500 });
  assert.equal(await page.locator("#speed").innerText(), "0");
  await page.screenshot({ path: ".cache/hill-valve.png" });
  await status.waitFor({ state: "hidden", timeout: 5200 });
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const text = await page.locator("dialog").innerText();
  assert.match(text, /Ayuda en pendiente activada · Retenciones 1/);
  const download = page.waitForEvent("download");
  await click("json");
  const report = JSON.parse(
    readFileSync(await (await download).path(), "utf8"),
  );
  assert.equal(report.config.hillAssist, true);
  assert.equal(report.config.mode, 0);
  assert.equal(report.config.car, 1);
  assert.deepEqual(report.hillHolds, { uses: 1, steps: 180 });
  console.log(report.street, report.start, report.hillHolds);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
