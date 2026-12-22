import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const url = process.argv[2] || "http://127.0.0.1:5173/";
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 808 },
  });
  const errors = [];
  page.setDefaultTimeout(150000);
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(url);
  await page.waitForSelector("#go:enabled");
  if (process.argv[3])
    assert.ok(
      await page.locator('script[src*="' + process.argv[3] + '"]').count(),
    );
  for (const id of [18, 19]) {
    await page.click("#place");
    await click("venue:" + id);
    assert.match(await page.innerText("#street"), /Hoya de la Gallina/i);
    await click("time");
    await page.locator("#solarDate").fill("2026-12-21");
    await page.locator('[data-key="hour"]').fill("17");
    await page.locator('[data-key="minute"]').fill("54");
    await page.keyboard.press("Tab");
    await page.locator('[data-key="solarRate"]').selectOption("3");
    assert.doesNotMatch(await page.innerText("#sunInfo"), /Luces de cruce/);
    await page.getByRole("button", { name: "Aplicar", exact: true }).click();
    assert.equal(await page.innerText("#hour"), "17:54");
    console.log("Salida", id);
    await click("weather");
    await click("wind");
    await click("windSet:3");
    await click("traffic");
    await click("trafficSet:3");
    await page.click("#go");
    await page.waitForSelector("#streetNow:not(:empty)");
    const road = await page.innerText("#streetNow");
    console.log("En carretera", road, await page.innerText("#status"));
    assert.match(road, /Hoya de la Gallina/i);
    await page.locator("#status").filter({ hasText: "Poca luz" }).waitFor();
    await page.keyboard.press("l");
    await page
      .locator("#status")
      .filter({ hasText: / · Cruce( · |$)/ })
      .waitFor();
    console.log(
      road,
      await page.innerText("#status"),
      await page.innerText("#modeNow"),
    );
    assert.match(await page.innerText("#modeNow"), /km\/h/);
    await page.keyboard.down("w");
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").innerText) > 11,
    );
    await page.keyboard.up("w");
    await page.keyboard.down("s");
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").innerText) === 0,
    );
    await page.keyboard.up("s");
    await page.screenshot({ path: ".cache/clock-drive-" + id + ".png" });
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    const report = await page.innerText("dialog");
    assert.match(report, /21\/12\/2026 · 17:54 · Reloj 60×/);
    assert.match(report, /Rachas del oeste/);
    console.log(report.slice(0, 154));
    await page.keyboard.press("Escape");
  }
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  await click("repeat");
  await page.locator("#status").filter({ hasText: "Poca luz" }).waitFor();
  console.log("Repetición", await page.innerText("#status"));
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
}
