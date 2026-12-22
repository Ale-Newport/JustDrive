// Run after npm run build. A fresh profile keeps the user's controls,
// practice history and display preferences untouched.
import { _electron as electron } from "playwright-core";
import executablePath from "electron";
import { mkdirSync, mkdtempSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
const issues = [];
const profile = mkdtempSync(resolve(".cache/rehearsal-"));
const app = await electron.launch({
  executablePath,
  args: [
    resolve("."),
    "--disable-background-networking",
    "--user-data-dir=" + profile,
  ],
});
try {
  const page = await app.firstWindow();
  page.setDefaultTimeout(155000);
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("Sin malla de luz local"))
      issues.push(m.text().slice(0, 200));
  });
  await page.setViewportSize({ width: 1600, height: 900 });
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.waitForSelector("#go:enabled");
  await click("settings");
  await page.locator('[data-key="quality"]').selectOption("2");
  const steady = page.locator('[data-key="steadyCamera"]');
  await steady.check();
  await page.keyboard.press("Escape");
  await click("settings");
  assert.equal(await steady.isChecked(), true);
  await page.keyboard.press("Escape");
  await click("academy");
  await click("lesson:24");
  await click("rehearsalDemo");
  const shot = async (word, name) => {
    await page.locator("#nav").filter({ hasText: word }).waitFor();
    console.log(
      await page.innerText("#streetNow"),
      await page.innerText("#nav"),
      await page.innerText("#modeNow"),
    );
    assert.equal(await page.textContent("#cycle"), "Solo conductor");
    assert.ok(await page.isDisabled("#cycle"));
    await page.screenshot({
      path: ".cache/rehearsal-desktop-" + name + ".jpg",
      quality: 94,
    });
  };
  await shot("Arranca", "start");
  assert.match(await page.innerText("#streetNow"), /Hoya del Enamorado/);
  await page.keyboard.press("c");
  await page.evaluate(() => {
    const times = [];
    window.framesInTour = times;
    const tick = (t) => {
      if (window.framesInTour === times) {
        times.push(t);
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  });
  await shot("Espera al peatón", "first");
  await shot("1/2 · Verde", "green");
  await shot("Sigue recto junto al parque", "park");
  await shot("2/2 · Observa", "approach");
  await shot("2/2 · Mantén el freno", "wait");
  await page.waitForTimeout(4300);
  await shot("2/2 · Mantén el freno", "second");
  await shot("Recorrido completado", "done");
  console.log(
    await page.evaluate(() => {
      const frames = window.framesInTour;
      delete window.framesInTour;
      const gaps = frames
        .slice(1)
        .map((t, i) => t - frames[i])
        .sort((a, b) => a - b);
      return {
        viewport: [innerWidth, innerHeight],
        ratio: devicePixelRatio,
        frames: frames.length,
        elapsed: frames.at(-1) - frames[0],
        median: gaps[Math.floor(0.5 * gaps.length)],
        p95: gaps[Math.floor(0.95 * gaps.length)],
        p99: gaps[Math.floor(0.99 * gaps.length)],
        over50: gaps.filter((t) => t > 50).length,
      };
    }),
  );
  await page.waitForSelector("[data-go=rehearsalPractice]:visible");
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await app.close();
}
