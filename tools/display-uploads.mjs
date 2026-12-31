import assert from "node:assert/strict";

// Inject only for a diagnostic run. Observe CPU submission, without a
// blocking GPU query, readback or a second animation-frame callback.
export function beginDisplayTrace(plates = false) {
  const events = [];
  const gl = WebGL2RenderingContext.prototype;
  const restore = [];
  for (const name of ["texImage2D", "texSubImage2D"]) {
    const original = gl[name];
    const hook = function (...args) {
      const canvas = args.at(-1);
      if (
        !(canvas instanceof HTMLCanvasElement) ||
        (plates
          ? canvas.width !== 448 || canvas.height !== 112
          : canvas.width !== 1024 ||
            (canvas.height !== 384 && canvas.height !== 600))
      )
        return original.apply(this, args);
      const frame = window.routeFrame(),
        height = canvas.height;
      const t = performance.now();
      const result = original.apply(this, args);
      events.push([frame, height, t, performance.now() - t]);
      return result;
    };
    gl[name] = hook;
    restore.push(() => {
      if (gl[name] !== hook)
        throw new Error("Se perdió el observador de texturas");
      gl[name] = original;
    });
  }
  window.endDisplayTrace = () => {
    for (const f of restore) f();
    return events;
  };
}

// Include the next two intervals as a reference, since submission and
// presentation may occur on different frames. Neither is a GPU timer.
export function plateSummary(times, events) {
  return events.flatMap(([frame, height, time, duration]) => {
    if (frame <= 0 || frame >= times.length) return [];
    assert.equal(height, 112);
    return [
      {
        frame,
        atMs: Math.round(time - times[0]),
        submitMs: +duration.toFixed(3),
        intervals: times
          .slice(frame, frame + 3)
          .map((t, i) => +(t - times[frame + i - 1]).toFixed(2)),
      },
    ];
  });
}

export function displaySummary(times, events) {
  // A transfer between rAF callbacks i and i+1 belongs to the interval
  // ending at i+1. Discard both partial intervals at the boundaries.
  const groups = new Map();
  let panel = 0,
    navigation = 0,
    maxPixels = 0;
  for (const [frame, height, , ms] of events) {
    if (frame <= 0 || frame >= times.length) continue;
    assert.ok(Number.isInteger(frame) && Number.isFinite(ms) && ms >= 0);
    assert.ok(height === 384 || height === 600);
    if (height === 384) panel++;
    else navigation++;
    let g = groups.get(frame);
    if (!g) groups.set(frame, (g = { mask: 0, pixels: 0, ms: 0 }));
    g.mask |= height === 384 ? 1 : 2;
    g.ms += ms;
    g.pixels += 1024 * height;
    maxPixels = Math.max(maxPixels, g.pixels);
  }
  assert.ok(
    panel && navigation,
    "No se detectaron los dos lienzos de la cabina en Alta",
  );
  const intervals = {};
  for (const k of ["none", "panel", "navigation", "both"])
    intervals[k] = { frames: 0, overBudget: 0, peakMs: 0 };
  for (let i = 1; i < times.length; i++) {
    const ms = times[i] - times[i - 1];
    const bucket =
      intervals[
        ["none", "panel", "navigation", "both"][groups.get(i)?.mask ?? 0]
      ];
    bucket.frames++;
    if (ms > 1000 / 60 + 0.1) bucket.overBudget++;
    bucket.peakMs = Math.max(bucket.peakMs, +ms.toFixed(2));
  }
  const costs = Array.from(groups.values(), (g) => g.ms).sort((a, b) => a - b);
  const pct = (p) => +costs[Math.floor((costs.length - 1) * p)].toFixed(3);
  return {
    panel,
    navigation,
    both: intervals.both.frames,
    maxPixels,
    uploadMs: {
      median: pct(0.5),
      p95: pct(0.95),
      p99: pct(0.99),
      peak: pct(1),
    },
    intervals,
  };
}
