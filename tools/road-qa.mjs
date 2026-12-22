import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
// Verify an academy tour, the complete control path, saved report and a failed retry.
export async function roadQA(scenario) {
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
        path: ".cache/" + scenario.id + "-" + name + ".png",
      });
    const prompt = async (text) => {
      try {
        await page
          .locator("#nav")
          .filter({ hasText: text })
          .waitFor({ timeout: scenario.timeout ?? 110000 });
      } catch (error) {
        console.log(
          "Último estado",
          await page
            .locator("body")
            .innerText()
            .then((s) => s.slice(0, 420)),
        );
        await photo("timeout");
        throw error;
      }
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

    for (const [key, cues] of scenario.tours) {
      await click("lesson:" + scenario.index);
      await photo("setup-" + key);
      await click(key);
      for (const [message, label] of cues) {
        await prompt(message);
        if (scenario.seated) {
          assert.equal(await page.textContent("#cycle"), "Solo conductor");
          assert.ok(await page.isDisabled("#cycle"));
        }
        if (label === "start") await page.keyboard.press("c");
        else if (label) await photo(key + "-" + label);
      }
      await prompt(scenario.success);
      await photo(key + "-exit");
      if (key !== scenario.tours.at(-1)[0]) {
        await page.waitForSelector("dialog[open]");
        await page.keyboard.press("Escape");
        await click("academy");
      }
    }
    await click(scenario.practice);
    await page.click("#go");
    await prompt("Suelta el freno de mano");
    if (scenario.seated) {
      await page.keyboard.press("c");
      assert.ok(await page.isDisabled("#cycle"));
    }
    await page.clock.pauseAt(
      new Date((await page.evaluate(() => Date.now())) + 430),
    );
    await page.keyboard.down("Space");
    await page.clock.fastForward(52);
    await page.keyboard.up("Space");
    await page.evaluate((samples) => {
      let tick = 0,
        hand = false;
      Object.defineProperty(navigator, "getGamepads", {
        configurable: true,
        value: () => {
          const [gas, brake, steer, left = 0, right = 0, lever = false] =
            samples[tick++] ?? [0, 1, 0];
          if (hand !== lever) {
            hand = lever;
            window.dispatchEvent(
              new KeyboardEvent(hand ? "keydown" : "keyup", { code: "Space" }),
            );
          }
          return [
            {
              axes: [steer * 0.92 + Math.sign(steer) * 0.08, 0, 0, 0],
              mapping: "standard",
              buttons: [
                0,
                0,
                0,
                0,
                0,
                0,
                brake,
                gas,
                0,
                0,
                0,
                0,
                0,
                0,
                left,
                right,
              ].map((value) => ({
                value,
              })),
            },
          ];
        },
      });
    }, scenario.controls());
    await page.clock.resume();
    await prompt(scenario.moving);
    await photo("practice");
    await prompt(scenario.outcome);
    assert.equal(await page.innerText("#nav"), scenario.success);
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    const report = await page.locator("dialog").innerText();
    console.log(report.slice(0, 740));
    for (const item of scenario.summary) assert.ok(report.includes(item), item);
    assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
    await photo("report");
    await page.keyboard.press("Escape");
    await page.reload();
    await page.waitForSelector("#go:enabled");
    await click("progress");
    await click("report:0");
    assert.equal(await page.locator("dialog").innerText(), report);
    await click("repeat");
    await prompt("Suelta el freno de mano");
    await page.keyboard.down("Space");
    await prompt(scenario.moving);
    await page.keyboard.up("Space");
    await page.keyboard.down("w");
    await prompt("Reduce antes de superar");
    await page.keyboard.up("w");
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    assert.match(
      await page.locator("dialog").innerText(),
      /Reduce antes de superar/,
    );
    assert.deepEqual(issues, []);
  } finally {
    console.log(issues);
    await browser.close();
  }
}
