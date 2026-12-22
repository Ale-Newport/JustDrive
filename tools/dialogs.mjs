import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled", { timeout: 60000 });
  if (process.argv[3])
    assert.ok(
      await page.locator('link[href*="' + process.argv[3] + '"]').count(),
    );
  const dlg = page.locator("dialog[open]");
  const field = (k) => dlg.locator('[data-key="' + k + '"]');
  for (const size of [
    { width: 1920, height: 1080 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    for (let j = 0; j < 4; j++) {
      await page.locator('[data-go="time"]:visible').first().click();
      await field("hour").fill("17");
      await field("minute").fill(String(38 + j));
      if (j < 2) await field("solarRate").selectOption("3");
      const button =
        j % 2 === 0
          ? dlg.getByRole("button", { name: "Cerrar", exact: true })
          : dlg.getByRole("button", { name: "Aplicar", exact: true });
      await button.click();
      await dlg.waitFor({ state: "detached", timeout: 3500 });
      const clock = await page.innerText("#hour");
      console.log(size.width, j, clock);
      assert.ok(clock.includes("17:" + String(38 + j)));
    }
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
