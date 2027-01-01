// Run from the repository root after npm run build. A fresh Electron
// profile is used for each scenario. Never mix diagnostic shaders or
// timing hooks inside render passes into the ordinary route totals.
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cpus } from "node:os";
import { pathToFileURL } from "node:url";

export const routes = [
  ["Escaleritas", "--gc23-south --night --trace-frames"],
  ["Doctor Juan Díaz Rodríguez", "--gc23 --night --trace-frames"],
  ["Hoya del Enamorado", "--moving --night --crawl"],
  ["Pintor Felo Monzón", "--mall --night --crawl"],
  ["Hoya del Enamorado", "--moving --sunset"],
  ["Pintor Felo Monzón", "--mall --sunset"],
];

// Sampled while driving. Never sum peaks from different instants
// or equate the GPU process working set with video memory.
function memoryPeaks(samples) {
  const values = {};
  const roles = ["Browser", "Tab", "GPU"];
  for (const role of roles) {
    let peak;
    for (const { sample, workingSetKiB } of samples) {
      const match = workingSetKiB?.filter(([name]) => name === role);
      if (!match?.length) continue;
      let total = 0;
      for (const [, size] of match) {
        assert.ok(Number.isFinite(size) && size >= 0, "Memoria de " + role);
        total += size;
      }
      if (!peak || peak.kiB < total) peak = { sample, kiB: total };
    }
    if (peak) values[role] = peak;
  }
  for (const { sample, heapBytes } of samples) {
    if (heapBytes == null) continue;
    assert.ok(
      Number.isFinite(heapBytes) && heapBytes >= 0,
      "Memoria de JavaScript",
    );
    if (!values.heap || values.heap.bytes < heapBytes)
      values.heap = { sample, bytes: heapBytes };
  }
  return Object.keys(values).length ? values : undefined;
}

// The continuous frame counter also sees gaps between samples. These
// windows only pair frame times within a sample with Electron's memory
// reading at its end. Never infer the instant of a GC or a missed frame.
function memoryWindows(samples) {
  return samples.map((row) => {
    const { sample, kmh, intervals, p99, max, heapBytes } = row;
    assert.ok(Number.isInteger(intervals) && intervals > 1, "Intervalos");
    assert.ok(
      Number.isFinite(p99) && p99 > 0 && Number.isFinite(max) && max >= p99,
      "Duración de imagen",
    );
    const sizes = memoryPeaks([row]);
    return {
      sample,
      kmh,
      intervals,
      p99Ms: p99,
      maxMs: max,
      browserKiB: sizes?.Browser?.kiB,
      tabKiB: sizes?.Tab?.kiB,
      gpuKiB: sizes?.GPU?.kiB,
      heapBytes: heapBytes ?? undefined,
    };
  });
}

