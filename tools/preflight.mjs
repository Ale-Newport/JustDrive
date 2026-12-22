import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { success } from "../core/preparation.ts";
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
      path: ".cache/prep-" + name + ".png",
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

  await click("lesson:2");
  await photo("setup");
  await click("prepDemo");
  await prompt("Espejo izquierdo");
  await photo("mirror");
  await prompt("Lado derecho");
  await photo("right");
  await prompt("Avanza al ralentí");
  await photo("drive");
  await prompt(success);
  await click("prepPractice");
  await page.click("#go");
  await prompt("Abrocha el cinturón");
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
    for (let i = 0; i < 110; i++) {
      if (await test()) return console.log(i, await speed(), await nav());
      await advance();
    }
    throw Error((await speed()) + " · " + (await nav()));
  };
  await key.press("b");
  // A tap must not count as a sustained look.
  await key.down("4");
  await advance(280);
  await key.up("4");
  await advance(400);
  assert.match(await nav(), /Espejo izquierdo/);
  const look = async (k) => {
    await key.down(k);
    await advance(950);
    await key.up(k);
    await advance(330);
  };
  for (const k of ["5", "4", "6"]) await look(k);
  assert.match(await nav(), /Pisa el freno/);
  await key.down("s");
  await advance(500);
  await key.press("i");
  await until(async () => /Selecciona D/.test(await nav()));
  await key.press("e");
  await advance(320);
  await look("3");
  await look("1");
  await until(async () => /Espacio/.test(await nav()));
  await key.press("Space");
  await advance(350);
  await key.up("s");
  await until(async () => /Frena ahora/.test(await nav()));
  await advance(380);
  await key.down("s");
  await advance(420);
  await key.down("Space");
  await until(async () => /selecciona P/.test(await nav()));
  await key.press("p");
  await advance(300);
  await key.up("Space");
  await key.up("s");
  assert.equal(await nav(), success);
  assert.equal(await page.innerText("#gear"), "P");
  assert.equal(await page.locator("#keys .checked").count(), 5);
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
  assert.ok(report.includes("Siete Palmas · " + success));
  assert.match(report, /Vistas comprobadas 5\/5/);
  await photo("report");
  await key.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  await click("repeat");
  await prompt("Abrocha el cinturón");
  await pause();
  await key.press("b");
  await key.down("s");
  await advance(480);
  await key.press("i");
  await advance(300);
  await key.up("s");
  assert.match(await finish(), /Revisa los tres espejos antes de arrancar/);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
