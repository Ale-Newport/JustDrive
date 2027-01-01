// Build dist first. Exercise two launches of one profile, then retire it.
// rAF callbacks include compositor scheduling and stalls, not GPU timings.
import executablePath from "electron";
import { cadenceBins, measureFrames } from "./frame-series.mjs";
import { varyPrograms } from "./cold-shaders.mjs";
import { beginStartupTrace, endStartupTrace } from "./startup-trace.mjs";
const syncUploads = process.argv.includes("--sync-uploads");
const traceStartup = syncUploads || process.argv.includes("--trace-startup");
import { setTime } from "./time-input.mjs";
import { meetingName, passMeeting, checkMeeting } from "./meeting-input.mjs";
import { _electron as electron } from "playwright-core";
import { resolve } from "node:path";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { startName, startStreet } from "./venue-input.mjs";
import { cpus } from "node:os";
import { observeHost } from "./thermal-observer.mjs";

mkdirSync(".cache", { recursive: true });
const profile = mkdtempSync(resolve(".cache/desktop-benchmark-"));
console.log(process.platform, process.arch, cpus()[0]?.model);
const issues = [];
const slope = process.argv.includes("--slope");
const oval = process.argv.includes("--diaz");
const minute = process.argv.includes("--minute");
const sunset = process.argv.includes("--sunset");
const crawl = process.argv.includes("--crawl") || sunset;
const cpuStudy = process.argv.includes("--trace-cpu");
const traceClock = process.argv.includes("--trace-clock");
const mixGPU = process.argv.includes("--trace-mix");
const traceGPU = mixGPU || process.argv.includes("--trace-gpu");
const through = process.argv.includes("--through");
const shortWindow = process.argv.includes("--reported-4gb");
if (shortWindow) assert.ok(through && !process.argv.includes("--low"));
// The corridor controller needs the temporary build. Run memory sampling
// without per-pass or GPU instrumentation, including on the long route.
const memoryStudy = process.argv.includes("--trace-memory");
const heapFirst = process.argv.includes("--heap-first");
const early = process.argv.includes("--memory-early");
if (early)
  assert.ok(
    memoryStudy && crawl && !through,
    "--memory-early requiere --trace-memory con --crawl o --sunset",
  );
if (heapFirst) assert.ok(memoryStudy, "--heap-first requiere --trace-memory");
const traceWork = process.argv.includes("--trace-work");
const tracePasses =
  traceWork ||
  (through && !memoryStudy && !cpuStudy) ||
  traceGPU ||
  traceClock ||
  process.argv.includes("--trace-passes");
const vary = process.argv.includes("--vary-programs");
const traceDisplays = process.argv.includes("--trace-displays");
const tracePlates = process.argv.includes("--trace-plates");
const traceWalks = process.argv.includes("--trace-walks");
const traceFlow = traceWalks || process.argv.includes("--trace-flow");
if (tracePlates)
  assert.ok(
    !traceDisplays && !syncUploads,
    "Usa un único observador de texturas",
  );
if (traceDisplays)
  assert.ok(
    crawl && !process.argv.includes("--low"),
    "Usa --trace-displays con --crawl o --sunset en Alta",
  );
const tracePresentation = process.argv.includes("--trace-presentation");
const traceTasks = process.argv.includes("--trace-tasks");
if (traceTasks)
  assert.ok(
    tracePresentation && process.argv.includes("--gc23") && !through,
    "Usa --trace-tasks con --trace-presentation y --gc23 en la salida norte corta",
  );
const tracePressure = process.argv.includes("--trace-pressure");
// Read the system state in Electron even without the compositor trace.
const inspectArg = process.argv.indexOf("--inspect-ms");
if (inspectArg !== -1)
  assert.ok(
    tracePresentation &&
      tracePasses &&
      Number.isFinite(Number(process.argv[inspectArg + 1])),
    "Usa --inspect-ms con el instante en milisegundos, --trace-presentation y --trace-passes",
  );
if (tracePresentation || tracePressure)
  assert.ok(
    !memoryStudy && !traceStartup && !vary,
    "Usa otra ejecución para los perfiles de memoria, compilación y arranque",
  );
const traceFrames =
  cpuStudy ||
  traceFlow ||
  tracePlates ||
  tracePresentation ||
  tracePressure ||
  through ||
  vary ||
  minute ||
  crawl ||
  tracePasses ||
  process.argv.includes("--trace-frames");
