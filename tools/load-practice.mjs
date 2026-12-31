// End-to-end test of a loaded free drive, an exported incident, its
// playback and retry. Always run with a fresh, disposable browser profile.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { drivingSpec, vehicle } from "../core/vehicle.ts";
import { bodyCenter } from "../core/contact.ts";

const seat = process.argv.includes("--seat");
const [url, build] = process.argv.slice(2).filter((s) => s !== "--seat");
const load = seat ? 6 : 4,
  mass = seat ? 1615 : 1765;
const expected = new RegExp(mass + " kg");
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  mkdirSync(".cache", { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 808 },
  });
  page.setDefaultTimeout(75000);
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(url ?? "http://127.0.0.1:5173/");
  const ready = () => page.waitForSelector("#go:enabled");
  await ready();
  if (build)
    assert.equal(await page.locator('script[src*="' + build + '"]').count(), 1);
  await page.click("#model");
  await click("car:4");
  await page.click("#model");
  const select = page.locator('select[data-key="loadout"]');
  assert.equal(await select.inputValue(), "0");
  const preview = page.locator("#loadPreview");
  if (seat) {
    await select.selectOption("5");
    assert.match(await preview.innerText(), /Izquierda 51,\d %/);
  }
  await select.selectOption(String(load));
  if (seat) assert.match(await preview.innerText(), /Derecha 51,\d %/);
  assert.match(await preview.innerText(), expected);
  assert.match(await page.innerText('dialog [aria-current="true"]'), expected);
  await page.locator("dialog").screenshot({ path: ".cache/load-garage.png" });
  await page.setViewportSize({ width: 390, height: 780 });
  assert.ok(
    await page
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth),
  );
  await page.locator("dialog").screenshot({ path: ".cache/load-mobile.png" });
  await page.setViewportSize({ width: 1360, height: 808 });
  await page.keyboard.press("Escape");
  await page.click("#next");
  assert.match(await page.innerText("#model"), seat ? /1535 kg/ : /1685 kg/);
  await page.click("#prev");
  await page.reload();
  await ready();
  assert.match(await page.innerText("#model"), expected);
  await click("weather");
  await click("water");
  await click("waterSet:3");
  const driving = async () => {
    await page.waitForSelector("#streetNow:not(:empty)");
    await page.waitForSelector("#entry", { state: "detached" });
    assert.match(await page.innerText("#streetNow"), /Hoya del Enamorado/);
  };
  const finish = async () => {
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    assert.match(
      await page.innerText("dialog"),
      new RegExp(mass + " kg en total"),
    );
  };
  await page.click("#go");
  await driving();
  await page.keyboard.press("b");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => Number(document.querySelector("#speed").textContent) > 13,
  );
  await page.keyboard.up("w");
  await page.keyboard.down("s");
  await page.waitForFunction(
    () => Number(document.querySelector("#speed").textContent) === 0,
  );
  await page.keyboard.up("s");
  await finish();
  const download = page.waitForEvent("download");
  await click("json");
  const report = JSON.parse(
    readFileSync(await (await download).path(), "utf8"),
  );
  assert.equal(report.config.loadout, load);
  assert.equal(report.config.car, 4);
  const i = report.events.findIndex((e) => e.kind === "belt");
  assert.ok(i >= 0);
  const frames = report.events[i].frames;
  assert.ok(frames.length > 4);
  for (const { car } of frames) {
    assert.equal(car.loadout, load);
    const spec = drivingSpec(car);
    assert.equal(spec.mass, mass);
    assert.ok(Number.isFinite(bodyCenter(car, spec).x));
  }
  const ref = vehicle(4, { x: 0, z: 0, yaw: 0 }, load);
  const car = frames[0].car;
  assert.ok(Math.abs(car.bodyRise - ref.bodyRise) < 0.01);
  if (seat) assert.ok(Math.abs(car.bodyRoll - ref.bodyRoll) < 0.005);
  console.log({
    roll: car.bodyRoll,
    street: report.street,
    load: report.config.loadout,
    mass: drivingSpec(car).mass,
    heave: car.bodyRise,
    pitch: car.bodyPitch,
    frames: frames.length,
  });
  await click("replay:" + i);
  await page.waitForSelector("#entry", { state: "visible" });
  await page.waitForSelector("#entry", { state: "detached" });
  await page.waitForSelector("dialog[open]");
  await click("retry:" + i);
  await driving();
  await page.waitForFunction(() =>
    document.querySelector("#modeNow").textContent.includes("00:01"),
  );
  await finish();
  await click("repeat");
  await driving();
  await page.waitForFunction(() =>
    document.querySelector("#modeNow").textContent.includes("00:01"),
  );
  await finish();
  assert.deepEqual(issues, []);
  console.log("OK");
} finally {
  console.log(issues);
  await browser.close();
}
