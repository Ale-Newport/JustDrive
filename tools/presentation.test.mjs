import test from "node:test";
import assert from "node:assert/strict";
import { presentation, inspectWindow } from "./presentation.mjs";

test("Presentación · usa el reloj del compositor y conserva la diferencia frente a los callbacks", () => {
  const times = Array.from({ length: 301 }, (_, i) => 8300 + i * 10);
  const offset = -257;
  const stamps = times.slice(0, -1).map((t) => (t + 4 - offset) * 1000);
  // Three callbacks produced no presentation. Duplicate and shuffle a packet.
  stamps.splice(123, 3);
  stamps.push(
    stamps[150],
    (times[0] - offset - 15) * 1000,
    (times.at(-1) - offset + 5) * 1000,
  );
  const d = presentation(times, ["1920x1080"], stamps.reverse(), offset);
  assert.equal(d.duplicates, 1);
  assert.equal(d.leadMs, 4);
  assert.equal(d.tailMs, 6);
  assert.equal(d.summary.frames, 296);
  assert.equal(d.summary.overBudget, 1);
  assert.equal(d.summary.over33, 1);
  assert.deepEqual(d.peaks[0], { startMs: 1224, ms: 40 });
  assert.deepEqual(d.seconds, [
    {
      second: 1,
      raf: { n: 100, peak: 10, over: 0 },
      display: { n: 97, peak: 40, over: 1 },
    },
  ]);
});
test("Presentación · la ventana elegida incluye el salto que empezó antes del límite y deja intactos los totales", () => {
  const times = Array.from({ length: 301 }, (_, i) => 4300 + i * 10);
  const stamps = times.map((t) => t * 1000);
  stamps.splice(110, 4);
  const base = presentation(times, [], stamps, 0);
  const inspect = inspectWindow(times, 1200);
  const { detail, ...rest } = presentation(times, [], stamps, 0, inspect);
  assert.deepEqual(rest, base);
  assert.equal(detail.raf.length, 20);
  assert.deepEqual(detail.display[0], { startMs: 1090, ms: 50 });
  assert.deepEqual(detail.display.at(-1), { startMs: 1290, ms: 10 });
  for (const ms of [NaN, 99, 2901])
    assert.throws(() => inspectWindow(times, ms));
});

test("Presentación · la falta de eventos o de un extremo del recorrido invalida la medición", () => {
  const times = Array.from({ length: 201 }, (_, i) => i * 10);
  const us = times.map((n) => n * 1000);
  for (const stamps of [[], [5], us.slice(30), us.slice(0, -30)])
    assert.throws(() => presentation(times, [], stamps, 0));
});
