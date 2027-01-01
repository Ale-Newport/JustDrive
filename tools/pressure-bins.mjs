// Offline, after capture. Account for every animation interval, including
// periods where the host observer had no sample or its clock was ambiguous.
// These CPU bands describe the whole host. They do not identify the cause
// of a hitch and are not used by the game or by the pass/fail criteria.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

function samples(host) {
  let start = 0;
  assert.ok(Number.isFinite(host.ms) && host.ms > 0);
  const data = host.intervals.map(({ ms, busyPercent }) => {
    assert.ok(ms > start && ms <= host.ms);
    assert.ok(
      busyPercent === null ||
        (Number.isFinite(busyPercent) &&
          busyPercent >= 0 &&
          busyPercent <= 100),
    );
    const item = { start, end: ms, busy: busyPercent };
    start = ms;
    return item;
  });
  if (start < host.ms) data.push({ start, end: host.ms, busy: null });
  return data;
}

function usage(samples, start, end, extra) {
  if (extra < 0 || !(end > start)) return { band: "unknown" };
  // The driver starts polling before routeTrace starts and finishes
  // after routeTrace stops. The offset is bounded by their duration
  // difference, allowing for rounding by the two observers.
  const overlaps = samples.filter(
    (s) => s.end > start - 1 && s.start < end + extra + 1,
  );
  if (!overlaps.length || overlaps.some((s) => s.busy === null))
    return { band: "unknown" };
  const values = overlaps.map((s) => s.busy);
  const min = Math.min(...values),
    max = Math.max(...values);
  const band = (x) =>
    x < 50 ? "below50" : x < 80 ? "from50to80" : "atLeast80";
  return { band: band(min) === band(max) ? band(min) : "mixed", min, max };
}

function count(total, key, bin) {
  const row = (total[key] ??= { frames: 0, overBudget: 0, longest: 0 });
  row.frames += bin.frames;
  row.overBudget += bin.overBudget;
  row.longest = Math.max(row.longest, bin.longest);
}
export function analysePressure({ pressure, bins, continuous }) {
  const data = samples(pressure.host);
  const duration = Math.round(1000 * continuous.seconds);
  const extra = pressure.host.ms - duration;
  const byLoad = {},
    total = {};
  let last = -1;
  for (const bin of bins) {
    assert.ok(
      Number.isInteger(bin.second) &&
        bin.second > last &&
        bin.second * 1000 < duration + 1,
    );
    assert.ok(
      Number.isInteger(bin.frames) &&
        bin.frames > 0 &&
        Number.isInteger(bin.overBudget) &&
        bin.overBudget >= 0 &&
        bin.overBudget <= bin.frames,
    );
    last = bin.second;
    const start = last * 1000;
    const { band } = usage(
      data,
      start,
      Math.min(duration, start + 1000),
      extra,
    );
    count(byLoad, band, bin);
    count(total, "all", bin);
  }
  assert.equal(total.all.frames, continuous.frames);
  assert.equal(total.all.overBudget, continuous.overBudget);
  const peak = continuous.peaks[0];
  return {
    extraMs: extra,
    all: total.all,
    byLoad,
    peak: {
      ...peak,
      ...usage(data, peak.startMs, peak.startMs + peak.ms, extra),
    },
  };
}

export function groupPressure(input) {
  const totals = {},
    runs = [];
  for (const r of input.runs) {
    const commit = r.commit ?? input.source?.commit ?? input.commit;
    assert.ok(commit);
    const entry = analysePressure(r);
    const group = commit + (r.flow ? "-flow" : "");
    const rows = (totals[group] ??= {});
    for (const [key, values] of Object.entries(entry.byLoad))
      count(rows, key, values);
    count(rows, "all", entry.all);
    runs.push({
      group,
      route: r.name ?? r.start,
      round: r.round,
      launch: r.launch,
      sunset: r.sunset,
      ...entry,
    });
  }
  return { totals, runs };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const files = process.argv.slice(2);
  assert.ok(files.length, "Indica una o más series JSON con --trace-pressure");
  const reports = files.map((f) => ({
    file: basename(f),
    ...groupPressure(JSON.parse(readFileSync(f, "utf8"))),
  }));
  console.log(JSON.stringify({ reports }, null, 2));
}