const tracePrograms = process.argv.includes("--trace-programs");
const arena = process.argv.includes("--arena");
const north = ["--north", "--north-up", "--north-down"].some((s) =>
  process.argv.includes(s),
);
const uphill =
    process.argv.includes("--north-up") || process.argv.includes("--mouth-up"),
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
const escaleritas = process.argv.includes("--gc23-south");
const tunnel = escaleritas || process.argv.includes("--gc23");
if (through) assert.ok(tunnel && !crawl && !minute);
if (tunnel)
  assert.ok(
    !mall &&
      !arena &&
      !meetingName &&
      !startName &&
      !(escaleritas && process.argv.includes("--gc23")),
    "Usa una sola salida con --gc23 o --gc23-south",
  );
const junction = process.argv.includes("--alferez");
const feria = process.argv.includes("--feria");
const short = oval || feria || school || avenue || mall || junction;
const moving =
  tunnel || arena || short || slope || process.argv.includes("--moving");
if (memoryStudy)
  assert.ok(
    traceFrames &&
      (crawl || tunnel) &&
      !traceStartup &&
      !tracePasses &&
      !traceDisplays &&
      !vary &&
      !minute &&
      !process.argv.includes("--study"),
    "Usa --trace-memory con --trace-frames en la GC-23 o con --crawl o --sunset en Hoya y Felo.",
  );
const routeMemory = memoryStudy
  ? (await import("./route-memory.mjs")).routeMemory
  : null;
if (crawl)
  assert.ok(
    !minute &&
      !escaleritas &&
      !meetingName &&
      !slope &&
      !school &&
      !junction &&
      !oval &&
      !arena &&
      (!avenue || startName?.includes("Recta del solar")) &&
      !feria &&
      moving &&
      !process.argv.includes("--study") &&
      !(sunset && process.argv.includes("--night")),
    "Usa --crawl o --sunset con --moving, --mall, --solar-north o --solar-south.",
  );
if (minute)
  assert.ok(
    moving && !meetingName && !process.argv.includes("--study"),
    "Usa --minute con una salida en movimiento sin encuentro ni estudio.",
  );
const study = process.argv.includes("--study")
  ? await import("./scene-study.mjs")
  : null;
const cabinStudy = process.argv.includes("--cabin");
const panelStudy = process.argv.includes("--panels");
assert.ok(
  !panelStudy || (study && !cabinStudy),
  "Usa --panels con --study y sin --cabin",
);
assert.ok(
  !cabinStudy || (study && moving && !process.argv.includes("--low")),
  "Usa --cabin con --study y --moving o --mall en Alta",
);
const menuStudy = process.argv.includes("--trace-menu");
const startupOnly = process.argv.includes("--startup-only");
if (startupOnly)
  assert.ok(
    menuStudy && !traceFrames && !tracePrograms && !meetingName && !vary,
    "Usa --startup-only con --trace-startup y --trace-menu sin mediciones de marcha",
  );
assert.ok(
  !menuStudy || (traceStartup && !study),
  "Usa --trace-menu junto con --trace-startup y sin --study",
);
assert.ok(
  !tracePasses || (!study && !menuStudy),
  "Usa las medidas de pasadas en una ejecución independiente",
);
// Use the very same driver and Electron runtime to compare two extracted
// candidate bundles, without replacing the project's dist folder.
const candidateArg = process.argv.indexOf("--candidate-dir");
let candidate;
if (traceWalks)
  assert.ok(
    crawl && !mall && !tunnel && !startName,
    "Usa --trace-walks en Hoya con --moving y --crawl o --sunset",
  );
if (traceFlow)
  assert.ok(
    moving && !study && !menuStudy && !memoryStudy && candidateArg === -1,
    "Usa --trace-flow durante un recorrido con la compilación temporal",
  );
if (cpuStudy)
  assert.ok(
    moving &&
      (crawl || tunnel) &&
      !traceStartup &&
      !traceFlow &&
      !memoryStudy &&
      !tracePresentation &&
      !tracePressure &&
      !tracePasses &&
      !traceDisplays &&
      !tracePlates &&
      !vary &&
      !study &&
      !minute &&
      candidateArg === -1,
    "Usa --trace-cpu solo con --crawl, --sunset o la GC-23 en una medición independiente",
  );
