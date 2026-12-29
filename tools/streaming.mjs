import { chromium } from "playwright-core";
import { setTime } from "./time-input.mjs";
import { meetingName, passMeeting, checkMeeting } from "./meeting-input.mjs";
import assert from "node:assert/strict";
import { startName, startStreet } from "./venue-input.mjs";
// Test the real sector builder and data cache while tracking when groups
// become available. Time intervals here are not a GPU benchmark.
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  const page = await browser.newPage();
  page.on("response", (response) => {
    if (response.status() >= 400)
      console.log(response.status(), response.url().split("?")[0]);
  });
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  if (process.argv[2] && !process.argv[2].startsWith("--"))
    await drive(page, process.argv[2], process.argv[3]);
  else await sectors(page);
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
// Exercise the real key bindings, dashboard and neutral gear in free
// driving. Pick an approach with a sustained grade, e.g. --giro-south.
async function handOnGrade(page) {
  const wait = (moving) =>
    page.waitForFunction((moving) => {
      const v = Number(document.querySelector("#speed").textContent);
      return moving ? v >= 2 : v === 0;
    }, moving);
  const hold = async () => {
    await page.waitForFunction(
      () =>
        document.querySelector("#gear").textContent === "N" &&
        document.querySelector("#status").textContent.includes("FRENO"),
    );
    await wait(false);
    return page.evaluate(async () => {
      const label = () =>
        document.querySelector("#modeNow").textContent.match(/\d+:\d+/)?.[0];
      const start = label();
      let frames = 0;
      for (;;) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (
          document.querySelector("#gear").textContent !== "N" ||
          !document.querySelector("#status").textContent.includes("FRENO") ||
          Number(document.querySelector("#speed").textContent) !== 0
        )
          throw Error("El coche no quedó retenido en N");
        frames++;
        if (start && label() !== start && frames >= 12) return frames;
        if (frames > 400) throw Error("Reloj parado");
      }
    });
  };
  await page.keyboard.down("Space");
  await page.keyboard.press("n");
  const first = await hold();
  await page.keyboard.up("Space");
  await wait(true);
  const speed = Number(await page.innerText("#speed"));
  assert.doesNotMatch(await page.innerText("#status"), /FRENO/);
  await page.keyboard.down("s");
  await wait(false);
  await page.keyboard.down("Space");
  await page.keyboard.up("s");
  const second = await hold();
  console.log(
    "N",
    first,
    "fotogramas, libre",
    speed,
    "km/h, retenido",
    second,
    "fotogramas",
  );
}

