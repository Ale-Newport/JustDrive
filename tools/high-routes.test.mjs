import test from "node:test";
import assert from "node:assert/strict";
import { readLaunches, routes, summary } from "./high-routes.mjs";

function reading(seconds = 10, rate = 120) {
  return {
    sizes: ["1920x1080"],
    frames: seconds * rate,
    seconds,
    rate,
    minRate: rate,
    p95: 1000 / rate,
    p99: 1000 / rate,
    longest: 1000 / rate,
    overBudget: 0,
    over33: 0,
    over50: 0,
  };
}

test("La media ponderada no oculta ni una pausa ni un descenso de resolución", () => {
  const a = { continuous: reading(), afterStart: 0 };
  const b = { continuous: reading(20, 60), afterStart: 0 };
  const good = summary([a, b]);
  assert.equal(good.rate, 80);
  assert.equal(good.withinBudget, true);
  b.continuous.sizes.push("1728x972");
  assert.equal(summary([a, b]).withinBudget, false);
  b.continuous.sizes.pop();
  Object.assign(a.continuous, { overBudget: 1, longest: 24.9 });
  assert.equal(summary([a, b]).withinBudget, false);
  assert.equal(summary([a, b]).longest, 24.9);
  assert.equal(summary([a, b]).missedPercent, 0.042);
});

function pass(launch) {
  return [
    { launch, loadMs: 6100, menuMs: 900 },
    ...Array.from({ length: 11 }, (_, sample) => ({
      launch,
      sample,
      scene: "1920x1080",
      quality: 2,
      location: "GC-23",
      kmh: sample < 10 ? 31 : 0,
    })),
    { launch, continuous: reading(19) },
    { launch, afterStart: 0 },
    { launch, activeSamples: 10, distance: 157 },
    { launch, braking: ["2 frenadas"] },
    { launch, after: [] },
  ];
}
const log = (rows) => rows.map((r) => JSON.stringify(r)).join("\n");

test("Escaleritas requiere ambos perfiles, un recorrido suficiente y un informe cerrado", () => {
  const a = pass("new"),
    b = pass("reuse");
  const rows = [...a, ...b];
  assert.equal(readLaunches(log(rows), routes[0]).length, 2);
  assert.throws(() => readLaunches(log(a), routes[0]));
  assert.throws(() => readLaunches(log(rows.slice(0, -1)), routes[0]));
  assert.throws(() => readLaunches(log(rows), routes[1]));
  b.find((r) => r.distance).distance = 64;
  assert.throws(() => readLaunches(log(rows), routes[0]));
});

test("La memoria conserva máximos de cada proceso por salida sin mezclar perfiles ni sumar instantes", () => {
  const runs = pass("new");
  runs[0].workingSetKiB = [["Tab", 9000]];
  runs[1].workingSetKiB = [
    ["Tab", 140],
    ["Tab", 90],
    ["GPU", 68],
  ];
  runs[1].heapBytes = 200;
  runs[2].workingSetKiB = [
    ["Tab", 221],
    ["GPU", 107],
    ["Browser", 170],
  ];
  runs[2].heapBytes = 400;
  const rows = [...runs, ...pass("reuse")];
  const [a, b] = readLaunches(log(rows), routes[0]);
  assert.deepEqual(a.memoryPeaks, {
    Browser: { kiB: 170, sample: 1 },
    Tab: { kiB: 230, sample: 0 },
    GPU: { kiB: 107, sample: 1 },
    heap: { sample: 1, bytes: 400 },
  });
  assert.equal(b.memoryPeaks, undefined);
  runs[3].workingSetKiB = [["GPU", -37]];
  assert.throws(() => readLaunches(log(rows), routes[0]));
});

test("Las ventanas asocian el intervalo a la memoria de la misma muestra y respetan las ausencias", () => {
  const rows = [...pass("new"), ...pass("reuse")];
  for (const row of rows)
    if (row.sample !== undefined)
      Object.assign(row, { intervals: 192, p99: 10.1, max: 10.4 });
  Object.assign(rows[1], {
    workingSetKiB: [
      ["Tab", 130],
      ["GPU", 66],
      ["Tab", 59],
    ],
    max: 17.4,
    heapBytes: 150,
  });
  rows[2].workingSetKiB = [["Tab", 250]];
  const options = { windows: true };
  const normal = readLaunches(log(rows), routes[0]);
  const detailed = readLaunches(log(rows), routes[0], options);
  assert.deepEqual(summary(detailed), summary(normal));
  assert.equal("memoryWindows" in normal[0], false);
  assert.deepEqual(JSON.parse(JSON.stringify(detailed[0].memoryWindows[0])), {
    sample: 0,
    kmh: 31,
    intervals: 192,
    p99Ms: 10.1,
    maxMs: 17.4,
    tabKiB: 189,
    gpuKiB: 66,
    heapBytes: 150,
  });
  assert.equal(detailed[0].memoryWindows[1].gpuKiB, undefined);
  assert.equal(detailed[1].memoryWindows[0].tabKiB, undefined);
  rows[1].max = 9;
  assert.throws(() => readLaunches(log(rows), routes[0], options), /Duración/);
  rows[1].max = 18;
  rows[1].intervals = 0;
  assert.throws(
    () => readLaunches(log(rows), routes[0], options),
    /Intervalos/,
  );
});

