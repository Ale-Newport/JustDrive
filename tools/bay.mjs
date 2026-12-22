import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { success } from "../core/reverse-bay.ts";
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
  page.setDefaultTimeout(210000);
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled");
  const photo = (name) =>
    page.screenshot({
      path: ".cache/bay-" + name + ".png",
    });
  const prompt = async (text) => {
    await page
      .locator("#nav")
      .filter({ hasText: text })
      .waitFor({ timeout: 210000 });
    console.log(
      await page.locator("#modeNow").innerText(),
      await page.locator("#nav").innerText(),
      await page.locator("#speed").innerText(),
    );
  };
  if (process.argv[3])
    assert.ok(
      await page.locator('script[src*="' + process.argv[3] + '"]').count(),
    );
  await click("academy");

  await click("lesson:16");
  await photo("setup");
  await click("bayDemo");
  await prompt("Retrocede sin acelerar");
  await page.waitForSelector("#mini.parking");
  assert.match(await page.innerText("#streetNow"), /Siete Palmas/);
  await photo("demo");
  await page.keyboard.press("c");
  await prompt(success);
  assert.equal(await page.innerText("#speed"), "0");
  await photo("cab");
  await click("bayPractice");
  await page.click("#go");
  await prompt("Pisa el freno y selecciona R");
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 750),
  );
  const advance = async (ms) => {
    for (let i = 0; i < ms; i += 100)
      await page.clock.fastForward(Math.min(100, ms - i));
  };
  await page.keyboard.down("s");
  await advance(500);
  await page.keyboard.press("r");
  await advance(400);
  assert.match(await page.innerText("#nav"), /suelta el freno de mano/);
  await page.keyboard.press("Space");
  await advance(300);
  assert.match(await page.innerText("#nav"), /Suelta el freno poco a poco/);
  await page.keyboard.up("s");
  let braking = false;
  for (let i = 0; i < 90; i++) {
    await advance(100);
    const p = await page.innerText("#nav");
    if (i === 22) await photo("practice");
    if (i % 10 === 0 || p.startsWith("Frena")) console.log(i, p);
    if (p.startsWith("Frena")) {
      braking = true;
      break;
    }
  }
  assert.ok(braking);
  await advance(215);
  await page.keyboard.down("s");
  await advance(900);
  console.log(await page.innerText("#nav"));
  assert.match(await page.innerText("#nav"), /Selecciona P/);
  await page.keyboard.press("p");
  await advance(1200);
  await page.keyboard.up("s");
  await page.clock.resume();
  await prompt(success);
  assert.equal(await page.innerText("#speed"), "0");
  assert.equal(await page.innerText("#gear"), "P");
  await photo("parked");
  await page.keyboard.press("Escape");
  assert.match(await page.innerText("#telemetry"), /Convertidor al ralentí/);
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 540));
  assert.ok(report.includes("Siete Palmas · " + success));
  assert.match(report, /Margen lateral/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await photo("report");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Pisa el freno y selecciona R");
  await page.keyboard.down("w");
  await prompt("Repite sin acelerar");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(await page.locator("dialog").innerText(), /Repite sin acelerar/);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
