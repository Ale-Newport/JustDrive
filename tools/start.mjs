import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { success } from "../core/start-lesson.ts";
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
      path: ".cache/start-" + name + ".png",
    });
  const prompt = async (text) => {
    await page
      .locator("#nav")
      .filter({ hasText: text })
      .waitFor({ timeout: 90000 });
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

  await click("lesson:3");
  await photo("setup");
  await click("startDemo");
  await prompt("Selecciona punto muerto");
  await page.keyboard.press("c");
  await prompt("Pulsa I");
  await photo("demo");
  await prompt("Engrana primera");
  await photo("idle");
  await prompt(success);
  await click("startPractice");
  await page.click("#go");
  await prompt("Mantén el freno y pisa");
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
  await key.down("s");
  await key.down("ShiftLeft");
  await advance(400);
  await key.press("n");
  await advance(250);
  assert.match(await nav(), /Pulsa I/);
  await key.press("i");
  await advance(300);
  assert.match(await nav(), /Arrancando/);
  assert.equal(await speed(), 0);
  assert.match(await page.innerText("#sliding"), /V · [1-9]\d+ A/);
  await photo("crank");
  await until(async () => /Engrana primera/.test(await nav()));
  await key.press("e");
  await advance(300);
  await key.press("Space");
  await advance(300);
  await key.up("s");
  await advance(300);
  await key.up("ShiftLeft");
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
  assert.match(report, /Arranque · 717 ms · Tensión mínima/);
  assert.match(report, /Energía eléctrica 752 J/);
  await photo("report");
  await key.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Mantén el freno y pisa");
  await pause();
  await key.down("s");
  await key.down("ShiftLeft");
  await advance(450);
  await key.press("i");
  await advance(250);
  await key.up("ShiftLeft");
  await key.up("s");
  assert.match(await finish(), /Selecciona punto muerto/);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
