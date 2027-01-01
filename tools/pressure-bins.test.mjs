import assert from "node:assert/strict";
import test from "node:test";
import { analysePressure, groupPressure } from "./pressure-bins.mjs";
const run = () => ({
  commit: "abc",
  pressure: {
    host: {
      ms: 3030,
      intervals: [
        { ms: 1040, busyPercent: 30 },
        { ms: 2040, busyPercent: 88 },
        { ms: 3030, busyPercent: 85 },
      ],
    },
  },
  bins: [0, 1, 2].map((second) => ({
    second,
    frames: 100,
    overBudget: second,
    longest: second * 10 + 10,
  })),
  continuous: {
    seconds: 3,
    frames: 300,
    overBudget: 3,
    peaks: [{ startMs: 2000, ms: 30 }],
  },
});
test("Carga · los segundos y el pico que cruzan dos bandas conservan la ambigüedad de los relojes", () => {
  const r = run();
  const a = analysePressure(r);
  assert.equal(a.extraMs, 30);
  assert.equal(a.byLoad.below50.frames, 100);
  assert.equal(a.byLoad.mixed.overBudget, 1);
  assert.equal(a.byLoad.atLeast80.overBudget, 2);
  assert.equal(a.peak.band, "atLeast80");
  r.continuous.peaks[0].startMs = 990;
  assert.equal(analysePressure(r).peak.band, "mixed");
});
test("Carga · se conservan las muestras sin contador, los huecos finales y la duración incoherente", () => {
  const r = run();
  r.pressure.host.intervals[0].busyPercent = null;
  r.pressure.host.intervals.pop();
  assert.equal(analysePressure(r).byLoad.unknown.frames, 300);
  r.pressure.host.ms = 2900;
  assert.equal(analysePressure(r).peak.band, "unknown");
  r.bins.pop();
  assert.throws(() => analysePressure(r));
});
test("Carga · se separan revisiones y pasadas con observación adicional de cruces", () => {
  const { totals } = groupPressure({
    runs: [run(), run(), { ...run(), flow: {} }, { ...run(), commit: "old" }],
  });
  assert.equal(totals.abc.all.frames, 600);
  assert.equal(totals.abc.all.overBudget, 6);
  assert.equal(totals["abc-flow"].all.frames, 300);
  assert.equal(totals.old.all.longest, 30);
});
