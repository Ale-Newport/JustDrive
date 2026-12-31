import test from "node:test";
import assert from "node:assert/strict";
import {
  allocations,
  mainThread,
  memoryFrames,
  memoryWindow,
  cleanupIntervals,
} from "./route-memory.mjs";

test("Memoria · la ventana inicial cubre los dos saltos de Hoya y conserva los perfiles de referencia", () => {
  const w = memoryWindow({ crawl: true, early: true });
  assert.ok(w.delay < 4000 && w.delay + w.duration > 33000);
  assert.deepEqual(memoryWindow({ crawl: true }), {
    delay: 44500,
    duration: 11500,
  });
  assert.deepEqual(memoryWindow({ through: true }), {
    delay: 250,
    duration: null,
  });
  assert.deepEqual(memoryWindow({}), { delay: 7500, duration: 7300 });
  assert.throws(() => memoryWindow({ early: true }));
  assert.throws(() =>
    memoryWindow({ crawl: true, through: true, early: true }),
  );
});

test("Memoria · cruza intervalos de pantalla, llamadas anidadas y pausas repartidas entre sectores", () => {
  const changes = [
    { at: 995, cell: "290_73" },
    { at: 1016, cell: "290_72" },
    { at: 1038, cell: "290_71" },
  ];
  const trace = {
    startMs: 4,
    endMs: 44,
    timeline: [
      { ms: 19, durationMs: 3, type: "MinorGC" },
      { ms: 7, durationMs: 15, type: "FunctionCall" },
      { ms: 12, durationMs: 4, type: "FunctionCall" },
      { ms: 21, durationMs: 11, type: "FunctionCall" },
      { ms: 25, durationMs: 3, type: "MajorGC" },
      { ms: 34, durationMs: 1.101, type: "FunctionCall" },
    ],
  };
  const times = [1000, 1010, 1020, 1030, 1040, 1050];
  const table = memoryFrames(times, changes, trace);
  assert.deepEqual(table.columns, [
    "startMs",
    "intervalMs",
    "cell",
    "FunctionCall",
    "MinorGC",
    "MajorGC",
  ]);
  assert.deepEqual(table.rows, [
    [10, 10, "290_73", 10, 1, 0],
    [20, 10, "290_72", 10, 2, 3],
    [30, 10, "290_72", 3.101, 0, 0],
  ]);
  assert.deepEqual(memoryFrames(times, [], trace).rows[1], [
    20,
    10,
    null,
    10,
    2,
    3,
  ]);
  assert.throws(
    () => memoryFrames(times, [], { ...trace, endMs: 9 }),
    /intervalos completos/,
  );
});

test("Memoria · una llamada anidada no duplica las asignaciones del tráfico lejano", () => {
  const frame = (functionName, selfSize = 10, ...children) => ({
    callFrame: { functionName },
    selfSize,
    children,
  });
  let nested = frame("deep", 50);
  for (let i = 0; i < 6; i++) nested = frame("stack", 1, nested);
  const tree = frame(
    "root",
    0,
    frame("distant", 1, nested, frame("distant", 2, frame("point", 4))),
    frame("point", 8),
  );
  assert.deepEqual(allocations(tree), {
    intervalBytes: 131072,
    total: 71,
    distant: 13,
    largestSelf: [
      ["deep", 50],
      ["point", 12],
      ["stack", 6],
      ["distant", 3],
    ],
  });
});

test("Memoria · las pausas comparten el reloj de las imágenes y el proceso de la página", () => {
  const marker = { pid: 4, tid: 2, ts: 12000, name: "justdrive-memory-start" };
  const event = { ...marker, ts: 12125, dur: 1560, name: "MinorGC" };
  const events = [
    marker,
    event,
    { ...event, pid: 2 },
    { ...event, tid: 3 },
    { ...event, name: "FunctionCall", ts: 11500 },
  ];
  const summary = mainThread(events, 5000);
  assert.deepEqual(summary.MinorGC, {
    count: 1,
    longest: [{ ms: 5000.125, durationMs: 1.56, type: "MinorGC" }],
  });
  assert.equal(summary.FunctionCall.longest[0].ms, 4999.5);
  assert.equal(summary.MajorGC.count, 0);
  assert.throws(() => mainThread([event], 0));
});
test("Memoria · un intervalo entre varias operaciones de cierre cuenta una vez y conserva todos los solapes", () => {
  for (const [a, b] of [
    ["trace", "heap"],
    ["heap", "trace"],
  ]) {
    const stages = [
      { operation: "end", at: 43 },
      { operation: a, at: 61 },
      { operation: b, at: 96 },
      { operation: "summary", at: 104 },
    ];
    const r = cleanupIntervals([20, 54, 60, 90, 100, 130, 165], stages);
    assert.equal(r.count, 3);
    assert.equal(r.longest, 30);
    assert.deepEqual(r.slow, [
      { startMs: 40, duration: 30, overlapMs: { [a]: 18, [b]: 9 } },
      { startMs: 80, duration: 30, overlapMs: { [b]: 16, summary: 8 } },
    ]);
    assert.throws(() => cleanupIntervals([0, 5], stages.reverse()));
  }
});
