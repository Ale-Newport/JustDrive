import { _electron as electron } from "playwright-core";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
const app = await electron.launch({
  executablePath: resolve(process.argv[2]),
  args: [
    "--disable-background-networking",
    "--user-data-dir=" + mkdtempSync(resolve(".cache/fleet-")),
  ],
});
const results = [],
  issues = [];
try {
  const page = await app.firstWindow();
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  page.setDefaultTimeout(45000);
  await page.waitForSelector("#go:enabled");
  await page.setViewportSize({ width: 1440, height: 900 });
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  for (let i = 0; i < 12; i++) {
    await page.click("#model");
    await click("car:" + i);
    await click("weather");
    await click("weatherSet:" + (i % 5));
    const car = await page.locator("#model").innerText(),
      weather = await page.locator("#weather").innerText();
    await page.click("#go");
    await page.waitForSelector("#streetNow:not(:empty)");
    const manual = car.includes("Manual");
    if (manual) {
      await page.keyboard.down("ShiftLeft");
      await page.waitForTimeout(500);
      await page.keyboard.press("e");
      await page.waitForTimeout(300);
    }
    await page.keyboard.down("w");
    if (manual) {
      await page.waitForTimeout(250);
      await page.keyboard.up("ShiftLeft");
    }
    await page.waitForTimeout(2700);
    await page.keyboard.up("w");
    const speed = Number(await page.locator("#speed").innerText());
    assert.ok(speed > 5, car + " " + speed);
    await page.keyboard.press("c");
    if (i % 5 === 2) await page.keyboard.press("v");
    await page.waitForTimeout(950);
    if (manual) await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("s");
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").innerText) === 0,
    );
    await page.keyboard.up("s");
    if (manual) await page.keyboard.up("ShiftLeft");
    await page.keyboard.press("Escape");
    const reading = await page.locator("#telemetry").innerText();
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    const report = await page.locator("dialog").innerText();
    assert.match(report, /Informe de sesión/);
    await click("close");
    await page.waitForSelector("#go:enabled");
    assert.equal(await page.locator("#view").count(), 0);
    results.push({ car, weather, manual, speed, reading });
    console.log(i, car.split("\n")[0], weather, speed, reading);
  }
  await click("progress");
  await page.waitForSelector('[data-go="report:11"]');
  assert.equal(new Set(results.map((r) => r.car)).size, 12);
  assert.deepEqual(issues, []);
} finally {
  writeFileSync(
    ".cache/fleet.json",
    JSON.stringify({ results, issues }, null, 2),
  );
  await app.close();
}