if (candidateArg !== -1) {
  assert.ok(
    (crawl || (tunnel && !through && !memoryStudy)) &&
      !study &&
      !menuStudy &&
      !tracePasses,
  );
  const arg = process.argv[candidateArg + 1];
  assert.ok(
    arg && !arg.startsWith("--"),
    "Indica la carpeta Resources/app del paquete de pruebas",
  );
  candidate = resolve(arg);
  const pkg = JSON.parse(
    readFileSync(resolve(candidate, "package.json"), "utf8"),
  );
  assert.equal(pkg.name, "justdrive-pruebas");
  assert.equal(pkg.main, "apps/desktop/main.cjs");
  const html = readFileSync(resolve(candidate, "dist/index.html"), "utf8");
  const entry = html.match(/assets\/(index-[\w-]+)\.js/)?.[1];
  assert.ok(entry);
  console.log(JSON.stringify({ candidate: pkg.version, entry }));
}
const directory = study
  ? await study.studyBuild(
      panelStudy ? "panels" : cabinStudy ? "scene" : "filter",
    )
  : menuStudy
    ? await (await import("./scene-study.mjs")).studyBuild("menu")
    : tracePasses || through || traceFlow || cpuStudy
      ? await (
          await import("./scene-study.mjs")
        ).studyBuild(
          through ? "corridor" : cpuStudy ? "cpu" : "scene",
          traceFlow,
          cpuStudy,
          traceWork,
        )
      : (candidate ?? resolve("."));
