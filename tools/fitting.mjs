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
      path: ".cache/fit-" + name + ".png",
    });
  if (process.argv[3])
    assert.ok(
      await page.locator('script[src*="' + process.argv[3] + '"]').count(),
    );
  const value = (name) =>
    page.locator('[data-key="' + name + '"]').inputValue();
  const next = () => page.click("#fitNext");
  const dial = (key, n) => page.locator("#fit-" + key).fill(String(n));
  const loaded = async () => {
    await page.waitForSelector("#fit-seat");
    await page.locator("#entry").waitFor({ state: "detached" });
    assert.match(await page.innerText("#streetNow"), /Hoya del Enamorado/);
  };
  await click("settings");
  await page.locator('[data-key="quality"]').selectOption("2");
  await page.keyboard.press("Escape");
  await click("academy");
  await click("lesson:1");
  await photo("brief");
  await click("fitPractice");
  await loaded();
  await dial("seat", 4);
  await dial("seatBack", 2);
  await dial("fov", 69);
  await photo("seat");
  await next();
  for (const [k, h, p, t] of [
    ["mirrorCenter", -1, "mirrorPitchCenter", 5],
    ["mirrorL", 11, "mirrorPitch", -2],
    ["mirrorR", 11, "mirrorPitchR", -3],
  ]) {
    assert.ok(await page.locator("#fitNext").isDisabled());
    await dial(k, h);
    await dial(p, t);
    await photo(k);
    assert.match(await page.innerText("#fitStatus"), /centrada/);
    console.log(
      await page.innerText("#fitName"),
      await page.innerText("#fitStatus"),
    );
    await next();
  }
  await page.click("#fitBack");
  await dial("mirrorR", 44);
  assert.ok(await page.locator("#fitNext").isDisabled());
  await page.setViewportSize({ width: 390, height: 844 });
  await dial("mirrorR", 11);
  await photo("phone");
  await next();
  await page.setViewportSize({ width: 1360, height: 808 });
  await photo("review");
  await next();
  await page.getByText("Asiento y espejos · 3 de 3").waitFor();
  await photo("report");
  await click("repeat");
  await loaded();
  await dial("seat", -18);
  await page.keyboard.press("Escape");
  await click("fitDemo");
  await loaded();
  await next();
  assert.equal(await page.innerText("#fitNext"), "Continuar");
  await next();
  await page.locator("#fit-mirrorCenter").waitFor();
  await page.locator("#fit-mirrorR").waitFor();
  await page.getByText("Vista de conjunto", { exact: true }).waitFor();
  await page.locator("#fitPanel").waitFor({ state: "detached" });
  await page.reload();
  await page.waitForSelector("#go:enabled");
  await click("settings");
  assert.equal(await value("seat"), "4");
  assert.equal(await value("seatBack"), "2");
  assert.equal(await value("fov"), "69");
  await click("mirrors");
  assert.equal(await value("mirrorPitch"), "-2");
  assert.equal(await value("mirrorPitchR"), "-3");
  assert.equal(await value("mirrorPitchCenter"), "5");
  await page.keyboard.press("Escape");
  await click("progress");
  await page.locator('[data-go="report:0"]').waitFor();
  assert.equal(await page.locator('[data-go^="report:"]').count(), 1);
  await click("report:0");
  assert.match(await page.innerText("#dialog"), /Derecho 11° \/ -3°/);
  assert.deepEqual(issues, []);
  console.log(
    "Verificados el informe, la cancelación, la demostración y los nueve ajustes tras recargar.",
  );
} finally {
  if (issues.length) console.error(issues);
  await browser.close();
}
