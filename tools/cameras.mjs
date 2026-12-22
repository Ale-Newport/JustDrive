import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const root = process.argv[2] || "https://ale-newport.github.io/JustDrive/";

const browser = await chromium.launch({
  channel: process.env.JD_CHANNEL || "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const failures = [];
page.on("pageerror", (e) => failures.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") failures.push(m.text().slice(0, 200));
});
page.on("response", (r) => {
  if (!r.ok() && r.status() >= 400) failures.push(r.url() + " " + r.status());
});
const click = (s) => page.locator(s).first().click();
const text = (s) => page.locator(s).first().innerText();
const wait = (t) => page.waitForTimeout(t);
try {
  const begin = Date.now();
  await page.goto(root, { timeout: 60000 });
  await page.waitForSelector("#go:enabled", { timeout: 60000 });
  console.log(root, browser.version(), "red y menú", Date.now() - begin, "ms");

  mkdirSync(".cache", { recursive: true });
  await click("#go");
  await page.waitForSelector("#streetNow:not(:empty)", { timeout: 60000 });
  const photo = (name) =>
    page.screenshot({ path: ".cache/eye-" + name + ".png" });
  const k = page.keyboard;
  await k.press("9");
  await wait(750);
  assert.match(await text("#cycle"), /Instructor/);
  await photo("instructor");
  await k.press("0");
  await page.waitForSelector("#cameraHint");
  const frozen = await text("#modeNow");
  await wait(350);
  await photo("free");
  await k.down("ArrowRight");
  await k.down("PageUp");
  await wait(1750);
  await k.up("ArrowRight");
  await k.up("PageUp");
  await k.press("b");
  await page.mouse.move(640, 350);
  await page.mouse.down();
  await page.mouse.move(490, 455, { steps: 10 });
  await page.mouse.up();
  await wait(350);
  await photo("raised");
  assert.equal(await text("#modeNow"), frozen);
  assert.equal(await text("#speed"), "0");
  assert.ok(await page.locator("#meter").isHidden());
  await click("#cycle");
  assert.match(await text("#cycle"), /Instructor/);
  await k.press("c");
  assert.match(await text("#cycle"), /Exterior/);
  await k.press("c");
  await k.press("0");
  await k.press("Escape");
  assert.match(await text("#cycle"), /Conductor/);
  await k.down("w");
  await wait(3000);
  await k.up("w");
  assert.ok(Number(await text("#speed")) > 5);
  assert.doesNotMatch(await text("#status"), /Sin cinturón/);
  await k.press("Escape");
  assert.match(await text("#telemetry"), /Reserva del servofreno/);
  await click("#finish");
  await page.waitForSelector("dialog[open]");
  console.log((await text("dialog")).slice(0, 440));
  assert.deepEqual(failures, []);
} finally {
  console.log(failures.slice(0, 4));
  await browser.close();
}
