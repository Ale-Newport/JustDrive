import { _electron as electron } from "playwright-core";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { resolve } from "node:path";
const app = await electron.launch({
  executablePath: process.argv[2],
  args: [
    ...(process.argv.includes("--local") ? [resolve(".")] : []),
    "--disable-background-networking",
    "--user-data-dir=" + mkdtempSync(resolve(".cache/profile-")),
    ...(process.env.CI
      ? process.platform === "darwin"
        ? ["--use-gl=angle", "--use-angle=metal", "--enable-webgl"]
        : ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
      : []),
  ],
});
async function test() {
  const page = await app.firstWindow();
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.error(m.text().slice(0, 200));
      issues.push(m.text().slice(0, 200));
    }
  });
  console.log(page.url(), await page.title());
  // Virtual machines draw without a graphics card and need minutes to start.
  page.setDefaultTimeout(process.env.CI ? 600000 : 75000);
  await page.waitForSelector("#go:enabled");
  if (process.env.CI) {
    console.log(
      "CI · calidad baja",
      await app.evaluate(({ app }) => app.getGPUFeatureStatus()),
    );
    const gl = await page.evaluate(() => {
      const context = document.createElement("canvas").getContext("webgl2");
      if (!context) return false;
      const debug = context.getExtension("WEBGL_debug_renderer_info");
      return debug
        ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL)
        : "WebGL 2";
    });
    console.log("Renderizador", gl);
    assert.ok(gl, "WebGL 2 no disponible en la máquina virtual");
    await page.locator('[data-go="settings"]:visible').first().click();
    await page.locator('[data-key="quality"]').selectOption("0");
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1024, height: 640 });
  } else await page.setViewportSize({ width: 1920, height: 1080 });
  if (process.argv.includes("--high") && !process.env.CI) {
    await page.locator('[data-go="settings"]:visible').first().click();
    await page.locator('[data-key="quality"]').selectOption("2");
    await page.keyboard.press("Escape");
  }
  const sunset = process.argv.includes("--sunset");
  if (process.argv.includes("--fixed")) {
    await page.locator('[data-go="time"]:visible').first().click();
    await page.locator('[data-key="solarRate"]').selectOption("0");
    await page.getByRole("button", { name: "Aplicar", exact: true }).click();
  }
  if (process.argv.includes("--basic")) {
    await page.locator('[data-go="settings"]:visible').first().click();
    await page.locator('[data-key="quality"]').selectOption("0");
    await page.keyboard.press("Escape");
  }
  const alferez = process.argv.includes("--alferez");
  const feria = process.argv.includes("--feria");
  const gc23 = process.argv.includes("--gc23");
  const station = process.argv.includes("--station");
  const farinos = process.argv.includes("--farinos");
  const mall = process.argv.includes("--mall");
  const avenue =
    station || farinos || mall || process.argv.includes("--avenue");
  const night = process.argv.includes("--night");
  const signals = night || process.argv.includes("--signals");
  const change = process.argv.includes("--change");
  const arena = process.argv.includes("--arena");
  const mist = process.argv.includes("--mist");
  if (mist) {
    await page.locator('[data-go="time"]:visible').first().click();
    await page.locator('[data-key="hour"]').fill("22");
    await page.locator('[data-key="minute"]').fill("00");
    await page.locator('[data-key="solarRate"]').selectOption("0");
    await page.getByRole("button", { name: "Aplicar", exact: true }).click();
    for (const action of [
      "weather",
      "mist",
      "mistSet:75",
      "traffic",
      "trafficSet:3",
    ])
      await page
        .locator('[data-go="' + action + '"]:visible')
        .first()
        .click();
    assert.match(await page.innerText("#weather"), /Niebla · 75 m/);
  }
  const water = process.argv.includes("--water");
  const rain = water || arena || process.argv.includes("--rain");
  if (rain) {
    await page.locator('[data-go="weather"]:visible').first().click();
    if (water) {
      await page.locator('[data-go="water"]').click();
      await page.locator('[data-go="waterSet:2"]').click();
    } else await page.locator('[data-go="weatherSet:2"]').click();
  }
  const reverse = process.argv.includes("--reverse");
  if (gc23) {
    await page.click("#place");
    await page.locator('[data-go="venue:22"]').click();
    assert.match(await page.locator("#street").innerText(), /GC-23/);
  } else if (signals || arena || change) {
    for (const action of night
      ? ["academy", "lesson:22", "nightPractice"]
      : signals
        ? ["academy", "lesson:11", "signalPractice"]
        : change
          ? ["academy", "lesson:14", "changePractice"]
          : ["academy", "lesson:23", "rainPractice"])
      await page
        .locator('[data-go="' + action + '"]:visible')
        .first()
        .click();
  } else if (reverse) {
    for (const action of ["academy", "lesson:15", "parkPractice"])
      await page
        .locator('[data-go="' + action + '"]:visible')
        .first()
        .click();
  } else if (feria || alferez) {
    await page.click("#place");
    await page
      .locator(alferez ? '[data-go="venue:14"]' : '[data-go="venue:13"]')
      .click();
    assert.match(
      await page.locator("#street").innerText(),
      alferez ? /Alférez Provisional/ : /Hoya del Enamorado/,
    );
    await page.locator('[data-go="traffic"]:visible').first().click();
    await page.locator('[data-go="trafficSet:3"]').click();
  } else if (avenue) {
    await page.click("#place");
    await page
      .locator(
        station
          ? '[data-go="venue:20"]'
          : farinos
            ? '[data-go="venue:18"]'
            : mall
              ? '[data-go="venue:15"]'
              : '[data-go="venue:11"]',
      )
      .click();
    if (mall)
      for (const action of ["weather", "wind", "windSet:3"])
        await page
          .locator('[data-go="' + action + '"]:visible')
          .first()
          .click();
    assert.match(
      await page.locator("#street").innerText(),
      station
        ? /Siete Palmas/
        : farinos
          ? /Hoya de la Gallina/
          : /Pintor Felo Monzón/,
    );
    await page.locator('[data-go="traffic"]:visible').first().click();
    await page.locator('[data-go="trafficSet:3"]').click();
  } else if (process.argv.includes("--bus")) {
    await page.click("#place");
    await page.locator('[data-go="venue:7"]').click();
    assert.match(await page.locator("#street").innerText(), /Albahaca/);
  }
  if (sunset) {
    const select = async (name) =>
      page
        .locator('[data-go="' + name + '"]:visible')
        .first()
        .click();
    await select("time");
    await page.locator("#solarDate").fill("2026-12-21");
    await page.locator('[data-key="hour"]').fill("17");
    await page.locator('[data-key="minute"]').fill("18");
    await page.locator('[data-key="solarRate"]').selectOption("3");
    await page.getByRole("button", { name: "Aplicar", exact: true }).click();
    if (!avenue) {
      await select("traffic");
      await select("trafficSet:3");
    }
    await select("weather");
    await select("wind");
    await select("windSet:3");
  }
  const cameras = process.argv.includes("--cameras");
  if (cameras)
    await page.evaluate(() => {
      const gl = WebGL2RenderingContext.prototype;
      window.links = 0;
      const link = gl.linkProgram;
      gl.linkProgram = function (...args) {
        window.links++;
        return link.apply(this, args);
      };
      document.querySelector("#go").addEventListener(
        "click",
        () => {
          window.began = performance.now();
        },
        { capture: true, once: true },
      );
    });
  await page.click("#go");
  await page.waitForSelector("#streetNow:not(:empty)");
  if (gc23) assert.match(await page.innerText("#streetNow"), /GC-23/);
  if (process.argv.includes("--navigation")) {
    await page.locator("#entry").waitFor({ state: "detached" });
    if (!(await page.innerText("#cycle")).includes("Conductor"))
      await page.keyboard.press("c");
    await page.waitForSelector("#sim.cockpit");
    for (const phase of ["before", "navigation", "after"]) {
      if (phase === "navigation") await page.keyboard.down("7");
      if (phase === "after") await page.keyboard.up("7");
      await page.waitForTimeout(650);
      assert.equal(Number(await page.innerText("#speed")), 0);
      assert.match(await page.innerText("#cycle"), /Conductor/);
      await page.screenshot({
        path: ".cache/console-" + phase + ".jpg",
        quality: 94,
      });
    }
  }
  if (mist) {
    await page.keyboard.press("g");
    await page.locator("#status").filter({ hasText: "Antiniebla" }).waitFor();
  }
  if (cameras) {
    const moving = process.argv.includes("--moving");
    if (moving) {
      await page.keyboard.down("w");
      await page.waitForFunction(
        () => Number(document.querySelector("#speed").textContent) >= 28,
      );
      await page.keyboard.up("w");
    } else await page.keyboard.down("s");
    if (sunset) await page.keyboard.press("l");
    if (rain) await page.keyboard.press("v");
    const readings = await page.evaluate(async (moving) => {
      const next = () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => resolve(performance.now())),
        );
      const started = moving ? null : (await next()) - window.began;
      const startView = document.querySelector("#cycle").textContent;
      const entry = document.querySelector("#entry") !== null;
      const initialFrames = [];
      let previous = await next();
      for (let i = 0; i < 60; i++) {
        const now = await next();
        initialFrames.push(now - previous);
        previous = now;
      }
      const initialPrograms = window.links;
      const button = document.querySelector("#cycle");
      const views = [];
      const speeds = [];
      const speed = document.querySelector("#speed");
      let prev = await next();
      for (let j = 0; j < 18; j++) {
        const before = window.links;
        const dt = [];
        button.click();
        for (let i = 0; i < 30; i++) {
          const now = await next();
          if (moving) speeds.push(Number(speed.textContent));
          dt.push(now - prev);
          prev = now;
        }
        views.push({
          name: button.textContent,
          links: window.links - before,
          first: Math.round(dt[0]),
          max: Math.round(Math.max(...dt)),
          over50: dt.filter((x) => x > 50).length,
        });
      }
      return {
        started,
        startView,
        entry,
        initialMax: Math.max(...initialFrames),
        initialPrograms,
        ...(moving && {
          slowest: Math.min(...speeds),
          fastest: Math.max(...speeds),
          street: document.querySelector("#streetNow").textContent,
        }),
        views,
      };
    }, moving);
    console.log(JSON.stringify(readings));
    if (moving) assert.ok(readings.slowest > 0);
    assert.equal(readings.entry, false);
    // A navigation check has already selected the driver's camera.
    const order = [
      "Exterior",
      "Conductor",
      "Capó",
      "Parachoques",
      "Acompañante",
      "Rueda",
      "Trasera",
      "Panorámica",
      "Instructor",
    ];
    const first = process.argv.includes("--navigation") ? 1 : 0;
    assert.ok(readings.startView.includes(order[first]));
    for (const [i, v] of readings.views.entries())
      assert.ok(v.name.includes(order[(first + i + 1) % order.length]), v.name);
    assert.equal(readings.views.at(-1).name, readings.startView);
    assert.equal(new Set(readings.views.map((v) => v.name)).size, 9);
    assert.deepEqual(issues, []);
    return;
  }
  if (mall) assert.match(await page.locator("#modeNow").innerText(), /km\/h/);
  if (avenue)
    assert.match(
      await page.locator("#streetNow").innerText(),
      station
        ? /Siete Palmas/
        : farinos
          ? /Hoya de la Gallina/
          : /Pintor Felo Monzón/,
    );
  if (signals) {
    if (night) await page.keyboard.press("l");
    await page.keyboard.down("s");
    assert.match(
      await page.locator("#streetNow").innerText(),
      alferez ? /Alférez Provisional/ : /Hoya del Enamorado/,
    );
  } else if (change) {
    await page.keyboard.down("s");
    assert.match(
      await page.locator("#streetNow").innerText(),
      /Fondos del Segura/,
    );
  } else if (arena) {
    await page.keyboard.down("s");
    await page.keyboard.press("l");
    await page.keyboard.press("v");
    assert.match(
      await page.locator("#streetNow").innerText(),
      /Matías Vega Guerra/,
    );
  } else if (station) {
    await page.keyboard.down("s");
  } else if (reverse) {
    await page.keyboard.down("s");
    await page.waitForTimeout(700);
    await page.keyboard.press("r");
    await page.waitForTimeout(380);
    await page.keyboard.press("Space");
  } else {
    await page.keyboard.down("w");
    await page.waitForTimeout(3000);
    if (process.env.CI)
      await page.waitForFunction(
        () => Number(document.querySelector("#speed").textContent) > 5,
      );
    await page.keyboard.up("w");
    const speed = Number(await page.locator("#speed").innerText());
    console.log("km/h", speed);
    assert.ok(speed > 5);
    if (
      sunset ||
      alferez ||
      feria ||
      avenue ||
      process.argv.includes("--bus")
    ) {
      await page.keyboard.down("s");
      await page.waitForFunction(
        () => Number(document.querySelector("#speed").innerText) === 0,
      );
    }
  }
  if (sunset) await page.keyboard.press("l");
  for (const name of ["exterior", "cabina"]) {
    if (name === "cabina") {
      await page.keyboard.press("c");
      if (rain && !arena) await page.keyboard.press("v");
    }
    const bench = await page.evaluate(
      async (duration) => {
        const clock = () =>
          document.querySelector("#status").textContent.slice(0, 5);
        const begin = clock();
        const long = [];
        const canvas = document.querySelector("#view");
        const start = performance.now(),
          dt = [];
        let last = start;
        await new Promise((resolve) =>
          requestAnimationFrame(function tick(t) {
            if (t > last) dt.push(t - last);
            if (t - last > 50) long.push([clock(), Math.round(t - last)]);
            last = t;
            if (t - start < duration) requestAnimationFrame(tick);
            else resolve();
          }),
        );
        dt.sort((a, b) => a - b);
        return {
          begin,
          end: clock(),
          longFrames: long.length,
          pauses: long.slice(0, 5),
          max: dt.at(-1),
          p99: dt[Math.floor(0.99 * dt.length)],
          width: canvas.width,
          height: canvas.height,
          frames: dt.length,
          ms: last - start,
          fps: (dt.length * 1000) / (last - start),
          p95: dt[Math.floor(0.95 * dt.length)],
        };
      },
      sunset ? 32000 : 6000,
    );
    console.log(name, bench);
    if (sunset) assert.notEqual(bench.begin, bench.end);
    if (reverse) {
      assert.match(await page.locator("#gear").textContent(), /R/);
      assert.equal(Number(await page.locator("#speed").innerText()), 0);
    }
    if (process.argv.includes("--local") || process.argv.includes("--capture"))
      await page.screenshot({
        path:
          ".cache/test-" +
          (station
            ? "station-"
            : farinos
              ? "farinos-"
              : mall
                ? "mall-"
                : alferez
                  ? "alferez-"
                  : feria
                    ? "feria-"
                    : avenue
                      ? "avenue-"
                      : signals
                        ? night
                          ? "night-"
                          : "signals-"
                        : change
                          ? "change-"
                          : arena
                            ? "arena-"
                            : reverse
                              ? "reverse-"
                              : "") +
          (mist ? "mist-" : rain ? "rain-" : "dry-") +
          name +
          ".jpg",
        quality: 95,
      });
  }
  await page.keyboard.press("Escape");
  console.log(await page.locator("#telemetry").innerText());
  await page.screenshot({ path: ".cache/desktop.png" });
  assert.deepEqual(issues, []);
}
try {
  await test();
} finally {
  await app.close();
}
