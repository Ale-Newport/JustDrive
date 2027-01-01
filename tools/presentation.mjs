// Diagnostic for the single-window Electron benchmark. FrameDisplayed is
// the compositor's presentation timestamp, not a physical panel sensor.
import assert from "node:assert/strict";
import { measureFrames } from "./frame-series.mjs";

const startName = "justdrive-present-start",
  endName = "justdrive-present-end";
const round = (n) => +n.toFixed(3);

// Use the very same interval for rAF callbacks, draw starts and display
// feedback. Keep full durations for gaps that straddle either boundary.
export function inspectWindow(times, center) {
  const startMs = center - 100;
  assert.ok(
    Number.isFinite(center) &&
      startMs >= 0 &&
      center + 100 <= times.at(-1) - times[0],
    "Ventana de inspección fuera del recorrido",
  );
  return { startMs, ms: 200 };
}

export function presentation(times, sizes, stamps, offset, inspect) {
  assert.ok(times.length >= 2);
  const from = times[0],
    to = times.at(-1);
  // CDP packets can arrive out of order. Two submissions can receive
  // the same feedback. Count a timestamp only once in the display series.
  const sorted = stamps
    .map((us) => us / 1000 + offset)
    .filter((t) => t >= from && t <= to)
    .sort((a, b) => a - b);
  const shown = [...new Set(sorted)];
  assert.ok(shown.length > 1, "Falta Display::FrameDisplayed en este equipo");
  const lead = shown[0] - from,
    tail = to - shown.at(-1);
  assert.ok(
    lead < 250 && tail < 250,
    "La traza del compositor no cubre el recorrido",
  );
  const summary = measureFrames(shown, sizes);
  const window = (list, lo, hi) => {
    let n = 0,
      peak = 0,
      over = 0;
    for (let i = 1; i < list.length; i++) {
      const t = list[i - 1] - from;
      if (t < lo || t >= hi) continue;
      const dt = list[i] - list[i - 1];
      peak = Math.max(peak, dt);
      n++;
      if (dt > 1000 / 60 + 0.1) over++;
    }
    return { n, peak: round(peak), over };
  };
  let detail;
  if (inspect) {
    const { startMs, ms } = inspect;
    const intervals = (list) => {
      const result = [];
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1] - from,
          b = list[i] - from;
        if (a < startMs + ms && b > startMs)
          result.push({ startMs: round(a), ms: round(b - a) });
      }
      return result;
    };
    detail = { ...inspect, raf: intervals(times), display: intervals(shown) };
  }
  const seconds = [];
  for (let n = 0; n * 1000 < to - from; n++) {
    const a = window(times, n * 1000, (n + 1) * 1000),
      b = window(shown, n * 1000, (n + 1) * 1000);
    if (a.over || b.over || [24, 27, 39, 40].includes(n))
      seconds.push({ second: n, raf: a, display: b });
  }
  return {
    leadMs: round(lead),
    tailMs: round(tail),
    duplicates: sorted.length - shown.length,
    summary,
    seconds,
    ...(detail ? { detail } : {}),
    // Like seconds, these peaks use the first rAF timestamp as origin.
    peaks: summary.peaks.map((p) => ({
      startMs: round(lead + p.startMs),
      ms: p.ms,
    })),
  };
}

export async function beginPresentation(page, traceTasks = false) {
  const tasks = traceTasks
    ? (await import("./frame-tasks.mjs")).frameTasks()
    : undefined;
  const session = await page.context().newCDPSession(page);
  const complete = new Promise((resolve) =>
    session.once("Tracing.tracingComplete", resolve),
  );
  const stamps = [],
    markers = new Map(),
    streams = new Set();
  session.on("Tracing.dataCollected", ({ value }) => {
    tasks?.collect(value);
    for (const { name, ts, pid, tid, ph } of value) {
      if (name === "Display::FrameDisplayed" && (ph === "I" || ph === "i")) {
        streams.add(pid + "/" + tid);
        stamps.push(ts);
      } else if (name === startName || name === endName) markers.set(name, ts);
    }
  });
  const mark = (name) =>
    page.evaluate((id) => performance.mark(id).startTime, name);
  try {
    await session.send("Tracing.start", {
      categories:
        "-*,blink.user_timing,disabled-by-default-display.framedisplayed" +
        (traceTasks
          ? ",toplevel,devtools.timeline,v8,disabled-by-default-v8.gc,gpu"
          : ""),
      transferMode: "ReportEvents",
    });
    const first = await mark(startName);
    return async (times, sizes, inspect) => {
      try {
        // Do not truncate feedback for frames queued at routeTrace().
        await page.waitForTimeout(100);
        const last = await mark(endName);
        await session.send("Tracing.end");
        const { dataLossOccurred } = await complete;
        assert.ok(
          !dataLossOccurred,
          "Pérdida de eventos en la traza de presentación",
        );
        assert.equal(
          streams.size,
          1,
          "Se esperaba un solo compositor de la ventana",
        );
        const offset = first - markers.get(startName) / 1000;
        const drift = last - markers.get(endName) / 1000 - offset;
        assert.ok(
          Math.abs(drift) < 0.5,
          "Desfase de los relojes de presentación",
        );
        return {
          driftMs: round(drift),
          ...(tasks ? { tasks: tasks.summary(times, offset) } : {}),
          ...presentation(times, sizes, stamps, offset, inspect),
        };
      } finally {
        await session.detach();
      }
    };
  } catch (e) {
    await session.detach();
    throw e;
  }
}
