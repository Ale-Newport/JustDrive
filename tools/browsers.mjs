import { chromium, firefox, webkit } from "playwright-core";
import assert from "node:assert/strict";
const url = process.argv[2] || "https://ale-newport.github.io/JustDrive/";
for (const [app, type, opts] of [
  ["Edge", chromium, { channel: "msedge" }],
  ["Firefox", firefox, {}],
  ["WebKit", webkit, {}],
]) {
  let browser;
  try {
    browser = await type.launch({ headless: true, ...opts });
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });
    page.on("pageerror", (err) => console.log(app, err.toString()));
    page.on("console", (m) => {
      if (m.type() === "error") console.log(app, m.text().slice(0, 180));
    });
    await page.goto(url, { timeout: 60000 });
    await page.waitForSelector("#go:enabled");
    if (process.argv.includes("--bus")) {
      await page.click("#place");
      await page.locator('[data-go="venue:7"]').click();
      assert.match(await page.locator("#street").innerText(), /Albahaca/);
    }
    console.log(
      app,
      browser.version(),
      "mapa",
      await page.locator("#street").innerText(),
    );
    if (
      !(await page.evaluate(
        () => !!document.createElement("canvas").getContext("webgl2"),
      ))
    )
      throw Error("WebGL2 no disponible");
    await page.click("#go");
    await page.waitForSelector("#streetNow:not(:empty)", { timeout: 30000 });
    await page.keyboard.down("w");
    await page.waitForTimeout(2100);
    await page.keyboard.up("w");
    const speed = Number(await page.locator("#speed").innerText());
    console.log(app, "km/h", speed);
    assert.ok(speed > 4);
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    console.log(app, "informe generado");
  } catch (e) {
    console.error(app, String(e).slice(0, 310));
    process.exitCode = 1;
  } finally {
    await browser?.close();
  }
}