async function sectors(page) {
  const url = "http://127.0.0.1:5173/";
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><body></body>',
    }),
  );
  await page.goto(url);
  const data = await page.evaluate(async (slope) => {
    const { load } = await import("/core/network.ts");
    const { World } = await import("/apps/web/world.ts");
    const net = await load();
    await net.loadSurface();
    const out = [];
    const next = () => new Promise((r) => requestAnimationFrame(r));
    const a = slope
      ? net.point(56430, 0.468, true)
      : net.point(20021, 0.23, true);
    const b = slope
      ? net.point(56431, 0.31, true)
      : net.point(20021, 0.31, true);
    const key = (p) => Math.floor(p.x / 160) + "_" + Math.floor(p.z / 160);
    if (
      key(a) !== (slope ? "287_71" : "286_70") ||
      key(b) !== (slope ? "287_72" : "286_71")
    )
      throw Error("La salida ya no cruza el límite estudiado");
    for (const quality of [0, 1, 2]) {
      const world = new World(net, quality, true);
      const radius = quality === 2 ? 2 : 1,
        span = 2 * radius + 1;
      const check = (p) => {
        const ids = new Set();
        for (let x = -radius; x <= radius; x++)
          for (let z = -radius; z <= radius; z++)
            ids.add(
              Math.floor(p.x / 160) + x + "_" + (Math.floor(p.z / 160) + z),
            );
        if (world.sectors.size !== ids.size || world.pending.size)
          throw Error("Carga parcial");
        for (const id of ids) {
          if (
            world.sectors.get(id)?.parent !== world.root ||
            !world.footprints.has(id)
          )
            throw Error("Falta malla o colisión " + id);
        }
        for (const m of [world.footprints, world.trunks, world.lamps])
          for (const k of m.keys())
            if (/^\d+_\d+$/.test(k) && !ids.has(k))
              throw Error("Sector obsoleto " + k);
      };
      await world.update(a);
      check(a);
      const current = world.sectors.get(key(b));
      const published = () => {
        for (const id of world.pending.keys())
          if (
            !world.sectors.has(id) &&
            [world.footprints, world.trunks, world.lamps].some((m) => m.has(id))
          )
            throw Error("Datos parciales de " + id);
      };
      const wait = world.update(b, true);
      const counts = [];
      for (let i = 0; i < 80; i++) {
        await next();
        published();
        if (world.sectors.get(key(b)) !== current)
          throw Error("Se sustituyó la celda activa");
        if (world.pending.size || counts.length)
          counts.push(world.sectors.size);
        if (counts.length && !world.pending.size) break;
      }
      await wait;
      check(b);
      if (
        !counts.length ||
        counts[0] !== span * (span - 1) ||
        counts.at(-1) !== span * span ||
        counts.some((n, i) => i > 0 && n - counts[i - 1] > 1)
      )
        throw Error("Cadencia " + counts.join());
      const turn = world.update(a, true);
      await next();
      await Promise.all([turn, world.update(b, true)]);
      check(b);
      const returning = world.update(a, true);
      await next();
      const pending = world.pending.size;
      world.destroy();
      await returning;
      if (world.pending.size || !pending)
        throw Error("Cierre con trabajos pendientes");
      out.push({ quality, counts, pending });
    }
    return out;
  }, process.argv.includes("--slope"));
  console.log(data);
  assert.equal(data.length, 3);
}
// In the published build use only the displayed controls. From the
// default start the next 160 m sector begins after about seven metres.
// The speed targets are in km/h. The HUD rounds the distance to 10 m.
// The final interval in metres is checked against the session report.
function pilarPlan() {
  const has = (flag) => process.argv.includes(flag);
  // Donante starts on the last straight before the STOP. Diego starts
  // farther back and passes the mouth of Donante on the second launch.
  if (has("--donante") || has("--pilar-south"))
    return {
      first: 10,
      second: 14,
      hold: "0.00",
      end: "0.02",
      range: [15, 21],
    };

  if (has("--recta-down"))
    return {
      first: 21,
      second: 27,
      hold: "0.02",
      end: "0.05",
      range: [46, 59],
    };
  if (has("--talud-down"))
    return {
      first: 21,
      second: 16,
      hold: "0.02",
      end: "0.03",
      range: [25, 34],
    };
  if (has("--talud-up") || has("--recta-up"))
    return { first: 9, second: 17, hold: "0.00", end: "0.02", range: [16, 24] };
  // The downhill run keeps gaining speed after the accelerator is
  // released. Brake at the first 10 m indication so the front of the
  // compact stays behind the line 20 m from the initial reference.
  if (
    has("--mimosa-454") ||
    has("--mimosa-506") ||
    has("--gardenia") ||
    has("--nardo") ||
    has("--violeta") ||
    has("--hortensia") ||
    has("--acacia") ||
    has("--isleta") ||
    has("--bosch") ||
    has("--ojeda") ||
    has("--ojeda-nardo") ||
    has("--ojeda-norte") ||
    has("--ramblas") ||
    has("--juan-403") ||
    has("--juan-404") ||
    has("--gregorio-north") ||
    has("--gregorio-south")
  )
    return {
      first: 10,
      second: 16,
      hold: "0.00",
      end: "0.02",
      range: [14, 23],
    };
  if (has("--arch-descent"))
    return {
      first: 10,
      second: 18,
      hold: "0.00",
      end: "0.02",
      range: [18, 24],
    };
  if (has("--arch-in"))
    return { first: 10, second: 18, hold: "0.00", end: "0.01", range: [8, 14] };
  if (
    has("--arch-climb") ||
    has("--arch-out") ||
    has("--reina-zebra") ||
    has("--albahaca-up") ||
    has("--albahaca-down")
  )
    return {
      first: 10,
      second: 16,
      hold: "0.00",
      end: "0.02",
      range: [16, 19],
    };
  assert.ok(has("--pilar-cross") || has("--pilar-return"));
  return { first: 22, second: 29, hold: "0.02", end: "0.05", range: [40, 59] };
}

