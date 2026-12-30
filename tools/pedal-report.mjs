// Build an offline viewer from independent --yaw-band and --yaw-fleet
// results. Keep only the two end states and the isolated yaw contribution;
// intermediate integrations are reproducible through emergency-wake.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

export function reduceSeries(rows, fleet) {
  assert.equal(rows.length, fleet ? 8 : 1);
  assert.equal(new Set(rows.map((r) => r.start)).size, rows.length);
  const out = [];
  for (const { start, trials } of rows) {
    if (!fleet) assert.equal(start, 56649);
    const allCars = !fleet && trials.length === 792;
    assert.equal(trials.length, fleet ? 48 : allCars ? 792 : 66);
    const seen = new Set();
    for (const t of trials) {
      const { pedal, index, steerSign, refs, cm } = t;
      const key = [index, steerSign, pedal].join("/");
      assert.ok(!seen.has(key));
      seen.add(key);
      assert.ok(Math.abs(steerSign) === 1);
      if (fleet) {
        assert.ok(Number.isInteger(index) && index >= 0 && index < 12);
        assert.ok(pedal === 0.82 || pedal === 1);
      } else {
        if (allCars)
          assert.ok(Number.isInteger(index) && index >= 0 && index < 12);
        else assert.equal(index, 2);
        assert.ok(
          pedal >= 0.78 &&
            pedal <= 0.86 &&
            Math.abs(Math.round(pedal * 400) - pedal * 400) < 1e-8,
        );
      }
      const [a, b] = refs;
      assert.deepEqual(
        refs.map((r) => r.mm),
        [0.8, 1.5],
      );
      assert.equal(a.car, b.car);
      assert.equal(a.kmhAtBrake, b.kmhAtBrake);
      assert.ok(
        Math.abs((b.distanceM - a.distanceM) * 100 - cm.change) < 0.0016,
      );
      for (const r of refs) {
        assert.equal(r.index, index);
        assert.equal(r.pedal, pedal);
        assert.equal(r.edges[0], start);
        assert.ok(r.minClearanceM > 1 && r.distanceM > 0);
      }
      assert.ok(Number.isFinite(cm.yawRelief.mean));
      out.push({
        start,
        index,
        car: a.car,
        sign: steerSign,
        pedal,
        speed: a.kmhAtBrake,
        distance: refs.map((r) => r.distanceM),
        gap: Math.min(a.minClearanceM, b.minClearanceM),
        delta: cm.change,
        relief: cm.yawRelief.mean,
      });
    }
  }
  return out;
}

export function maximumStep(band, sign, index = 2) {
  const trials = band
    .filter((t) => t.sign === sign && t.index === index)
    .sort((a, b) => a.pedal - b.pedal);
  assert.equal(trials.length, 33);
  return +Math.max(
    ...trials
      .slice(1)
      .flatMap((t, i) =>
        t.distance.map((d, j) => Math.abs(d - trials[i].distance[j]) * 100),
      ),
  ).toFixed(3);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [bandFile, fleetFile, jsonFile, htmlFile] = process.argv.slice(2);
  const read = (f) => JSON.parse(readFileSync(f, "utf8"));
  const band = reduceSeries(read(bandFile), false),
    fleet = reduceSeries(read(fleetFile), true);
  for (const t of band.filter((t) => t.pedal === 0.82)) {
    assert.deepEqual(
      fleet.find(
        (r) =>
          r.start === t.start &&
          r.index === t.index &&
          r.sign === t.sign &&
          r.pedal === t.pedal,
      ),
      t,
    );
  }
  const summary = {
    pairs: band.length + fleet.length,
    brakes: 34 * (band.length + fleet.length),
    steps: [...new Set(band.map((t) => t.index))].map((index) => ({
      index,
      leftStepCm: maximumStep(band, -1, index),
      rightStepCm: maximumStep(band, 1, index),
    })),
    minDeltaCm: Math.min(...fleet.map((r) => r.delta)),
    maxDeltaCm: Math.max(...fleet.map((r) => r.delta)),
    minGapM: Math.min(...fleet.map((r) => r.gap)),
  };
  const json = JSON.stringify({ summary, band, fleet });
  writeFileSync(jsonFile, json + "\n");
  const source = readFileSync(
    new URL("./pedal-report.html", import.meta.url),
    "utf8",
  );
  assert.ok(source.includes("PEDAL_RESULTS"));
  writeFileSync(
    htmlFile,
    source.replace("PEDAL_RESULTS", () => json.replaceAll("<", "\\u003c")),
  );
  console.log(summary);
}
