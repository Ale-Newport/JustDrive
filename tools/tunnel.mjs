import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { success } from "../core/tunnel-lesson.ts";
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
      path: ".cache/gc23-" + name + ".png",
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

  await click("lesson:20");
  await photo("setup");
  await click("tunnelDemo");
  await prompt("Entrada en");
  assert.match(await page.innerText("#streetNow"), /GC-23/);
  await page.keyboard.press("c");
  await prompt("Mantén las luces");
  await photo("demo");
  await prompt(success);
  await photo("exit");
  await click("tunnelPractice");
  await page.click("#go");
  await prompt("Enciende las luces de cruce");
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 750),
  );
  const advance = async (ms = 100) => page.clock.fastForward(ms);
  await page.keyboard.press("l");
  await advance(150);
  assert.match(await page.innerText("#nav"), /Suelta el freno/);
  await page.keyboard.press("Space");
  await page.keyboard.press("c");
  const ride = async (steer) => {
    let turning = false;
    for (let i = 0; i < 360; i++) {
      const [v, nav] = await page.evaluate(() => [
        +document.querySelector("#speed").innerText,
        document.querySelector("#nav").innerText,
      ]);
      if (i % 30 === 0) console.log(i, v, nav);
      if (
        nav === success ||
        /Repite|desde antes|Mantén el coche|Deja al menos/.test(nav)
      )
        return nav;
      if (steer && i === 105) await photo("entry");
      if (steer && i === 213) await photo("practice");
      await page.keyboard[v < 34 ? "down" : "up"]("w");
      await page.keyboard[v > 40 ? "down" : "up"]("s");
      if (!turning && steer && /Entrada en [123] m/.test(nav)) {
        turning = true;
        console.log("D", i, v, nav);
        await page.keyboard.down("d");
        await advance(119);
        await page.keyboard.up("d");
      } else await advance();
    }
    throw new Error(await page.innerText("#nav"));
  };
  const nav = await ride(true);
  await page.keyboard.up("w");
  await page.keyboard.up("s");
  assert.equal(nav, success);
  await page.clock.resume();
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 600));
  assert.ok(report.includes("GC-23 · " + success));
  assert.match(report, /Intervalo mínimo estimado/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  await photo("report");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Enciende las luces de cruce");
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 750),
  );
  await page.keyboard.press("Space");
  assert.match(await ride(false), /Usa las luces de cruce desde antes/);
  await page.clock.resume();
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("dialog").innerText(),
    /Usa las luces de cruce desde antes/,
  );
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
