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
const rain = process.argv.includes("--rain");
const signals = process.argv.includes("--signals");
const change = process.argv.includes("--change");
const shot = signals
  ? ".cache/signal-"
  : change
    ? ".cache/change-"
    : rain
      ? ".cache/rain-"
      : ".cache/parking-";
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(45000);
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const tap = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .tap();
  const control = (name) => page.locator('[data-touch="' + name + '"]');
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled");
  await tap("academy");
  await tap(
    signals
      ? "lesson:11"
      : change
        ? "lesson:14"
        : rain
          ? "lesson:23"
          : "lesson:15",
  );
  await tap(
    signals
      ? "signalPractice"
      : change
        ? "changePractice"
        : rain
          ? "rainPractice"
          : "parkPractice",
  );
  await page.tap("#go");
  if (signals) {
    await control("hand").tap();
    await page
      .locator("#nav")
      .filter({ hasText: /Arranca|Ámbar|Rojo/ })
      .waitFor();
  } else if (change) {
    await control("leftTurn").tap();
    assert.equal(
      await control("leftTurn").getAttribute("aria-label"),
      "Intermitente izquierdo",
    );
    await control("leftTurn").tap();
    await page
      .locator("#nav")
      .filter({ hasText: /Arranca|Observa el espejo/ })
      .waitFor();
  } else if (rain) {
    await control("lights").tap();
    await control("wiper").tap();
    await page
      .locator("#nav")
      .filter({ hasText: "Observa el carril bici" })
      .waitFor({ timeout: 8000 });
  } else {
    await page.waitForSelector("#mini.parking");
    await control("rightTurn").tap();
    await control("reverse").tap();
    await page.locator("#gear").filter({ hasText: "R" }).waitFor();
  }
  await page.screenshot({ path: shot + "mobile.png" });
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(500);
    const controls = await page.locator("[data-touch]").evaluateAll((buttons) =>
      buttons.map((b) => {
        const r = b.getBoundingClientRect();
        return [
          b.dataset.touch,
          document.elementFromPoint(
            r.left + r.width / 2,
            r.top + r.height / 2,
          ) === b,
        ];
      }),
    );
    console.log(viewport, controls);
    assert.ok(
      controls.length >= (rain ? 6 : 8) &&
        controls.every(([, active]) => active),
    );
  }
  await page.screenshot({ path: shot + "landscape.png" });
  if (!rain && !change && !signals) {
    await control("hand").tap();
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").innerText) > 0,
      null,
      { timeout: 5500 },
    );
  }
  await page.tap("#pause");
  await page.tap("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(await page.locator("dialog").innerText(), /Objetivo pendiente/);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