test("La serie normal excluye trazas internas, fuentes modificadas y salidas con otros ajustes", () => {
  const rows = [...pass("new"), ...pass("reuse")];
  for (const record of [
    { passes: {} },
    { displays: {} },
    { memoryTrace: {} },
    { memoryFrames: {} },
    { separation: {} },
    { presentation: {} },
    { pressure: {} },
    { bins: [] },
    { varied: { vertex: 69 } },
  ])
    assert.throws(() => readLaunches(log([...rows, record]), routes[0]));
  rows.find((r) => r.quality).quality = 1;
  assert.throws(() => readLaunches(log(rows), routes[0]));
});

test("El informe sitúa el pico entre ventanas y el peor segundo desde el primer fotograma", async () => {
  const { measureFrames } = await import("./frame-series.mjs");
  const a = Array.from(
    { length: 301 },
    (_, i) => 54581.25 + 10 * i + (i >= 172 ? 95 : 0),
  );
  const result = measureFrames(a, ["1920x1080"]);
  assert.deepEqual(result.peaks[0], { startMs: 1710, ms: 105 });
  assert.equal(result.peaks.length, 5);
  assert.equal(result.longest, 105);
  assert.equal(result.over50, 1);
  assert.ok(result.worst.startMs <= 1710 && result.worst.endMs >= 1815);
  assert.equal(
    result.minRate,
    +(
      (result.worst.frames * 1000) /
      (result.worst.endMs - result.worst.startMs)
    ).toFixed(2),
  );
  assert.deepEqual(
    measureFrames(
      a.map((t) => t + 10),
      result.sizes,
    ),
    result,
  );
  assert.throws(() => measureFrames([0, 5, 4, 1000], []));
  assert.throws(() => measureFrames([0, 999.99], []));
});

test("Cada demora pertenece al segundo en el que comenzó, aunque atraviese dos límites", async () => {
  const { cadenceBins, measureFrames } = await import("./frame-series.mjs");
  const times = [512.5, 520.5, 1511.5, 1531.5, 1541.5, 3551.5, 3559.5];
  const a = cadenceBins(times);
  assert.deepEqual(a, [
    { second: 0, frames: 3, under10: 1, overBudget: 2, longest: 991 },
    { second: 1, frames: 2, under10: 0, overBudget: 1, longest: 2010 },
    { second: 3, frames: 1, under10: 1, overBudget: 0, longest: 8 },
  ]);
  const c = measureFrames(times, []);
  assert.equal(
    a.reduce((n, b) => n + b.overBudget, 0),
    c.overBudget,
  );
  assert.equal(
    a.reduce((n, b) => n + b.frames, 0),
    c.frames,
  );
  assert.throws(() => cadenceBins([0, 5, 4]));
});

test("Comparar el estado térmico sin mezclar la traza de presentación ni perder intervalos", async () => {
  const { cadenceBins, measureFrames } = await import("./frame-series.mjs");
  const rows = [...pass("new"), ...pass("reuse")];
  const opts = { pressure: true };
  const times = Array.from({ length: 2281 }, (_, i) => (i * 1000) / 120);
  for (const launch of ["new", "reuse"]) {
    rows.find((r) => r.launch === launch && r.continuous).continuous =
      measureFrames(times, ["1920x1080"]);
    rows.push({
      launch,
      pressure: { ms: 19005, events: [] },
      bins: cadenceBins(times),
    });
  }
  assert.throws(() => readLaunches(log(rows), routes[0]));
  assert.throws(() =>
    readLaunches(log([...rows, { presentation: {} }]), routes[0], opts),
  );
  const [a, b] = readLaunches(log(rows), routes[0], opts);
  assert.equal(a.pressure.ms, 19005);
  assert.equal(b.bins.length, 19);
  const host = {
    ms: 19005,
    intervals: [
      { ms: 1000, busyPercent: null },
      { ms: 19003, busyPercent: 59.2 },
    ],
  };
  rows.at(-1).pressure.host = host;
  assert.deepEqual(
    readLaunches(log(rows), routes[0], opts)[1].pressure.host,
    host,
  );
  host.intervals[1].busyPercent = 102;
  assert.throws(() => readLaunches(log(rows), routes[0], opts));
  host.intervals[1].busyPercent = 100;
  host.intervals[1].ms = 902;
  assert.throws(() => readLaunches(log(rows), routes[0], opts));
  delete rows.at(-1).pressure.host;
  rows.at(-1).bins.pop();
  assert.throws(() => readLaunches(log(rows), routes[0], opts));
});

test("Cadencia · se conservan las pausas sin script y se separan los dos inicios", () => {
  const event = { time: 1821, duration: 141, blocking: 0, scripts: [] };
  const rows = [
    ...pass("new"),
    ...pass("reuse"),
    { launch: "new", frames: [event] },
    { launch: "reuse", frames: [] },
  ];
  const [cold, warm] = readLaunches(log(rows), routes[0]);
  assert.deepEqual(cold.longFrames, [event]);
  assert.deepEqual(warm.longFrames, []);
  const script = { duration: 52, layout: 3, name: "draw", offset: 73 };
  event.scripts.push({ ...script, url: "local" });
  assert.deepEqual(
    readLaunches(log(rows), routes[0])[0].longFrames[0].scripts,
    [script],
  );
  assert.throws(() => readLaunches(log([...rows, rows.at(-1)]), routes[0]));
  event.duration = -1;
  assert.throws(() => readLaunches(log(rows), routes[0]));
});
