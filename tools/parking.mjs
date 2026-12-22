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
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 808 },
  });
  await page.clock.install();
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  page.setDefaultTimeout(75000);
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled");
  await click("academy");
  await click("lesson:15");
  const description = await page.locator("dialog").innerText();
  console.log(description);
  assert.match(description, /Hoya del Enamorado/);
  const photo = (name) =>
    page.screenshot({ path: ".cache/parking-" + name + ".png" });
  const prompt = async (label, timeout = 30000) => {
    await page.locator("#nav").filter({ hasText: label }).waitFor({ timeout });
    console.log(
      await page.locator("#modeNow").innerText(),
      await page.locator("#nav").innerText(),
    );
  };
  await photo("setup");
  await click("parkDemo");
  await page.waitForSelector("#streetNow:not(:empty)");
  await page.waitForSelector("#mini.parking");
  assert.match(
    await page.locator("#streetNow").innerText(),
    /Hoya del Enamorado/,
  );
  await prompt("Gira a la derecha");
  await photo("begin");
  await prompt("Contravolante");
  await photo("turn");
  await prompt("Estacionamiento completado");
  assert.equal(await page.locator("#speed").innerText(), "0");
  await photo("done");
  await click("parkPractice");
  await page.click("#go");
  await page.waitForSelector("#mini.parking");
  await prompt("selecciona R");
  // Replay timed key presses with a fixed clock. The demo above runs in
  // real time. Never move the body or inject inputs through game internals.
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 750),
  );
  const advance = async (ms) => {
    for (let n = 0; n < ms; n += 100)
      await page.clock.fastForward(Math.min(100, ms - n));
  };
  await page.keyboard.press("x");
  await page.keyboard.down("s");
  await advance(400);
  await page.keyboard.press("r");
  await advance(600);
  await prompt("suelta el freno de mano");
  await page.keyboard.down("Space");
  await advance(200);
  await page.keyboard.up("Space");
  await advance(400);
  await page.keyboard.up("s");
  await advance(610);
  await page.keyboard.down("d");
  await advance(5060);
  await page.keyboard.up("d");
  await page.keyboard.down("a");
  await advance(3950);
  await page.keyboard.up("a");
  await advance(170);
  await page.keyboard.down("s");
  await advance(650);
  await page.keyboard.down("Space");
  await advance(1500);
  await page.clock.resume();
  await photo("manual");
  console.log("Fin de la práctica", await page.locator("#nav").innerText());
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 610));
  assert.match(report, /Estacionamiento en línea · Objetivo completado/);
  assert.match(report, /Contactos 0/);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
  assert.doesNotMatch(report, /Marcha atrás 0([,.]0)? m/);
  await page.keyboard.up("Space");
  await page.keyboard.up("s");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await page.waitForSelector('dialog[open] [data-go="report:0"]');
  assert.match(await page.locator("dialog").innerText(), /· 1 sesión ·/);
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("selecciona R");
  await page.keyboard.press("Escape");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  assert.match(await page.locator("dialog").innerText(), /Objetivo pendiente/);
  console.log("Historial tras recarga y repetición desde el inicio correctos");
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
