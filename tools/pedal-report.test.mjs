import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { maximumStep, reduceSeries } from "./pedal-report.mjs";

const { band, fleet, summary } = JSON.parse(
  readFileSync(new URL("../docs/gc23-pedal-47.json", import.meta.url), "utf8"),
);
test("GC-23 · el informe separa los dos signos de volante y las dos películas en los 33 puntos de pedal", () => {
  assert.equal(summary.brakes, 39984);
  assert.equal(summary.pairs, 1176);
  assert.equal(band.length, 792);
  assert.equal(fleet.length, 384);
  assert.equal(maximumStep(band, -1), 4.006);
  assert.equal(maximumStep(band, 1), 3.91);
  assert.ok(fleet.every((t) => t.gap > 2.5 && t.delta > 0));
  assert.equal(summary.steps.length, 12);
  for (let index = 0; index < 12; index++) {
    const row = summary.steps.find((r) => r.index === index);
    assert.equal(row.leftStepCm, maximumStep(band, -1, index));
    assert.equal(row.rightStepCm, maximumStep(band, 1, index));
    assert.ok(Math.max(row.leftStepCm, row.rightStepCm) < 4.1);
    for (const side of [-1, 1]) {
      const point = band.find(
        (t) => t.index === index && t.pedal === 0.82 && t.sign === side,
      );
      assert.ok(point);
      assert.deepEqual(
        fleet.find(
          (t) =>
            t.start === 56649 &&
            t.sign === side &&
            t.pedal === 0.82 &&
            t.index === index,
        ),
        point,
      );
    }
  }
});

test("El visor rechaza bandas repetidas y pares con distinta velocidad inicial", () => {
  const source = [
    {
      start: 56649,
      trials: band.map((t) => ({
        index: t.index,
        pedal: t.pedal,
        steerSign: t.sign,
        refs: t.distance.map((distanceM, i) => ({
          distanceM,
          mm: i ? 1.5 : 0.8,
          kmhAtBrake: t.speed,
          car: t.car,
          index: t.index,
          pedal: t.pedal,
          minClearanceM: t.gap,
          edges: [t.start],
        })),
        cm: { change: t.delta, yawRelief: { mean: t.relief } },
      })),
    },
  ];
  assert.deepEqual(reduceSeries(source, false), band);
  const trials = source[0].trials;
  trials[0].refs[0].kmhAtBrake += 1;
  assert.throws(() => reduceSeries(source, false));
  trials[0] = trials[1];
  assert.throws(() => reduceSeries(source, false));
});