export function readLaunches(
  log,
  [start, flags],
  { windows = false, pressure = false } = {},
) {
  const tunnel = flags.includes("--gc23");
  const sunset = flags.includes("--sunset");
  const street = tunnel ? "GC-23" : start;
  const rows = log
    .split(/\r?\n/)
    .filter((l) => l.startsWith("{"))
    .map((s) => JSON.parse(s));
  assert.ok(
    !rows.some(
      (r) =>
        r.varied ||
        r.presentation ||
        (!pressure && (r.pressure || r.bins)) ||
        r.passes ||
        r.displays ||
        r.memoryTrace ||
        r.memoryFrames ||
        r.separation,
    ),
    "Traza de diagnóstico",
  );
  const launches = tunnel ? ["new", "reuse"] : ["new"];
  assert.equal(rows.filter((r) => r.continuous).length, launches.length, start);
  return launches.map((launch) => {
    const data = rows.filter((r) => r.launch === launch);
    const samples = data.filter((r) => r.sample !== undefined);
    const one = (key) => {
      const match = data.filter((r) => r[key] !== undefined);
      assert.equal(match.length, 1, start + " · " + launch + " · " + key);
      return match[0][key];
    };
    assert.ok(one("after"), "Cierre incompleto");
    assert.ok(one("braking").length);
    assert.ok(samples.length >= (tunnel ? 8 : 37));
    assert.ok(
      samples.every(
        (r, i) =>
          r.sample === i && r.quality === 2 && r.location.includes(street),
      ),
      start,
    );
    const activeSamples = one("activeSamples");
    const distance = one("distance");
    assert.equal(activeSamples, samples.filter((r) => r.kmh > 0).length);
    assert.ok(activeSamples >= (tunnel ? 4 : 27));
    if (!tunnel) assert.ok(distance > 50 && samples.at(-1).kmh === 0);
    else if (flags.includes("south"))
      assert.ok(distance > 140 && distance < 205);
    else assert.ok(distance > 43 && distance < 140);
    if (sunset) assert.ok(one("dippedAtSample") > 0);
    else assert.ok(!data.some((r) => r.dippedAtSample !== undefined));
    const continuous = one("continuous");
    assert.ok(continuous.seconds >= 1 && continuous.frames > 0);
    for (const k of [
      "longest",
      "rate",
      "minRate",
      "p95",
      "p99",
      "overBudget",
      "over33",
      "over50",
    ])
      assert.ok(Number.isFinite(continuous[k]) && continuous[k] >= 0, k);
    assert.ok(
      continuous.frames >= continuous.overBudget &&
        continuous.overBudget >= continuous.over33 &&
        continuous.over33 >= continuous.over50,
    );
    assert.ok(
      continuous.sizes.length &&
        samples.every((s) => continuous.sizes.includes(s.scene)),
    );
    let system;
    if (pressure) {
      const state = one("pressure"),
        bins = one("bins");
      assert.ok(
        state.ms + 2 >= continuous.seconds * 1000,
        "Duración del observador",
      );
      assert.ok(
        bins.length &&
          bins[0].second === 0 &&
          bins.every(
            (row, i) =>
              Number.isInteger(row.second) &&
              (!i || row.second > bins[i - 1].second) &&
              Number.isInteger(row.frames) &&
              row.frames > 0 &&
              Number.isInteger(row.under10) &&
              row.under10 >= 0 &&
              Number.isInteger(row.overBudget) &&
              row.overBudget >= 0 &&
              row.overBudget + row.under10 <= row.frames &&
              Number.isFinite(row.longest) &&
              row.longest >= 0,
          ),
        "Intervalos por segundo",
      );
      for (const key of ["frames", "overBudget"])
        assert.equal(
          bins.reduce((n, r) => n + r[key], 0),
          continuous[key],
          key,
        );
      assert.equal(Math.max(...bins.map((r) => r.longest)), continuous.longest);
      // Older reports have no host-wide CPU counters.
      if (state.host !== undefined) {
        const { ms, intervals } = state.host;
        assert.ok(
          Number.isInteger(ms) &&
            ms + 100 >= continuous.seconds * 1000 &&
            intervals.length &&
            ms - intervals.at(-1).ms < 150 &&
            intervals.every(
              ({ ms: end, busyPercent }, i) =>
                Number.isInteger(end) &&
                end > (i ? intervals[i - 1].ms : 0) &&
                end <= ms &&
                (busyPercent === null ||
                  (Number.isFinite(busyPercent) &&
                    busyPercent >= 0 &&
                    busyPercent <= 100)),
            ),
          "Intervalos de carga del equipo",
        );
      }
      system = { pressure: state, bins };
    }
    // Keep the browser's long animation frames alongside the rAF gaps.
    // Their time origin is the observer start, slightly before the first
    // rAF timestamp. Preserve even an empty list of attributed scripts.
    const longFrames = data.some((r) => r.frames !== undefined)
      ? one("frames")
      : undefined;
    if (longFrames !== undefined) assert.ok(Array.isArray(longFrames));
    const events = longFrames?.map(({ time, duration, blocking, scripts }) => {
      assert.ok(
        [time, duration, blocking].every((x) => Number.isFinite(x) && x >= 0),
      );
      assert.ok(Array.isArray(scripts));
      return {
        time,
        duration,
        blocking,
        scripts: scripts.map(({ duration, layout, name, offset }) => ({
          duration,
          layout,
          name,
          offset,
        })),
      };
    });
    assert.ok(Number.isInteger(one("afterStart")) && one("afterStart") >= 0);
    return {
      start,
      sunset,
      launch,
      quality: 2,
      loadMs: one("loadMs"),
      menuMs: one("menuMs"),
      afterStart: one("afterStart"),
      activeSamples,
      distance,
      sampleSpeeds: samples.map((r) => r.kmh),
      memoryPeaks: memoryPeaks(samples),
      ...(windows ? { memoryWindows: memoryWindows(samples) } : {}),
      ...(sunset ? { dippedAtSample: one("dippedAtSample") } : {}),
      braking: one("braking"),
      ...system,
      ...(events ? { longFrames: events } : {}),
      continuous,
    };
  });
}

