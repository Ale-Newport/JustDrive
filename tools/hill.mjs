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
  await click("academy");
  await click("lesson:17");
  await page.getByText("Subida estimada", { exact: false }).first().waitFor();
  const description = await page.locator("dialog").innerText();
  console.log(description);
  assert.match(description, /Hoya del Enamorado/);
  await page.screenshot({ path: ".cache/hill-setup.png" });
  await click("hillDemo");
  await page.locator("#modeNow").filter({ hasText: "Demostración" }).waitFor();
  await page
    .locator("#nav")
    .filter({ hasText: "10 m completados · Retroceso 0 cm" })
    .waitFor({ timeout: 20000 });
  await page.screenshot({ path: ".cache/hill-demo.png" });
  await page
    .locator("dialog[open]")
    .filter({ hasText: "Ver demostración" })
    .waitFor();
  assert.equal(await page.locator("dialog").innerText(), description);
  await click("close");
  await page.click("#go");
  await page.waitForSelector("#streetNow:not(:empty)");
  await page.waitForTimeout(1400);
  assert.equal(await page.locator("#speed").innerText(), "0");
  await page.keyboard.down("ShiftLeft");
  await page.waitForTimeout(420);
  await page.keyboard.press("e");
  await page.keyboard.down("Space");
  await page.keyboard.down("w");
  await page.waitForTimeout(260);
  await page.keyboard.up("ShiftLeft");
  await page.waitForTimeout(155);
  await page.keyboard.up("Space");
  await page.waitForFunction(
    () => Number(document.querySelector("#speed").innerText) > 6,
    null,
    { timeout: 8500 },
  );
  await page
    .getByText("10 m completados", { exact: false })
    .first()
    .waitFor({ timeout: 15000 });
  await page.keyboard.up("w");
  await page.keyboard.down("ShiftLeft");
  await page.keyboard.down("s");
  await page.waitForFunction(
    () => Number(document.querySelector("#speed").innerText) === 0,
  );
  await page.screenshot({ path: ".cache/hill-end.png" });
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 400));
  assert.match(report, /10 m completados · retroceso máximo \d+ cm/);
  assert.match(report, /0 calados/);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