// Start on the alignment before the crossing and wait for both directions
// of the simulated traffic to yield.
async function pilarDrive(page, plan) {
  const stop = async () => {
    await page.keyboard.down("s");
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").textContent) === 0,
    );
  };
  const gas = async (target) => {
    await page.keyboard.down("w");
    await page.waitForFunction(
      (min) => Number(document.querySelector("#speed").textContent) >= min,
      target,
    );
    await page.keyboard.up("w");
  };
  const reach = (km) =>
    page.waitForFunction(
      (km) =>
        document
          .querySelector("#modeNow")
          .textContent.replace(",", ".")
          .includes(km + " km"),
      km,
    );
  await gas(plan.first);
  if (plan.hold !== "0.00") await reach(plan.hold);
  await stop();
  const checkHold = async () => {
    const mode = await page.innerText("#modeNow");
    assert.ok(mode.replace(",", ".").includes(plan.hold + " km"), mode);
    return mode;
  };
  console.log("Espera", await checkHold());
  await page.waitForFunction(() =>
    /00:1[789]/.test(document.querySelector("#modeNow").textContent),
  );
  assert.equal(await page.innerText("#speed"), "0");
  await checkHold();
  await page.keyboard.up("s");
  await gas(plan.second);
  await reach(plan.end);
  await stop();
}

