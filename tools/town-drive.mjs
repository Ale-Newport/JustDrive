// Drive a short stretch in several towns through the real interface, with the
// densest traffic. Usage: node tools/town-drive.mjs [--rain] [--night]
//        [--url=http://127.0.0.1:5173/] name:edge[,t[,seconds]] ...
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const flag = (name) => process.argv.includes("--" + name);
const url =
  process.argv.find((a) => a.startsWith("--url="))?.slice(6) ??
  "http://127.0.0.1:5173/";
const out = ".cache/towns";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.JD_CHANNEL || "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
let failed = false;
try {
  for (const arg of process.argv.slice(2).filter((a) => !a.startsWith("--"))) {
    const [name, values] = arg.split(":");
    const [edge, t = 0.1, seconds = 3.5] = values.split(",").map(Number);
    const context = await browser.newContext({
        viewport: { width: 1360, height: 808 },
      }),
      page = await context.newPage(),
      issues = [];
    page.setDefaultTimeout(90000);
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text().slice(0, 200));
    });
    await page.addInitScript(
      ([edge, t, rain, night]) =>
        localStorage.setItem(
          "jd-options",
          JSON.stringify({
            last: { edge, t },
            density: 3,
            quality: 2,
            weather: rain ? 2 : 0,
            water: rain ? 3 : 0,
            hour: night ? 21 : 12,
          }),
        ),
      [edge, t, flag("rain"), flag("night")],
    );
    await page.goto(url);
    await page.waitForSelector("#go:enabled");
    await page.locator("#place").click();
    await page.locator('[data-go="last"]:visible').first().click();
    await page.locator("#go").click();
    await page.waitForSelector("#streetNow:not(:empty)");
    await page.waitForTimeout(2500);
    // The key only works once the first frame has been drawn.
    for (let k = 0; k < 4; k++) {
      if (!(await page.locator("body").innerText()).includes("Sin cinturón"))
        break;
      await page.keyboard.press("b");
      await page.waitForTimeout(500);
    }
    await page.evaluate(() => {
      window.__gaps = [];
      let last = performance.now();
      const tick = (now) => {
        window.__gaps.push(now - last);
        last = now;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.keyboard.down("w");
    await page.waitForTimeout(seconds * 1000);
    await page.screenshot({ path: `${out}/${name}.png` });
    await page.keyboard.up("w");
    const speed = Number(await page.locator("#speed").innerText());
    const street = await page.locator("#streetNow").innerText();
    await page.keyboard.down("s");
    await page.waitForTimeout(3000);
    await page.keyboard.up("s");
    const gaps = await page.evaluate(() =>
      window.__gaps.slice(5).sort((a, b) => a - b),
    );
    await page.keyboard.press("Escape");
    await page.locator("#finish").click();
    await page.waitForSelector("dialog[open]");
    const report = (await page.locator("dialog").innerText()).split("\n");
    const at = (p) => gaps[Math.floor(p * (gaps.length - 1))]?.toFixed(1);
    console.log(
      JSON.stringify({
        name,
        street,
        speed,
        faults: report.find((l) => l.includes("leves")),
        distance: report.find((l) => l.includes(" min · ")),
        frames: { p50: at(0.5), p95: at(0.95), max: at(1) },
        issues,
      }),
    );
    if (speed < 8 || issues.length) failed = true;
    await context.close();
  }
  assert.ok(!failed, "Hay sesiones con errores");
} finally {
  await browser.close();
}