for (const launch of study
  ? ["study"]
  : crawl || through
    ? ["new"]
    : ["new", "reuse"]) {
  const begin = performance.now();
  const app = await electron.launch({
    executablePath,
    args: [
      directory,
      "--disable-background-networking",
      ...(vary ? ["--disable-gpu-shader-disk-cache"] : []),
      "--user-data-dir=" + profile,
    ],
  });
  let finishHost;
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
    if (shortWindow) {
      // Only exercise the web app's conditional preload. This is not a
      // process memory limit or an emulation of a particular GPU.
      const memoryHint = await page.evaluate(() => {
        const original = navigator.deviceMemory ?? null;
        Object.defineProperty(navigator, "deviceMemory", {
          configurable: true,
          value: 4,
        });
        return { original, reported: navigator.deviceMemory };
      });
      assert.equal(memoryHint.reported, 4);
      console.log(JSON.stringify({ launch, memoryHint }));
    }
    const menuMs = Math.round(performance.now() - begin);
    if (traceStartup) {
      // Capture the renderer timeline separately from process startup.
      // Keep relative times only. Nothing here records profile paths.
      const menu = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0];
        const stamp = (n) => (n > 0 ? Math.round(n) : null);
        const steps = performance
          .getEntriesByType("mark")
          .filter((r) => r.name.startsWith("jd-menu-"))
          .map((r) => [r.name.slice(8), Math.round(r.startTime)]);
        return {
          response: stamp(nav?.responseEnd),
          dom: stamp(nav?.domContentLoadedEventEnd),
          paint: stamp(
            performance.getEntriesByName("first-contentful-paint")[0]
              ?.startTime,
          ),
          steps,
          sampled: Math.round(performance.now()),
        };
      });
      console.log(JSON.stringify({ launch, menu, menuMs }));
      if (menuStudy)
        assert.deepEqual(
          menu.steps
            .map(([name]) => name)
            .filter((name) => name.startsWith("map-")),
          [
            "map-start",
            "map-manifest",
            "map-binary",
            "map-parsed",
            "map-network",
            "map-ui",
            "map-ready",
          ],
        );
    }
    if (meetingName) {
      await page.click("#place");
      await page
        .locator('[data-go^="venue:"]')
        .filter({ hasText: meetingName })
        .click();
    } else if (tunnel) {
      await page.click("#place");
      await page
        .locator('[data-go^="venue:"]')
        .filter({
          hasText: escaleritas
            ? "GC-23 · Paso inferior de Escaleritas hacia el sur"
            : "GC-23 · Paso inferior de Doctor Juan Díaz Rodríguez hacia el norte",
        })
        .click();
    } else if (slope || short || arena) {
      await page.click("#place");
      await page
        .locator('[data-go^="venue:"]')
        .filter({
          hasText: north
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
                      : arena
                        ? "Carril bici · Gran Canaria Arena"
                        : oval
                          ? "Rotonda Doctor Juan"
                          : "Ladera de Los Tarahales",
        })
        .click();
    }
    await click("settings");
    const quality = process.argv.includes("--low") ? "0" : "2";
    const detail = page.locator('[data-key="quality"]');
    await detail.selectOption(quality);
    assert.equal(await detail.inputValue(), quality);
    await page.keyboard.press("Escape");
    await click("weather");
    await click("water");
    await click("waterSet:3");
    await click("traffic");
    await click("trafficSet:3");
    if (sunset) {
      await click("time");
      await page.locator("#solarDate").fill("2026-12-21");
      await page.locator('[data-key="hour"]').fill("17");
      await page.locator('[data-key="minute"]').fill("40");
      await page.keyboard.press("Tab");
      await page.locator('[data-key="solarRate"]').selectOption("3");
      await page.getByRole("button", { name: "Aplicar", exact: true }).click();
      assert.equal(await page.innerText("#hour"), "17:40");
    } else
      await setTime(page, process.argv.includes("--night") ? "22" : "17", "3");
    assert.match(await page.innerText("#traffic"), /Alto/);
    assert.match(await page.innerText("#weather"), /Lluvia .*3 mm/);
    if (vary) await page.evaluate(varyPrograms);
    if (tracePrograms) {
      // Opt in only. Reading shader sources can change timings.
      await page.evaluate(() => {
        const proto = WebGL2RenderingContext.prototype;
        const link = proto.linkProgram;
        const entries = [];
        const records = new WeakMap(),
          use = proto.useProgram;
        window.programTrace = { entries, driving: false };
        proto.useProgram = function (program) {
          const entry = records.get(program);
          if (entry && !entry.firstUse) {
            entry.firstUse =
              window.startupTrace?.phases.at(-1)?.[0] ??
              (window.programTrace.driving ? "driving" : "other");
          }
          return use.call(this, program);
        };
        window.programTrace.useHook = proto.useProgram;
        proto.linkProgram = function (program) {
          const shaders = this.getAttachedShaders(program) ?? [];
          const source = shaders
            .map((s) => this.getShaderSource(s) ?? "")
            .join("\n");
          const spray = source.includes("attribute vec2 mist;");
          // Identify the first use of a material after the loading screen
          // without storing shader source or session data.
          const { driving, start } = window.programTrace;

          const flags = [
            ...new Set(
              Array.from(
                source.matchAll(
                  /^#define (USE_\w+|DOUBLE_SIDED|FLIP_SIDED|SHADER_\w+ [^\n]*)/gm,
                ),
                (m) => m[1],
              ),
            ),
          ];
          const phase = window.startupTrace?.phases.at(-1)?.[0];
          entries.push({
            phase,
            spray,
            driving,
            ...(driving ||
            phase?.endsWith(" link") ||
            source.includes("#define SHADER_TYPE MeshDepthMaterial")
              ? {
                  ms: Math.round(performance.now() - (start ?? 0)),
                  flags,
                  world: source.includes("gcPosition"),
                  vehicle: source.includes("streetEnvironment"),
                }
              : {}),
          });
          records.set(program, entries.at(-1));
          return link.call(this, program);
        };
        window.programTrace.hook = proto.linkProgram;
      });
    }
    // Install the shorter-lived wrapper last, so startup cleanup
    // restores the observer that should remain through the drive.
    if (traceStartup) await page.evaluate(beginStartupTrace, syncUploads);
    await page.evaluate(() => {
      const stats = { stages: [] };
      window.sessionStages = stats;
      document.getElementById("go").addEventListener(
        "click",
        () => {
          stats.click = performance.now();
          let previous = "";
          const observer = new MutationObserver(() => {
            const msg = document.querySelector("#entry small")?.textContent;
            if ((!previous && !msg) || msg === previous) return;
            stats.stages.push([
              msg || "fin",
              Math.round(performance.now() - stats.click),
            ]);
            previous = msg;
            if (!msg) observer.disconnect();
          });
          observer.observe(document.body, { subtree: true, childList: true });
        },
        { capture: true, once: true },
      );
    });
    const start = performance.now();
    await page.click("#go");
    await page.waitForSelector("#streetNow:not(:empty)");
    await page.waitForSelector("#entry", { state: "detached" });
    const loadMs = Math.round(performance.now() - start);
    if (traceStartup)
      console.log(
        JSON.stringify({
          launch,
          startup: await page.evaluate(endStartupTrace),
        }),
      );
    assert.match(
      await page.innerText("#streetNow"),
      tunnel
        ? /GC-23/
        : arena
          ? /Matías Vega Guerra/
          : oval
            ? /Carretera del Norte/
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
                  : /Hoya del Enamorado/,
    );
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
    console.log(
      JSON.stringify(await page.evaluate(() => window.sessionStages)),
    );
    if (menuStudy) {
      const separation = await page.evaluate(() => {
        const entry = (name) => performance.getEntriesByName(name, "mark");
        const from = entry("jd-halves-start");
        const to = entry("jd-halves-ready");
        const origin = window.sessionStages.click;
        return {
          built: from.length,
          ready: to.length,
          startMs: from.length
            ? +(from[0].startTime - origin).toFixed(3)
            : null,
          durationMs: to.length
            ? +(to[0].startTime - from[0].startTime).toFixed(3)
            : null,
        };
      });
      console.log(JSON.stringify({ launch, separation }));
      assert.equal(separation.built, separation.ready);
      assert.ok(separation.built <= 1);
      if (startupOnly) continue;
    }
    if (study) {
      if (cabinStudy) {
        const { studyCabin } = await import("./study-cabin.mjs");
        await studyCabin(page, process.argv.includes("--night"));
      } else if (panelStudy) {
        const panels = await page.evaluate(() => window.panelStats);
        console.log(JSON.stringify({ panels }));
        assert.ok(panels?.batches > 0 && panels.packed < panels.source);
      } else await study.measureScene(page);
      continue;
    }
    if (tracePrograms)
      await page.evaluate(() => {
        if (
          WebGL2RenderingContext.prototype.linkProgram !==
          window.programTrace.hook
        )
          throw Error(
            "El registro de enlaces se ha desconectado antes de conducir",
          );
        window.programTrace.start = performance.now();
        window.programTrace.driving = true;
      });
    // Starting the V8 profiler can suspend the renderer for hundreds of
    // milliseconds. Start the cadence clock only after CDP acknowledges it.
    const finishCPU = cpuStudy
      ? await (await import("./route-cpu.mjs")).beginCPU(page, directory)
      : undefined;
    const endPresentation = tracePresentation
      ? await (
          await import("./presentation.mjs")
        ).beginPresentation(page, traceTasks)
      : null;
    const pressureObserver = tracePressure
      ? await app.evaluateHandle(
          (await import("./thermal-observer.mjs")).beginPressure,
        )
      : null;
    if (tracePressure) finishHost = observeHost(cpus);
    if (traceFrames)
      await page.evaluate(() => {
        // Keep individual long frames, including a possible pause between
        // samples. Record timings and attribution only, never URL parameters.
        const supported = PerformanceObserver.supportedEntryTypes.includes(
          "long-animation-frame",
        );
        if (!supported) throw new Error("Falta long-animation-frame");
        const entries = [];
        const start = performance.now();
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.startTime < start) continue;
            const scripts = entry.scripts
              .map((script) => ({
                duration: Math.round(script.duration),
                layout: Math.round(script.forcedStyleAndLayoutDuration),
                name: script.sourceFunctionName,
                offset: script.sourceCharPosition,
              }))
              .sort((a, b) => b.duration - a.duration);
            entries.push({
              time: Math.round(entry.startTime - start),
              duration: Math.round(entry.duration),
              blocking: Math.round(entry.blockingDuration),
              scripts: scripts.slice(0, 3),
            });
          }
        });
        observer.observe({ type: "long-animation-frame" });
        window.longFrames = { entries, observer };
        // One clock across all the windows. The driver also sees the
        // frames between polls, including any stall on a gear change.
        const view = document.getElementById("view");
        const times = [];
        const sizes = new Set();
        const reflectionRate = [];
        const changes = new MutationObserver(() => {
          reflectionRate.push({
            at: times.length,
            limited: view.dataset.reflectionRate === "reduced",
          });
        });
        changes.observe(view, {
          attributes: true,
          attributeFilter: ["data-reflection-rate"],
        });
        if (view.dataset.reflectionRate === "reduced")
          reflectionRate.push({ at: 0, limited: true });
        let token;
        function tick(now) {
          times.push(now);
          sizes.add(view.dataset.sceneSize);
          token = requestAnimationFrame(tick);
        }
        token = requestAnimationFrame(tick);
        window.routeStart = () => times[0];
        window.routeFrame = () => times.length;
        window.routeSeconds = () =>
          times.length ? (times.at(-1) - times[0]) / 1000 : 0;
        window.routeTrace = () => {
          cancelAnimationFrame(token);
          changes.disconnect();
          return { times, sizes: [...sizes], reflectionRate };
        };
      });
    if (traceDisplays || tracePlates)
      await page.evaluate(
        (await import("./display-uploads.mjs")).beginDisplayTrace,
        tracePlates,
      );
    if (traceWork)
      await page.evaluate((await import("./drive-work.mjs")).beginWork);
    if (tracePasses)
      await page.evaluate(
        (await import("./scene-study.mjs")).instrumentPasses,
        { gpu: traceGPU, clock: traceClock, mix: mixGPU },
      );
    if (through)
      await page.evaluate(
        (await import("./corridor.mjs")).followCorridor,
        escaleritas,
      );
    if (moving && !meetingName) {
      await page.keyboard.up("s");
      await page.keyboard.down("w");
    }
    // The Escaleritas spawn is 129 m from the roof. Measure the actual
    // distance on the HUD (rounded to 10 m), not just elapsed windows.
    const southGoal = 0.15;
    let southBraking = false;
    let reached = 0;
    // At a late encounter the driver may still be stationary after
    // thirteen windows. Include the drive past and final stop as well.
    let passing = !!meetingName;
    let activeSamples = 0,
      dipped = false;
    const record = async () => {
      for (
        let sample = 0;
        passing ||
        (through || escaleritas
          ? !southBraking
          : sample < (crawl ? 37 : meetingName ? 13 : moving ? 8 : 5));
        sample++
      ) {
        const speed = Number(await page.textContent("#speed"));
        if (crawl) {
          // Reach the same initial speed in both streets. Use controlled
          // throttle pulses to stay on the straight until the final stop.
          if (
            sunset &&
            !dipped &&
            (await page.innerText("#status")).includes("Poca luz")
          ) {
            await page.keyboard.press("l");
            await page
              .locator("#status")
              .filter({ hasText: /Cruce/ })
              .waitFor();
            dipped = true;
            console.log(JSON.stringify({ launch, dippedAtSample: sample }));
          }
          if (sample === 1) await page.keyboard.up("w");
          if (sample >= 1) {
            if (sample >= 34 || speed > 10) await page.keyboard.down("s");
            else await page.keyboard.up("s");
            if (sample < 33 && speed < 4) {
              await page.keyboard.down("w");
              // On the uphill section a short pulse from rest can
              // stall before the next sample. Clear the clutch take-up
              // zone without changing the speed or distance checks.
              await page.waitForTimeout(speed < 2 ? 470 : 380);
              await page.keyboard.up("w");
            }
          }
        } else if (through) {
          const state = await page.evaluate(() => window.corridor);
          assert.ok(sample < 45, JSON.stringify(state));
          southBraking = state.done;
        } else if (escaleritas) {
          const trip = await page.innerText("#modeNow");
          const km = trip.match(/([\d.,]+) km/)?.[1];
          assert.ok(km && sample < 20, trip);
          southBraking = Number(km.replace(",", ".")) >= southGoal;
          if (!southBraking && speed < 27) await page.keyboard.down("w");
          else await page.keyboard.up("w");
          if (southBraking) await page.keyboard.down("s");
        } else if (moving && !meetingName) {
          if (sample === (short ? 2 : 1)) await page.keyboard.up("w");
          // Brake before the yield line on the short approaches.
          // The tangent of the service lane hits a parked car after ten metres.
          if (short && sample === (lateral || startName ? 2 : 3))
            await page.keyboard.down("s");
          if (!short && sample > 1 && sample < 7) {
            if (speed < 18) await page.keyboard.down("w");
            else await page.keyboard.up("w");
          }
          if (sample === 7) {
            await page.keyboard.up("w");
            await page.keyboard.down("s");
          }
        }
        const result = await page.evaluate(
          (duration) =>
            new Promise((r) => {
              const frames = [];
              const tick = (t) => {
                frames.push(t);
                if (t - frames[0] < duration) {
                  requestAnimationFrame(tick);
                  return;
                }
                const d = frames
                  .slice(1)
                  .map((t, j) => t - frames[j])
                  .sort((a, b) => a - b);
                const p = (q) => +d[Math.ceil(q * d.length) - 1].toFixed(2);
                r({
                  scene: document.getElementById("view")?.dataset.sceneSize,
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
          meetingName
            ? 1700
            : lateral && sample === 1
              ? 600
              : short && (!crawl || sample > 0) && sample < 4
                ? 950
                : moving
                  ? 1700
                  : 8500,
        );
        assert.ok(result.intervals > 1);
        assert.match(await page.innerText("#cycle"), /Conductor/);
        const kmh = Number(await page.textContent("#speed"));
        reached = Math.max(reached, kmh);
        if (kmh > 0) activeSamples++;
        if (!moving) assert.equal(kmh, 0);
        console.log(
          JSON.stringify({
            launch,
            quality: Number(quality),
            sample,
            ...result,
            startSpeed: speed,
            kmh,
            location: await page.textContent("#streetNow"),
            trip: await page.textContent("#modeNow"),
            status: await page.textContent("#warning"),
            workingSetKiB: await memory(),
          }),
        );
      }
    };
    const [, recordMemory] = await Promise.all([
      record(),
      routeMemory?.(page, launch, { crawl, through, heapFirst, early }),
      meetingName &&
        passMeeting(page).finally(() => {
          passing = false;
        }),
    ]);
    if (traceFrames) {
      // After the ordinary route hold the service brake. Keep the street,
      // spray, AI, light cycle and mirrors running under the same trace.
      if (minute) {
        await page.keyboard.up("w");
        await page.keyboard.down("s");
        await page.waitForFunction(
          () => window.routeSeconds() >= 60,
          undefined,
          { timeout: 80000 },
        );
        assert.equal(Number(await page.textContent("#speed")), 0);
        assert.match(await page.innerText("#cycle"), /Conductor/);
      }
      const { times, sizes, reflectionRate } = await page.evaluate(() =>
        window.routeTrace(),
      );
      if (pressureObserver) {
        const pressure = await pressureObserver.evaluate((stop) => stop());
        pressure.host = finishHost();
        finishHost = undefined;
        await pressureObserver.dispose();
        console.log(
          JSON.stringify({ launch, pressure, bins: cadenceBins(times) }),
        );
      }
      const continuous = measureFrames(times, sizes);
      continuous.reflectionRate = reflectionRate;
      const inspect =
        inspectArg === -1
          ? undefined
          : (await import("./presentation.mjs")).inspectWindow(
              times,
              Number(process.argv[inspectArg + 1]),
            );
      if (finishCPU)
        console.log(JSON.stringify({ launch, cpu: await finishCPU() }));
      console.log(JSON.stringify({ launch, continuous }));
      if (recordMemory) {
        const changes = through
          ? await page.evaluate(() => window.corridor.changes)
          : [];
        const memoryFrames = recordMemory(times, changes);
        console.log(JSON.stringify({ launch, memoryFrames }));
      }
      if (traceFlow) {
        const flow = await page.evaluate(() => window.flowTrace.report());
        console.log(JSON.stringify({ launch, flow }));
        if (traceWalks) {
          const walks = await page.evaluate(
            (await import("./flow-trace.mjs")).checkHoyaWalks,
          );
          console.log(JSON.stringify({ launch, walks }));
          assert.ok(walks.count > 0, "Faltan muestras de los paseos");
          assert.deepEqual(walks.walls, [], "Obstáculos en el itinerario");
          assert.deepEqual(walks.missing, [], "Faltan baldosas bajo los pies");
          assert.deepEqual(
            walks.errors,
            [],
            "Desnivel entre la suela y la acera",
          );
        }
        assert.ok(
          flow.frames && flow.checks,
          "Falta la circulación en la traza",
        );
        assert.equal(flow.stale, 0, "Fotograma con participantes antiguos");
        assert.equal(
          flow.duplicates,
          0,
          "Vehículo duplicado al cambiar de distancia",
        );
      }
      if (tracePlates) {
        const { plateSummary } = await import("./display-uploads.mjs");
        const records = await page.evaluate(() => window.endDisplayTrace());
        console.log(
          JSON.stringify({ launch, plates: plateSummary(times, records) }),
        );
      }
      if (traceDisplays) {
        const { displaySummary } = await import("./display-uploads.mjs");
        const records = await page.evaluate(() => window.endDisplayTrace());
        console.log(
          JSON.stringify({ launch, displays: displaySummary(times, records) }),
        );
      }
      if (vary) {
        const varied = await page.evaluate(() => window.variedPrograms);
        assert.ok(varied.vertex && varied.fragment);
        console.log(JSON.stringify({ launch, varied }));
      }
      if (traceWork) {
        const { workStats } = await import("./drive-work.mjs");
        const data = await page.evaluate(() => {
          const log = window.driveWork.finish(window.routeStart());
          delete window.driveWork;
          return log;
        });
        console.log(JSON.stringify({ launch, work: workStats(data) }));
      }
      if (tracePasses) {
        const passes = await page.evaluate(
          (peaks) => window.finishPasses(peaks),
          inspect ? [...continuous.peaks, inspect] : continuous.peaks,
        );
        if (inspect) {
          passes.detail = passes.peakWindows.pop();
          assert.ok(
            passes.detail?.draws.length,
            "Faltan dibujos en el instante solicitado",
          );
        }
        assert.ok(passes.frames > 0 && passes.cpu.main.samples > 0);
        console.log(JSON.stringify({ launch, passes }));
        if (tunnel)
          assert.ok(
            passes.open.frames > 0 && passes.covered.frames > 0,
            "Falta el paso por la boca",
          );
      }
      if (endPresentation) {
        const presentation = await endPresentation(times, sizes, inspect);
        console.log(JSON.stringify({ launch, presentation }));
      }
    }
    if (meetingName) {
      assert.ok(reached > 10);
      console.log(launch, await page.innerText("#modeNow"));
    } else if (moving) {
      assert.ok(reached > 10);
      await page.waitForTimeout(1000);
      await page.screenshot({
        path:
          (tunnel
            ? escaleritas
              ? ".cache/benchmark-gc23-south-"
              : ".cache/benchmark-gc23-"
            : school
              ? fromNorth
                ? island
                  ? ".cache/benchmark-aulaga-"
                  : bend
                    ? rise
                      ? palms
                        ? fork
                          ? mouth
                            ? uphill
                              ? north
                                ? ".cache/benchmark-north-up-"
                                : ".cache/benchmark-mouth-up-"
                              : downhill
                                ? north
                                  ? ".cache/benchmark-north-down-"
                                  : ".cache/benchmark-mouth-down-"
                                : north
                                  ? ".cache/benchmark-north-"
                                  : ".cache/benchmark-mouth-"
                            : ".cache/benchmark-fork-"
                          : ".cache/benchmark-palms-"
                        : ".cache/benchmark-rise-"
                      : ".cache/benchmark-court-"
                    : ".cache/benchmark-pirez-"
                : ".cache/benchmark-saramago-"
              : avenue
                ? paseo
                  ? paseoEnd
                    ? startName
                      ? ".cache/benchmark-venue-"
                      : ".cache/benchmark-paseo-end-"
                    : ".cache/benchmark-paseo-"
                  : ".cache/benchmark-avenue-"
                : mall
                  ? ".cache/benchmark-mall-"
                  : junction
                    ? ".cache/benchmark-alferez-"
                    : feria
                      ? ".cache/benchmark-feria-"
                      : arena
                        ? ".cache/benchmark-arena-"
                        : oval
                          ? ".cache/benchmark-diaz-"
                          : slope
                            ? ".cache/benchmark-slope-"
                            : ".cache/benchmark-moving-") +
          launch +
          ".jpg",
        quality: 94,
      });
    }
    if (traceFrames) {
      const frames = await page.evaluate(() => {
        window.longFrames.observer.disconnect();
        return window.longFrames.entries;
      });
      console.log(JSON.stringify({ launch, frames }));
    }
    if (tracePrograms) {
      const programs = await page.evaluate(() => {
        if (
          WebGL2RenderingContext.prototype.linkProgram !==
          window.programTrace.hook
        )
          throw Error(
            "El registro de enlaces se ha desconectado durante la conducción",
          );
        if (
          WebGL2RenderingContext.prototype.useProgram !==
          window.programTrace.useHook
        )
          throw Error("Falta el observador de uso de programas");
        return window.programTrace.entries;
      });
      const during = programs.filter((p) => p.driving);
      const spray = programs.filter((p) => p.spray);
      console.log(
        JSON.stringify({
          launch,
          linked: programs.length,
          used: programs.filter((p) => p.firstUse).length,
          queued: programs.filter((p) => p.phase?.endsWith(" link")),
          stages: programs.reduce((counts, p) => {
            const key = p.phase ?? (p.driving ? "driving" : "other");
            counts[key] = (counts[key] ?? 0) + 1;
            return counts;
          }, {}),
          depths: programs.filter((p) =>
            p.flags?.includes("SHADER_TYPE MeshDepthMaterial"),
          ),
          afterStart: during.length,
          during,
          spray,
        }),
      );
      assert.ok(spray.length > 0);
      assert.ok(spray.every((p) => !p.driving));
    }
    if (through) {
      const corridor = await page.evaluate(() => window.corridor);
      console.log(JSON.stringify({ launch, corridor }));
      assert.ok(
        new Set(corridor.covered).size === 2 &&
          corridor.done &&
          corridor.maxError < 1.6 &&
          corridor.changes.length >= 4,
      );
    }
    if (crawl) assert.equal(Number(await page.textContent("#speed")), 0);
    await page.keyboard.up("s");
    await page.keyboard.press("Escape");
    await page.click("#finish");
    await page.waitForSelector("dialog[open]");
    if (mouth || meetingName || crawl || tunnel) {
      const report = await page.innerText("dialog");
      if (meetingName) checkMeeting(report);
      // Holding S during setup also counts as a brake application.
      if (crawl) {
        const distance = Number(report.match(/min · (\d+) m/)?.[1]);
        console.log(JSON.stringify({ launch, activeSamples, distance }));
        assert.ok(activeSamples >= 27 && distance > 50);
        if (sunset) {
          assert.ok(dipped);
          assert.match(report, /21\/12\/2026 · 17:40 · Reloj 60×/);
        }
      } else if (tunnel) {
        const distance = Number(report.match(/min · (\d+) m/)?.[1]);
        console.log(JSON.stringify({ launch, activeSamples, distance }));
        if (through)
          assert.ok(distance > 615 && distance < 680 && activeSamples > 22);
        else if (escaleritas)
          assert.ok(distance > 140 && distance < 205 && activeSamples >= 8);
        else assert.ok(distance > 43 && distance < 140);
      } else assert.match(report, /\b(?:1 frenada|2 frenadas) · /);
      assert.doesNotMatch(report, /Contacto con |Colisión con /);
      console.log(
        JSON.stringify({
          launch,
          braking: report.split("\n").filter((l) => /Máx\.|frenada/.test(l)),
        }),
      );
    }
    await page.waitForTimeout(2000);
    console.log(JSON.stringify({ launch, after: await memory() }));
  } finally {
    finishHost?.();
    await app.close();
  }
}
assert.deepEqual(issues, []);