async function drive(page, url, module) {
  page.setDefaultTimeout(120000);
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  await page.goto(url);
  await page.waitForSelector("#go:enabled");
  if (module && !module.startsWith("--"))
    assert.equal(
      await page.locator('script[src*="' + module + '"]').count(),
      1,
    );
  const slope = process.argv.includes("--slope");
  const flick = process.argv.includes("--harald");
  const oval = process.argv.includes("--diaz");
  const arena = process.argv.includes("--arena");
  const north = ["--north", "--north-up", "--north-down"].some((s) =>
    process.argv.includes(s),
  );
  const uphill =
      process.argv.includes("--north-up") ||
      process.argv.includes("--mouth-up"),
    downhill =
      process.argv.includes("--north-down") ||
      process.argv.includes("--mouth-down");
  const mouth = north || uphill || downhill || process.argv.includes("--mouth");
  const lateral = mouth && !uphill && !downhill;
  const fork = !!meetingName || mouth || process.argv.includes("--fork");
  const palms = fork || process.argv.includes("--palms");
  const rise = palms || process.argv.includes("--rise");
  const bend = rise || process.argv.includes("--court");
  const island = process.argv.includes("--aulaga");
  const fromNorth = bend || island || process.argv.includes("--pirez");
  const school = fromNorth || process.argv.includes("--saramago");
  const paseoEnd = !!startName || process.argv.includes("--paseo-end");
  const paseo = paseoEnd || process.argv.includes("--paseo");
  const avenue = paseo || process.argv.includes("--avenue");
  const mall = process.argv.includes("--mall");
  const junction = process.argv.includes("--alferez");
  const feria = process.argv.includes("--feria");
  const signal = process.argv.includes("--central");
  const road = arena
    ? /Matías Vega Guerra/
    : oval
      ? /Carretera del Norte/
      : flick
        ? /Harald Flick/
        : school
          ? bend
            ? palms
              ? /Alférez Provisional/
              : /Germán Pirez/
            : /Albahaca/
          : avenue || mall
            ? startStreet
            : slope || junction
              ? /Alférez Provisional/
              : /Hoya del Enamorado/;
  if (
    slope ||
    flick ||
    oval ||
    arena ||
    signal ||
    feria ||
    school ||
    avenue ||
    mall ||
    junction
  ) {
    await page.click("#place");
    await page
      .locator('[data-go^="venue:"]')
      .filter({
        hasText:
          meetingName ??
          (north
            ? uphill
              ? "Alférez Provisional · Paso del extremo norte"
              : downhill
                ? "Alférez Provisional · Bajada hacia el paso norte"
                : "Alférez Provisional · STOP norte de la lateral"
            : school
              ? fromNorth
                ? island
                  ? "Albahaca · Isleta de Aulaga"
                  : bend
                    ? rise
                      ? palms
                        ? fork
                          ? mouth
                            ? uphill
                              ? "Alférez Provisional · Subida hacia La Feria"
                              : downhill
                                ? "Alférez Provisional · Bajada hacia la lateral"
                                : "Alférez Provisional · Salida sur de la lateral"
                            : "Alférez Provisional · Paso junto a la isleta"
                          : "Alférez Provisional · Paso de las palmeras"
                        : "Germán Pirez · Subida a Alférez"
                      : "Germán Pirez · Aparcamiento en batería"
                    : "Albahaca · Hacia Hoya del Enamorado"
                : "Guagua 35 · Albahaca hacia La Ballena"
              : avenue
                ? paseo
                  ? paseoEnd
                    ? (startName ??
                      "Pintor Felo Monzón · Hacia la rotonda Valeriano García Vilela")
                    : "Siete Palmas · Paseo de Pintor Felo Monzón"
                  : "Semáforo · Avenida Pintor Felo Monzón"
                : mall
                  ? "Centro Comercial Siete Palmas"
                  : junction
                    ? "Alférez Provisional · Avenida de La Feria"
                    : feria
                      ? "Glorieta de Hoya del Enamorado y La Feria"
                      : signal
                        ? "Semáforo · Hoya del Enamorado"
                        : arena
                          ? "Carril bici · Gran Canaria Arena"
                          : oval
                            ? "Rotonda Doctor Juan"
                            : flick
                              ? "Harald Flick"
                              : "Ladera de Los Tarahales"),
      })
      .click();
  }
  await click("settings");
  await page.locator('[data-key="quality"]').selectOption("2");
  await page.keyboard.press("Escape");
  await click("weather");
  await click("water");
  await click("waterSet:3");
  await click("traffic");
  await click("trafficSet:3");
  if (process.argv.includes("--night")) await setTime(page, "22");
  await page.click("#go");
  await page.waitForSelector("#streetNow:not(:empty)");
  await page.waitForSelector("#entry", { state: "detached" });
  assert.match(await page.innerText("#streetNow"), road);
  if (!(await page.innerText("#cycle")).includes("Conductor"))
    await page.keyboard.press("c");
  const rada = !!startName?.startsWith("Pablo Rada");
  const plan = process.argv.includes("--pilar-drive") ? pilarPlan() : null;
  if (plan) await pilarDrive(page, plan);
  else if (meetingName) await passMeeting(page);
  else if (process.argv.includes("--neutral")) await handOnGrade(page);
  else {
    await page.keyboard.down("w");
    await page.waitForFunction(
      (target) => Number(document.querySelector("#speed").textContent) > target,
      rada ? 24 : lateral || startName ? 14 : 21,
    );
    await page.keyboard.up("w");
    // Brake on the tangent before the lateral curves past the parking row.
    // Both main-road approaches have enough room for the longer test.
    if (rada)
      await page.waitForFunction(() =>
        /0[.,]03 km/.test(document.querySelector("#modeNow").textContent),
      );
    else if (!flick && !oval && !lateral && !startName)
      await page.waitForFunction(
        (slope) =>
          (slope ? /0[.,]0[4-9] km/ : /0[.,]0[3-9] km/).test(
            document.querySelector("#modeNow").textContent,
          ),
        slope,
      );
    await page.keyboard.down("s");
    await page.waitForFunction(
      () => Number(document.querySelector("#speed").textContent) === 0,
    );
  }
  assert.match(await page.innerText("#cycle"), /Conductor/);
  console.log(
    await page.innerText("#streetNow"),
    await page.innerText("#modeNow"),
  );
  await page.keyboard.press("Escape");
  await page.keyboard.up("s");
  if (process.argv.includes("--neutral")) await page.keyboard.up("Space");
  await page.click("#finish");
  await page.waitForSelector("dialog[open]");
  const report = await page.innerText("dialog");
  console.log(report.slice(0, 480));
  assert.match(report, road);
  if (meetingName) checkMeeting(report);
  if (rada) {
    assert.match(report, /0 calados/);
    assert.match(report, /min · [23]\d m/);
    assert.match(report, /1 frenada/);
  }
  if (plan) {
    assert.match(report, /2 frenadas/);
    assert.match(report, /0 calados/);
    assert.match(report, /2 aceleraciones/);
    assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
    const metres = Number(report.match(/min · (\d+) m/)?.[1]);
    const [min, max] = plan.range;
    assert.ok(metres >= min && metres <= max, report);
  }
  if (startName)
    assert.doesNotMatch(report, /Contacto con |Colisión con |Atropello/);
  if (mouth) {
    assert.match(report, /1 frenada/);
    assert.doesNotMatch(report, /Contacto con |Colisión con /);
  }
}
