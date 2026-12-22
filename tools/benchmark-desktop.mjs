// Build dist first. Exercise two launches of one profile, then retire it.
// rAF callbacks include compositor scheduling and stalls, not GPU timings.
import executablePath from "electron";
import { _electron as electron } from "playwright-core";
import { resolve } from "node:path";
import { mkdirSync, mkdtempSync } from "node:fs";
import assert from "node:assert/strict";
import { cpus } from "node:os";

mkdirSync(".cache", { recursive: true });
const profile = mkdtempSync(resolve(".cache/desktop-benchmark-"));
console.log(process.platform, process.arch, cpus()[0]?.model);
const issues = [];
for (const launch of ["new", "reuse"]) {
  const begin = performance.now();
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
    const click = (k) =>
      page
        .locator('[data-go="' + k + '"]:visible')
        .first()
        .click();
    await page.setViewportSize({ width: 1920, height: 1080 });
    page.setDefaultTimeout(75000);
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("Sin malla de luz local"))
        issues.push(m.text().slice(0, 200));
    });
    const memory = async () =>
      await app.evaluate(({ app }) =>
        app
          .getAppMetrics()
          .filter((p) => ["Browser", "Tab", "GPU"].includes(p.type))
          .map((p) => [p.type, p.memory.workingSetSize]),
      );
    await page.waitForSelector("#go:enabled");
    const menuMs = Math.round(performance.now() - begin);
    await click("settings");
    await page.locator('[data-key="quality"]').selectOption("2");
    await page.keyboard.press("Escape");
    await click("weather");
    await click("water");
    await click("waterSet:3");
    await click("traffic");
    await click("trafficSet:3");
    await click("time");
    const field = (k) => page.locator('[data-key="' + k + '"]');
    await field("hour").fill("17");
    await field("minute").fill("38");
    await field("solarRate").selectOption("3");
    await page
      .locator("dialog[open]")
      .getByRole("button", { name: "Cerrar", exact: true })
      .click();
    await page.waitForSelector("dialog[open]", { state: "detached" });
    assert.match(await page.innerText("#hour"), /17:38/);
    assert.match(await page.innerText("#traffic"), /Alto/);
    assert.match(await page.innerText("#weather"), /Lluvia .*3 mm/);
    const start = performance.now();
    await page.click("#go");
    await page.waitForSelector("#streetNow:not(:empty)");
    await page.waitForSelector("#entry", { state: "detached" });
    const loadMs = Math.round(performance.now() - start);
    assert.match(await page.innerText("#streetNow"), /Hoya del Enamorado/);
    await page.keyboard.down("s");
    if (!(await page.innerText("#cycle")).includes("Conductor"))
      await page.keyboard.press("c");
    await page.waitForTimeout(500);
    assert.match(await page.innerText("#cycle"), /Conductor/);
    console.log(
      JSON.stringify({
        launch,
        menuMs,
        loadMs,
        canvas: await page
          .locator("#view")
          .evaluate((c) => [c.width, c.height]),
        workingSetKiB: await memory(),
      }),
    );
    for (let sample = 0; sample < 5; sample++) {
      const result = await page.evaluate(
        () =>
          new Promise((r) => {
            const frames = [];
            const tick = (t) => {
              frames.push(t);
              if (t - frames[0] < 8500) {
                requestAnimationFrame(tick);
                return;
              }
              const d = frames
                .slice(1)
                .map((t, j) => t - frames[j])
                .sort((a, b) => a - b);
              const p = (q) => +d[Math.ceil(q * d.length) - 1].toFixed(2);
              r({
                intervals: d.length,
                rate: +((1000 * d.length) / (t - frames[0])).toFixed(2),
                median: p(0.5),
                p95: p(0.95),
                p99: p(0.99),
                max: p(1),
                over50: d.filter((t) => t > 50).length,
                heapBytes: performance.memory?.usedJSHeapSize,
              });
            };
            requestAnimationFrame(tick);
          }),
      );
      assert.ok(result.intervals > 1);
      assert.match(await page.innerText("#cycle"), /Conductor/);
      assert.equal(Number(await page.innerText("#speed")), 0);
      console.log(
        JSON.stringify({
          launch,
          sample,
          ...result,
          workingSetKiB: await memory(),
        }),
      );
    }
    await page.keyboard.up("s");
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    await page.waitForTimeout(2000);
    console.log(JSON.stringify({ launch, after: await memory() }));
  } finally {
    await app.close();
  }
}
assert.deepEqual(issues, []);
