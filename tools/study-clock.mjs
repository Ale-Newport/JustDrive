// node --import tsx tools/study-clock.mjs [--replay|--from-half-ms] log1 log2 ...
// Only use --replay on the historical floor accumulator. Infer its
// fractional step at the start of the trace from the complete sequence.
// Reject ambiguous clocks unless the baseline can be reconstructed.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import assert from "node:assert/strict";
import { PhysicsClock } from "../apps/web/physics-clock.ts";
import { step } from "../core/vehicle.ts";
const held = process.argv.includes("--from-half-ms");
const replay = held || process.argv.includes("--replay");
const files = process.argv
  .slice(2)
  .filter((s) => s !== "--replay" && s !== "--from-half-ms");
function allowance(count, dt) {
  return held && count > 1 && Math.abs(dt - (count - 1) * step) < step * 0.5
    ? 0.0005
    : 0;
}
assert.ok(files.length, "Faltan registros --trace-clock");
function analyse(name, { launch, passes }) {
  const { timing, frames, wetAndProbe, threeOrMore } = passes;
  assert.ok(timing?.length > 120 && timing.length === frames);
  const dt = [],
    ticks = [];
  let lo = 0,
    hi = step + (held ? 0.0005 : 0),
    skew = 0;
  for (let i = 1; i < timing.length; i++) {
    const [t, n] = timing[i],
      [u, m] = timing[i - 1];
    assert.ok(Number.isFinite(t) && t >= u && n >= m && Number.isInteger(n));
    const delta = Math.min(0.18, (t - u) / 1000);
    dt.push(delta);
    ticks.push(n - m);
    skew += delta - (n - m) * step;
    // Delaying the nth step shifts the lower bound. Delaying the
    // (n+1)th step shifts the upper bound by the same rule.
    lo = Math.max(lo, allowance(n - m, delta) - skew);
    hi = Math.min(hi, step + allowance(n - m + 1, delta) - skew);
  }
  function report(steps) {
    let repeats = 0,
      singles = 0,
      doubles = 0,
      swaps = 0,
      regular = 0,
      uneven = 0;
    for (const [i, n] of steps.entries()) {
      if (n === 0) repeats++;
      if (n === 1) singles++;
      if (n === 2) doubles++;
      if (Math.abs(dt[i] - step) > 0.0005) continue;
      regular++;
      if (n === 1) continue;
      uneven++;
      if (i && n + steps[i - 1] === 2 && Math.abs(dt[i - 1] - step) <= 0.0005)
        swaps++;
    }
    return {
      repeats,
      singles,
      doubles,
      regular,
      uneven,
      swaps,
      steps: steps.reduce((a, b) => a + b, 0),
    };
  }
  const moving = timing.filter((row) => row[2]);
  const onDouble = timing.filter(
    (r, i) => i && (r[3] & 3) === 3 && ticks[i - 1] === 2,
  ).length;
  const row = {
    name,
    launch,
    frames,
    wetAndProbe,
    threeOrMore,
    moving: moving.length,
    onDouble,
    actual: report(ticks),
  };
  if (replay) {
    assert.ok(lo < hi, "Fase de reloj incompatible");
    const start = (hi + lo) / 2;
    let acc = start;
    const baseline = dt.map((d) => {
      acc += d;
      let n = Math.floor(acc / step);
      if (acc - n * step < allowance(n, d)) n--;
      acc -= n * step;
      return n;
    });
    assert.deepEqual(baseline, ticks);
    const clock = new PhysicsClock(step, start);
    let elapsed = start,
      lagMax = 0;
    const next = dt.map((d) => {
      const n = clock.take(d);
      elapsed += d - n * step;
      assert.ok(elapsed >= -1e-8 && elapsed < step + 0.002251);
      lagMax = Math.max(lagMax, elapsed);
      return n;
    });
    row.replay = {
      startMs: start * 1000,
      maxLagMs: lagMax * 1000,
      ...report(next),
    };
  }
  return row;
}
const results = files.flatMap((path) => {
  const rows = readFileSync(path, "utf8")
    .split("\n")
    .filter((l) => l.startsWith('{"launch"') && l.includes('"passes":'))
    .map((l) => JSON.parse(l))
    .filter((r) => r.passes);
  assert.ok(rows.length, path);
  return rows.map((row) => analyse(basename(path), row));
});
console.log(JSON.stringify(results, null, 2));
