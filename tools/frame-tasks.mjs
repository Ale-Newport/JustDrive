// Keep the existing presentation clock and collect completed CPU slices
// separately. Never retain URLs, event payloads, source names or raw IDs.
// A slice can include time blocked on other threads. Nested slices overlap.
const round = (n) => +n.toFixed(3);
const safe = (kind) =>
  typeof kind === "string" && /^[A-Za-z_][\w.: <>~-]{0,95}$/.test(kind)
    ? kind
    : "other";

export function frameTasks() {
  const threads = new Map();
  const processes = new Map();
  const slices = [];
  // Only the completed slices from the selected trace categories qualify.
  function collect(events) {
    for (const e of events) {
      if (e.ph === "M") {
        const label = safe(e.args?.name);
        if (e.name === "thread_name") threads.set(e.tid, label);
        if (e.name === "process_name") processes.set(e.pid, label);
        continue;
      }
      if (e.ph !== "X" || !(e.dur >= 1000) || e.cat?.includes("user_timing"))
        continue;
      slices.push({
        pid: e.pid,
        tid: e.tid,
        type: safe(e.name),
        us: e.ts,
        ms: e.dur / 1000,
      });
    }
  }
  function summary(times, offset) {
    const candidates = [];
    for (let i = 1; i < times.length; i++) {
      const ms = times[i] - times[i - 1];
      candidates.push({ startMs: times[i - 1] - times[0], ms });
    }
    const windows = candidates.sort((a, b) => b.ms - a.ms).slice(0, 5);
    const early = candidates.find((w) => w.startMs < 3000);
    if (early && !windows.includes(early)) windows.push(early);
    return {
      slices: slices.length,
      windows: windows.map(({ startMs, ms }) => {
        const matches = [];
        for (const slice of slices) {
          const a = slice.us / 1000 + offset - times[0],
            b = a + slice.ms;
          const overlap = Math.min(startMs + ms, b) - Math.max(startMs, a);
          if (overlap <= 0) continue;
          matches.push({
            process: processes.get(slice.pid) ?? "unknown",
            thread: threads.get(slice.tid) ?? "unknown",
            type: slice.type,
            startMs: round(a),
            ms: round(slice.ms),
            overlapMs: round(overlap),
          });
        }
        matches.sort(
          (a, b) =>
            b.overlapMs - a.overlapMs || b.ms - a.ms || a.startMs - b.startMs,
        );
        return {
          startMs: round(startMs),
          ms: round(ms),
          matches: matches.length,
          largest: matches.slice(0, 18),
        };
      }),
    };
  }
  return { collect, summary };
}
