import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { success } from "../core/controls-lesson.ts";
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const touch = process.argv.includes("--touch");
const issues = [];
try {
  const page = await browser.newPage({
    viewport: touch
      ? { width: 844, height: 390 }
      : { width: 1360, height: 808 },
    hasTouch: touch,
    isMobile: touch,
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
      path: ".cache/controls-" + (touch ? "touch-" : "") + name + ".png",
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
  if (process.argv[3] && !process.argv[3].startsWith("--"))
    assert.ok(
      await page.locator('script[src*="' + process.argv[3] + '"]').count(),
    );
  for (const d of [40, 75, 120, 180]) {
    await click("weather");
    await click("mist");
    await click("mistSet:" + d);
    await page
      .locator("#weather")
      .filter({ hasText: "Niebla · " + d + " m" })
      .waitFor({ timeout: 4000 });
  }
  await click("academy");

  await click("lesson:0");
  await photo("setup");
  if (!touch) {
    await click("controlsDemo");
    await prompt("Compara las largas");
    await photo("beam");
    await prompt("Enciende el antiniebla");
    await photo("front");
    await prompt("Activa las luces de emergencia");
    await photo("lights");
    await prompt("Activa el limpiaparabrisas");
    await photo("wiper");
    await prompt(success);
  }
  await click("controlsPractice");
  await page.click("#go");
  await prompt("Enciende las luces de cruce");
  const pause = async () =>
    page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 750));
  await pause();
  const advance = async (ms = 100) => {
    for (let n = 0; n < ms; n += 100)
      await page.clock.fastForward(Math.min(100, ms - n));
  };
  const key = page.keyboard;
  const nav = async () => page.innerText("#nav");
  const wait = async (text) => {
    for (let i = 0; i < 32; i++) {
      if ((await nav()).includes(text))
        return console.log(await nav(), await page.innerText("#keys span"));
      await advance();
    }
    throw Error((await nav()) + " · " + text);
  };
  const toggle = async (k) => {
    const codes = {
      l: "lights",
      u: "high",
      g: "fog",
      z: "leftTurn",
      x: "rightTurn",
      v: "wiper",
      h: "hazard",
    };
    if (touch)
      await page.locator('#keys [data-touch="' + codes[k] + '"]').tap();
    else await key.press(k);
  };
  await key.press("i");
  await key.press("e");
  await key.press("Space");
  await toggle("g");
  await advance(1200);
  assert.match(await nav(), /Desactiva Antiniebla/);
  await toggle("l");
  await advance(250);
  await toggle("l");
  await wait("2/14");
  await toggle("u");
  await wait("3/14");
  await toggle("u");
  await wait("4/14");
  await toggle("g");
  await wait("5/14");
  await photo("practice");
  for (const [i, k] of ["g", "z", "x", "h", "h", "v", "v"].entries()) {
    await toggle(k);
    await wait(6 + i + "/14");
  }
  let pedal;
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const b = await page.locator('#keys [data-touch="brake"]').boundingBox();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
    });
    pedal = () =>
      cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
  } else {
    await key.down("s");
    pedal = () => key.up("s");
  }
  await wait("13/14");
  await pedal();
  await wait("14/14");
  await toggle("l");
  await wait(success);
  assert.equal(await page.innerText("#speed"), "0");
  assert.equal(await page.innerText("#gear"), "P");
  assert.equal(await page.locator('#keys [aria-pressed="true"]').count(), 0);
  await photo("goal");
  await page.clock.resume();
  await key.press("Escape");
  assert.match(await page.innerText("#telemetry"), /Batería auxiliar/);
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.locator("dialog").innerText();
  console.log(report.slice(0, 525));
  assert.ok(report.includes(success));
  assert.match(report, /14\/14 pasos/);
  assert.match(report, /Niebla · 75 m/);
  assert.match(report, /Pico [1-9]\d+ W/);
  await photo("report");
  await key.press("Escape");
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("progress");
  await click("report:0");
  assert.equal(await page.locator("dialog").innerText(), report);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
