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

test("La serie normal excluye trazas internas, fuentes modificadas y salidas con otros ajustes", () => {
  const rows = [...pass("new"), ...pass("reuse")];
  for (const record of [
    { passes: {} },
    { displays: {} },
    { memoryTrace: {} },
    { separation: {} },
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