export function summary(runs) {
  assert.ok(runs.length > 0);
  const c = runs.map((r) => r.continuous);
  const sum = (k) => c.reduce((a, t) => a + t[k], 0);
  const frames = sum("frames"),
    seconds = sum("seconds");
  const at1080p = c.every(
    (t) => t.sizes.length === 1 && t.sizes[0] === "1920x1080",
  );
  const minRate = Math.min(...c.map((t) => t.minRate));
  return {
    frames,
    seconds: +seconds.toFixed(3),
    rate: +(frames / seconds).toFixed(2),
    minRate,
    longest: Math.max(...c.map((t) => t.longest)),
    overBudget: sum("overBudget"),
    over33: sum("over33"),
    over50: sum("over50"),
    missedPercent: +((100 * sum("overBudget")) / frames).toFixed(3),
    at1080p,
    linksWhileDriving: runs.reduce((a, r) => a + r.afterStart, 0),
    withinBudget: at1080p && minRate >= 60 && sum("overBudget") === 0,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const strict = process.argv.includes("--strict");
  const windows = process.argv.slice(2).includes("--windows");
  const pressure = process.argv.slice(2).includes("--pressure");
  const files = process.argv
    .slice(2)
    .filter((s) => s !== "--strict" && s !== "--windows" && s !== "--pressure");
  assert.ok(
    !files.length || files.length === routes.length,
    "Indica los seis registros en orden o ninguno",
  );
  const entry = () =>
    readFileSync("dist/index.html", "utf8").match(
      /assets\/(index-[\w-]+)\.js/,
    )?.[1];
  const revision = files.length ? undefined : entry();
  if (!files.length) assert.ok(revision, "Falta la compilación web");
  const machines = new Set();
  const runs = routes.flatMap((route, i) => {
    const log = files.length
      ? readFileSync(files[i], "utf8")
      : execFileSync(
          process.execPath,
          [
            "tools/benchmark-desktop.mjs",
            ...route[1].split(" "),
            "--trace-programs",
            ...(pressure ? ["--trace-pressure"] : []),
          ],
          { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
        );
    if (!files.length)
      assert.equal(
        entry(),
        revision,
        "Cambió la compilación durante la prueba",
      );
    machines.add(log.split(/\r?\n/, 1)[0].trim());
    assert.equal(
      machines.size,
      1,
      "Se mezclaron registros de equipos distintos",
    );
    return readLaunches(log, route, { windows, pressure });
  });
  const result = summary(runs);
  const source = files.length
    ? { logs: files, machine: [...machines][0] }
    : {
        hardware: cpus()[0]?.model,
        platform: process.platform,
        electron: JSON.parse(
          readFileSync("node_modules/electron/package.json", "utf8"),
        ).version,
        revision,
      };
  console.log(
    JSON.stringify(
      { source, traffic: "alto", rainMm: 3, summary: result, runs },
      null,
      2,
    ),
  );
  if (strict && !result.withinBudget) process.exitCode = 1;
}
