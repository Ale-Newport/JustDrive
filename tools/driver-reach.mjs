// Run against the built site. Check held keyboard and pointer controls
// at rest using independent screenshots of the driver's side window.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const issues = [];
  for (const width of [1280, 640]) {
    const page = await browser.newPage({
      viewport: { width, height: (width * 9) / 16 },
      hasTouch: width < 700,
    });
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text().slice(0, 200));
    });
    page.setDefaultTimeout(120000);
    await page.addInitScript(() =>
      localStorage.setItem(
        "jd-options",
        JSON.stringify({
          quality: 1,
          density: 0,
          vehicles: 0,
          walkers: 0,
          sound: false,
          voice: false,
          steadyCamera: true,
          solarDate: "2026-07-12",
          hour: 14,
          minute: 12,
        }),
      ),
    );
    await page.goto(process.argv[2] ?? "http://127.0.0.1:5189/");
    await page.waitForSelector("#go:enabled");
    await page.click("#place");
    await page
      .locator('[data-go^="venue:"]')
      .filter({
        hasText: "Donante Altruista · STOP hacia Diego Betancor Suárez",
      })
      .click();
    await page.click("#go");
    await page.waitForSelector("#streetNow:not(:empty)");
    await page.waitForSelector("#entry", { state: "detached" });
    if (!(await page.innerText("#cycle")).includes("Conductor"))
      await page.keyboard.press("c");
    await page.waitForSelector("#sim.cockpit");
    const touch = page.locator('[data-touch="Peek"]');
    assert.equal(await touch.isVisible(), width < 700);
    await page.keyboard.down("1");
    const capture = async () => {
      await page.waitForTimeout(1250);
      assert.equal(Number(await page.innerText("#speed")), 0);
      return (
        await page.screenshot({
          clip: {
            x: width * 0.18,
            y: width * 0.13,
            width: width * 0.64,
            height: width * 0.14,
          },
        })
      ).toString("base64");
    };
    const start = await capture();
    if (width < 700) {
      const box = await touch.boundingBox();
      assert.ok(
        box.width > 40 &&
          box.height >= 40 &&
          box.x >= 0 &&
          box.x + box.width <= width,
      );
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
    } else await page.keyboard.down("t");
    const held = await capture();
    if (width < 700) await page.mouse.up();
    else await page.keyboard.up("t");
    const end = await capture();
    await page.keyboard.up("1");
    const [moved, rest] = await page.evaluate(
      async (frames) => {
        const data = await Promise.all(
          frames.map(async (s) => {
            const image = await createImageBitmap(
              new Blob([Uint8Array.from(atob(s), (x) => x.charCodeAt(0))], {
                type: "image/png",
              }),
            );
            const ctx = new OffscreenCanvas(
              image.width,
              image.height,
            ).getContext("2d");
            ctx.drawImage(image, 0, 0);
            return ctx.getImageData(0, 0, image.width, image.height).data;
          }),
        );
        return data.slice(1).map((img) => {
          let sum = 0;
          for (let i = 0; i < img.length; i += 4)
            sum += Math.abs(img[i + 1] - data[0][i + 1]);
          return (4 * sum) / img.length;
        });
      },
      [start, held, end],
    );
    console.log({ width, moved, rest });
    assert.ok(moved > 7 && rest < moved * 0.25);
    await page.close();
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
