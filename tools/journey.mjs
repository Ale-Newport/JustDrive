import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
const root = process.argv[2] || "https://ale-newport.github.io/JustDrive/";
const record = process.argv.includes("--record");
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
const click = (s) => page.locator(s).first().click(),
  action = (k) => click('[data-go="' + k + '"]');
const text = (s) => page.locator(s).first().innerText();
const wait = (t) => page.waitForTimeout(t);
try {
  const begin = Date.now();
  await page.goto(root, { timeout: 60000 });
  await page.waitForSelector("#go:enabled", { timeout: 60000 });
  console.log(root, browser.version(), "red y menú", Date.now() - begin, "ms");
  await page.waitForTimeout(1400);
  await page.screenshot({ path: ".cache/public.png" });
  await click("#place");
  await action("flip");
  await click("#place");
  await action("flip");
  await click("#mode");
  await action("destination");
  await page.fill("#query", "Maspalomas");
  await click("#matches button");
  console.log("Ruta", await text("#route"));
  assert.match(await text("#route"), /km/);
  await action("drive");
  await action("exam");
  await action("mins:5");
  await action("generate");
  assert.match(await text("#route"), /5 min/);
  await click("#next");
  assert.match(await text("#model"), /Manual/);
  await click("#prev");
  await click("#go");
  await page.waitForSelector("#streetNow:not(:empty)", { timeout: 60000 });
  const cdp = await page.context().newCDPSession(page);
  let n = 0;
  const frames = [];
  if (record) {
    mkdirSync(".cache/frames", { recursive: true });
    cdp.on("Page.screencastFrame", async ({ data, sessionId, metadata }) => {
      cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
      if (frames.length && metadata.timestamp - frames.at(-1).time < 0.047)
        return;
      const file = "drive-" + String(++n).padStart(4, "0") + ".jpg";
      writeFileSync(".cache/frames/" + file, Buffer.from(data, "base64"));
      frames.push({ file, time: metadata.timestamp });
    });
    await cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 86,
      maxWidth: 1280,
      maxHeight: 720,
      everyNthFrame: 1,
    });
  }
  await wait(600);
  await page.keyboard.press("b");
  await page.keyboard.down("w");
  await wait(3400);
  await page.keyboard.up("w");
  const kmh = Number(await text("#speed"));
  assert.ok(kmh > 8);
  assert.ok(await page.locator("#cycle").isDisabled());
  assert.equal(await text("#cycle"), "Solo conductor");
  assert.ok(await page.locator("#mini").isHidden());
  await page.keyboard.press("0");
  await page.keyboard.press("9");
  await page.screenshot({ path: ".cache/examen.png" });
  await page.keyboard.press("c");
  await wait(1800);
  assert.equal(await text("#cycle"), "Solo conductor");
  assert.ok(await page.locator("#meter").isHidden());
  await page.screenshot({ path: ".cache/cabina.png" });
  await page.keyboard.down("s");
  await wait(2350);
  await page.keyboard.up("s");
  if (record) {
    await cdp.send("Page.stopScreencast");
    console.log("fotogramas", n);
    writeFileSync(
      ".cache/frames/times.txt",
      frames
        .map(
          (f, i) =>
            "file '" +
            f.file +
            "'\nduration " +
            (frames[i + 1] ? frames[i + 1].time - f.time : 0.1),
        )
        .join("\n"),
    );
  }
  await page.keyboard.press("Escape");
  console.log("Pausa", await text("#telemetry"), "km/h", kmh);
  await click("#finish");
  await page.waitForSelector("dialog[open]");
  console.log(await text("dialog"));
  assert.match(await text("dialog"), /2.3/);
  assert.match(await text("dialog"), /Sin cámara de aparcamiento/);
  await action("inside:0");
  await page.waitForSelector("#view");
  assert.ok(await page.locator("#cycle").isEnabled());
  await page.waitForSelector("dialog[open]");
  await action("close");
  await page.reload();
  await page.waitForSelector("#go:enabled", { timeout: 60000 });
  await action("progress");
  await page.waitForSelector('[data-go="report:0"]');
  console.log("Progreso tras recarga", await text("dialog"));
  assert.equal(failures.length, 0);
} finally {
  console.log("Errores", failures.slice(0, 8));
  await browser.close();
}
