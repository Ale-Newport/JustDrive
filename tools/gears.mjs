import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { success } from "../core/gear-lesson.ts";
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
      path: ".cache/gears-" + name + ".png",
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

  await click("lesson:6");
  await photo("setup");
  await click("gearDemo");
  await prompt("Suelta el embrague en primera");
  await page.keyboard.press("c");
  await prompt("Acelera en primera");
  await photo("demo");
  await prompt("Suelta el embrague en segunda");
  await prompt(success);
  await click("gearPractice");
  await page.click("#go");
  await prompt("Pisa el embrague");
  const pause = async () =>
    page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 750));
  await pause();
  const advance = async (ms = 100) => {
    for (let n = 0; n < ms; n += 100)
      await page.clock.fastForward(Math.min(100, ms - n));
  };
  const key = page.keyboard;
  const speed = async () => Number(await page.innerText("#speed"));
  const nav = async () => page.innerText("#nav");
  const until = async (test) => {
    for (let i = 0; i < 60; i++) {
      if (await test()) return console.log(i, await speed(), await nav());
      await advance();
    }
    throw Error((await speed()) + " · " + (await nav()));
  };
  const change = async (k) => {
    await key.down("ShiftLeft");
    await advance(300);
    await key.press(k);
    await advance(100);
    if (k === "e" && (await speed()) > 0) await photo("engage");
    await advance(200);
    await key.up("ShiftLeft");
  };
  await change("e");
  await until(async () => /Acelera en primera/.test(await nav()));
  await key.down("w");
  await until(async () => (await speed()) >= 20);
  await key.up("w");
  await change("e");
  await advance(800);
  assert.equal(await page.innerText("#gear"), "2");
  await key.down("w");
  await until(async () => (await speed()) >= 25);
  await key.up("w");
  await until(async () => /frena suavemente/.test(await nav()));
  await photo("second");
  // Tap the service brake. Keep the pedal response and pressure dynamics in the loop.
  for (let taps = 0; taps < 5 && (await speed()) > 21; taps++) {
    await key.down("s");
    await advance(150);
    await key.up("s");
    await advance(360);
  }
  await until(async () => /Pisa el embrague para reducir/.test(await nav()));
  await change("q");
  await advance(600);
  await key.down("w");
  await advance(180);
  await key.up("w");
  await until(async () => (await nav()) === success);
  assert.equal(await page.innerText("#gear"), "1");
  await photo("goal");
  const finish = async () => {
    await page.clock.resume();
    await key.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    return page.locator("dialog").innerText();
  };
  const report = await finish();
  console.log(report.slice(0, 540));
  assert.ok(report.includes("Hoya del Enamorado · " + success));
  assert.match(report, /Reducción a primera/);
  assert.match(
    report,
    /Sincronizador · [1-9]\d+ ms · Calor estimado [1-9]\d+ J/,
  );
  await photo("report");
  await key.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Pisa el embrague");
  await pause();
  await key.down("ShiftLeft");
  await advance(230);
  await key.press("e");
  await advance(240);
  await key.press("e");
  await advance(300);
  await key.up("ShiftLeft");
  assert.match(await finish(), /Completa 3 m en primera/);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
