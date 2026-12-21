import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.url(), r.status());
  });
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 480));
  });
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#go:enabled", { timeout: 25000 });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: ".cache/menu.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(550);
  await page.screenshot({ path: ".cache/mobile.png" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(450);
  await page.screenshot({ path: ".cache/compact.png" });
  if (process.argv[3]) {
    await page.click("#go");
    await page.waitForSelector("#sim canvas", { timeout: 25000 });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: ".cache/drive.png" });
    await page.keyboard.down("w");
    await page.waitForTimeout(3800);
    await page.keyboard.up("w");
    await page.keyboard.press("c");
    await page.waitForTimeout(1100);
    await page.screenshot({ path: ".cache/second.png" });
    console.log(await page.locator("#sim").innerText());
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    console.log(await page.locator("dialog").innerText());
  }
} finally {
  await browser.close();
}
