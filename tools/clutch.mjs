import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { success } from "../core/clutch-lesson.ts";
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
      path: ".cache/clutch-" + name + ".png",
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
  await click("lesson:4");
  await photo("setup");
  await click("clutchDemo");
  await prompt("Engrana primera");
  await prompt("Punto de fricción");
  await photo("demo");
  await prompt("Sin acelerar");
  await page.keyboard.press("c");
  await prompt(success);
  await click("clutchPractice");
  await page.evaluate(() => {
    // Sample the very first HUD update even when the host is slow.
    const sim = document.querySelector("#sim");
    const steps = new Set();
    const observer = new MutationObserver(() => {
      const label = sim.querySelector("#entry small")?.textContent;
      if (label) {
        if (steps.has(label)) return;
        steps.add(label);
        if (label === "Pedales y cambio") {
          window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyC" }));
          window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyC" }));
        }
      } else if (sim.querySelector("#streetNow")?.textContent) {
        window.firstFrame = {
          steps: [...steps],
          speed: sim.querySelector("#speed").textContent,
          time: sim.querySelector("#modeNow").textContent,
          view: sim.querySelector("#cycle").textContent,
        };
        observer.disconnect();
      }
    });
    observer.observe(sim, { subtree: true, childList: true });
  });
  await page.click("#go");
  await prompt("Pisa el embrague");
  const first = await page.evaluate(() => window.firstFrame);
  console.log(first);
  assert.ok(
    first.steps.includes("Cabina y retrovisores") &&
      first.steps.includes("Pedales y cambio"),
  );
  assert.equal(first.speed, "0");
  assert.match(first.time, /00:00 · 0\.00 km/);
  assert.match(first.view, /Exterior/);
  await page.keyboard.press("c");
  await page.keyboard.down("Digit2");
  await page.waitForTimeout(1000);
  await photo("neutral");
  await page.keyboard.down("ShiftLeft");
  await prompt("Engrana primera");
  await page.keyboard.press("e");
  await prompt("Suelta el embrague");
  await page.waitForTimeout(600);
  await photo("gear");
  await page.keyboard.up("Digit2");
  await page.keyboard.up("ShiftLeft");
  await prompt("Punto de fricción");
  await prompt("Sin acelerar ·");
  assert.equal(await page.innerText("#gear"), "1");
  assert.match(await page.innerText("#loss"), /\d[.,]\d kJ/);
  await photo("rolling");
  await prompt("Pisa embrague y freno");
  await page.keyboard.down("ShiftLeft");
  await page.keyboard.down("s");
  await prompt("Pon punto muerto");
  await page.keyboard.press("n");
  await prompt(success);
  assert.equal(await page.innerText("#speed"), "0");
  await page.keyboard.up("ShiftLeft");
  await page.keyboard.up("s");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 510));
  assert.ok(report.includes("Hoya del Enamorado · " + success));
  assert.match(report, /Régimen mínimo/);
  assert.match(report, /calor estimado/);
  await photo("report");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Pisa el embrague");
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
