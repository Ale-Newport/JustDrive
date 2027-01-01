import assert from "node:assert/strict";

const budget = 1000 / 60 + 0.1;

// Bin intervals by their starting tick after capture. A stall crossing a
// second boundary belongs to its original second, including its whole cost.
export function cadenceBins(times) {
  const rows = [];
  let row;
  for (let i = 1; i < times.length; i++) {
    const ms = times[i] - times[i - 1];
    assert.ok(Number.isFinite(ms) && ms >= 0);
    const second = Math.floor((times[i - 1] - times[0]) / 1000);
    if (row?.second !== second) {
      row = { second, frames: 0, under10: 0, overBudget: 0, longest: 0 };
      rows.push(row);
    }
    row.frames++;
    if (ms < 10) row.under10++;
    if (ms > budget) row.overBudget++;
    row.longest = Math.max(row.longest, ms);
  }
  for (const r of rows) r.longest = +r.longest.toFixed(2);
  return rows;
}

export function measureFrames(times, sizes) {
  const dt = times.slice(1).map((t, i) => t - times[i]);
  assert.ok(dt.length && times.at(-1) - times[0] >= 1000);
  // Start a one-second window on every frame. Include the first
  // complete interval that crosses the boundary, even if it stalls.
  let minRate = Infinity,
    worst;
  const relative = (t) => +(t - times[0]).toFixed(2);
  for (let i = 0, j = 1; i < times.length; i++) {
    while (j < times.length && times[j] - times[i] < 1000) j++;
    if (j === times.length) break;
    const rate = (1000 * (j - i)) / (times[j] - times[i]);
    if (rate < minRate) {
      minRate = rate;
      worst = {
        startMs: relative(times[i]),
        endMs: relative(times[j]),
        frames: j - i,
      };
    }
  }
  // Preserve absolute positions within the run before sorting the intervals.
  // This postprocessing stays outside the animation callback.
  assert.ok(dt.every((d) => Number.isFinite(d) && d >= 0));
  const peaks = dt
    .map((ms, i) => ({ startMs: relative(times[i]), ms }))
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 5)
    .map(({ startMs, ms }) => ({ startMs, ms: +ms.toFixed(2) }));
  dt.sort((a, b) => a - b);
  const percentile = (f) => +dt[Math.ceil(f * dt.length) - 1].toFixed(2);
  return {
    worst,
    peaks,
    sizes,
    frames: dt.length,
    seconds: +((times.at(-1) - times[0]) / 1000).toFixed(3),
    rate: +((1000 * dt.length) / (times.at(-1) - times[0])).toFixed(2),
    minRate: +minRate.toFixed(2),
    p95: percentile(0.95),
    p99: percentile(0.99),
    longest: percentile(1),
    overBudget: dt.filter((t) => t > budget).length,
    over33: dt.filter((t) => t > 1000 / 30 + 0.1).length,
    over50: dt.filter((t) => t > 50).length,
  };
}
