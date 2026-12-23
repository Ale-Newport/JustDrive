import { chromium, firefox, webkit } from "playwright-core";
import { setTime } from "./time-input.mjs";
import { meetingName, passMeeting, checkMeeting } from "./meeting-input.mjs";
import assert from "node:assert/strict";
import { radialName, radialStreet } from "./valeriano-input.mjs";
const water = process.argv.includes("--water");
const reverse = process.argv.includes("--reverse");
const url =
  process.argv.slice(2).find((a) => !a.startsWith("--")) ||
  "https://ale-newport.github.io/JustDrive/";
for (const [app, type, opts] of [
  ["Edge", chromium, { channel: "msedge" }],
  ["Firefox", firefox, {}],
  ["WebKit", webkit, {}],
]) {
  let browser;
  try {
    browser = await type.launch({ headless: true, ...opts });
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });
    const issues = [];
    page.on("pageerror", (err) => {
      issues.push(err.message);
      console.log(app, err.toString());
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.log(app, m.text().slice(0, 180));
        issues.push(m.text().slice(0, 180));
      }
    });
    await page.goto(url, { timeout: 60000 });
    await page.waitForSelector("#go:enabled");
    if (water) {
      for (const k of ["weather", "water", "waterSet:3"])
        await page
          .locator('[data-go="' + k + '"]:visible')
          .first()
          .click();
    }
    if (reverse) {
      for (const action of ["academy", "lesson:15", "parkPractice"])
        await page
          .locator('[data-go="' + action + '"]:visible')
          .first()
          .click();
    } else if (
      radialName ||
      process.argv.includes("--mall") ||
      process.argv.includes("--paseo-end") ||
      process.argv.includes("--paseo") ||
      process.argv.includes("--paseo-north") ||
      process.argv.includes("--avenue")
    ) {
      await page.click("#place");
      if (radialName)
        await page
          .locator('[data-go^="venue:"]')
          .filter({ hasText: radialName })
          .click();
      else
        await page
          .locator(
            process.argv.includes("--paseo-end")
              ? '[data-go="venue:54"]'
              : process.argv.includes("--paseo")
                ? '[data-go="venue:44"]'
                : process.argv.includes("--paseo-north")
                  ? '[data-go="venue:45"]'
                  : process.argv.includes("--avenue")
                    ? '[data-go="venue:11"]'
                    : '[data-go="venue:15"]',
          )
          .click();
      assert.match(await page.locator("#street").innerText(), radialStreet);
    } else if (meetingName) {
      await page.click("#place");
      await page
        .locator('[data-go^="venue:"]')
        .filter({ hasText: meetingName })
        .click();
      await page.click("#traffic");
      await page.locator('[data-go="trafficSet:3"]:visible').first().click();
    } else if (process.argv.includes("--alferez")) {
      await page.click("#place");
      await page.locator('[data-go="venue:14"]').click();
      assert.match(
        await page.locator("#street").innerText(),
        /Alférez Provisional/,
      );
    } else if (
      [
        "--north",
        "--north-up",
        "--north-down",
        "--mouth",
        "--mouth-down",
        "--mouth-up",
        "--fork",
        "--fork-stop",
        "--fork-down",
      ].some((s) => process.argv.includes(s))
    ) {
      const entry = process.argv.includes("--north")
        ? 49
        : process.argv.includes("--north-up")
          ? 50
          : process.argv.includes("--north-down")
            ? 51
            : process.argv.includes("--mouth")
              ? 46
              : process.argv.includes("--mouth-down")
                ? 47
                : process.argv.includes("--mouth-up")
                  ? 48
                  : process.argv.includes("--fork-stop")
                    ? 41
                    : process.argv.includes("--fork-down")
                      ? 43
                      : 42;
      await page.click("#place");
      await page.locator('[data-go="venue:' + entry + '"]').click();
      assert.match(
        await page.locator("#street").innerText(),
        entry === 41 ? /Germán Pirez/ : /Alférez Provisional/,
      );
    } else if (process.argv.includes("--palms")) {
      await page.click("#place");
      await page.locator('[data-go="venue:37"]').click();
      assert.match(
        await page.locator("#street").innerText(),
        /Alférez Provisional/,
      );
    } else if (process.argv.includes("--rise")) {
      await page.click("#place");
      await page.locator('[data-go="venue:35"]').click();
      assert.match(await page.locator("#street").innerText(), /Germán Pirez/);
    } else if (process.argv.includes("--court")) {
      await page.click("#place");
      await page.locator('[data-go="venue:33"]').click();
      assert.match(await page.locator("#street").innerText(), /Germán Pirez/);
    } else if (process.argv.includes("--aulaga")) {
      await page.click("#place");
      await page.locator('[data-go="venue:31"]').click();
      assert.match(await page.locator("#street").innerText(), /Aulaga/);
    } else if (process.argv.includes("--pirez")) {
      await page.click("#place");
      await page.locator('[data-go="venue:29"]').click();
      assert.match(await page.locator("#street").innerText(), /Germán Pirez/);
    } else if (process.argv.includes("--bus")) {
      await page.click("#place");
      await page.locator('[data-go="venue:7"]').click();
      assert.match(await page.locator("#street").innerText(), /Albahaca/);
    }
    console.log(
      app,
      browser.version(),
      "mapa",
      await page.locator("#street").innerText(),
    );
    if (
      !(await page.evaluate(
        () => !!document.createElement("canvas").getContext("webgl2"),
      ))
    )
      throw Error("WebGL2 no disponible");
    if (process.argv.includes("--night")) await setTime(page, "22");
    await page.click("#go");
    await page.waitForSelector("#streetNow:not(:empty)", { timeout: 60000 });
    if (water) {
      await page.locator("#entry").waitFor({ state: "detached" });
      await page.keyboard.press("c");
      await page.keyboard.press("v");
      await page.locator("#status").filter({ hasText: "Limpia" }).waitFor();
      console.log(app, await page.innerText("#modeNow"));
    }
    if (meetingName) {
      await page.locator("#entry").waitFor({ state: "detached" });
      if (!(await page.innerText("#cycle")).includes("Conductor"))
        await page.keyboard.press("c");
      await passMeeting(page);
      console.log(app, await page.innerText("#modeNow"));
    } else if (reverse) {
      await page.keyboard.press("c");
      await page.keyboard.down("s");
      await page.waitForTimeout(500);
      await page.keyboard.press("r");
      await page
        .locator("#gear")
        .filter({ hasText: "R" })
        .waitFor({ state: "attached" });
      await page.keyboard.press("Space");
      await page.keyboard.up("s");
      await page.waitForFunction(
        () => Number(document.querySelector("#speed").textContent) > 0,
        null,
        { timeout: 8500 },
      );
      console.log(app, "R", await page.locator("#speed").innerText(), "km/h");
      await page.keyboard.down("s");
      await page.waitForTimeout(700);
    } else {
      await page.keyboard.down("w");
      await page.waitForTimeout(2100);
      await page.keyboard.up("w");
      const speed = Number(await page.locator("#speed").innerText());
      console.log(app, "km/h", speed);
      assert.ok(speed > 4);
    }
    await page.keyboard.press("Escape");
    if (meetingName) await page.keyboard.up("s");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    if (meetingName) checkMeeting(await page.innerText("dialog"));
    if (water)
      assert.match(
        await page.locator("dialog").innerText(),
        /Lluvia · Hasta 3 mm/,
      );
    assert.deepEqual(issues, []);
    console.log(app, "informe generado");
  } catch (e) {
    console.error(app, String(e).slice(0, 310));
    process.exitCode = 1;
  } finally {
    await browser?.close();
  }
}
