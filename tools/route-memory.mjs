// A diagnostic run is deliberately separate from a normal timing run.
// Keep numeric events and function names only, never trace arguments or URLs.
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const intervalBytes = 128 * 1024;
const markName = "justdrive-memory-start";

export function allocations(head) {
  let total = 0,
    distant = 0;
  const own = new Map();
  function visit(n, depth = Infinity) {
    const { functionName: name } = n.callFrame;
    if (name === "distant") depth = 0;
    total += n.selfSize;
    if (depth <= 6) distant += n.selfSize;
    if (n.selfSize) {
      const label = name.slice(0, 64) || "(anonymous)";
      own.set(label, (own.get(label) ?? 0) + n.selfSize);
    }
    for (const child of n.children ?? []) visit(child, depth + 1);
  }
  visit(head);
  return {
    intervalBytes,
    total,
    distant,
    largestSelf: [...own].sort((a, b) => b[1] - a[1]).slice(0, 20),
  };
}

export function mainThread(events, markMs) {
  const marker = events.find((e) => e.name === markName);
  assert.ok(
    marker && Number.isFinite(markMs),
    "Falta el origen de la traza de memoria",
  );
  const timeline = events
    .filter(
      (e) =>
        e.pid === marker.pid && e.tid === marker.tid && e.name !== markName,
    )
    .map((e) => ({
      ms: +(markMs + (e.ts - marker.ts) / 1000).toFixed(3),
      durationMs: e.dur / 1000,
      type: e.name,
    }));
  const summary = {};
  for (const type of ["MinorGC", "MajorGC", "FunctionCall"]) {
    const spans = timeline
      .filter((e) => e.type === type)
      .sort((a, b) => b.durationMs - a.durationMs);
    summary[type] = { count: spans.length, longest: spans.slice(0, 5) };
  }
  return summary;
}

export async function routeMemory(page, launch, crawl) {
  const client = await page.context().newCDPSession(page);
  const events = [];
  const complete = new Promise((resolve) =>
    client.once("Tracing.tracingComplete", resolve),
  );
  client.on("Tracing.dataCollected", ({ value }) => {
    for (const { pid, tid, ts, dur, name, ph } of value) {
      if (
        name === markName ||
        (ph === "X" && ["MinorGC", "MajorGC", "FunctionCall"].includes(name))
      )
        events.push({ pid, tid, ts, dur, name });
    }
  });
  try {
    await wait(crawl ? 44500 : 7500);
    await client.send("Tracing.start", {
      categories:
        "-*,devtools.timeline,blink.user_timing,v8,disabled-by-default-v8.gc,toplevel",
      transferMode: "ReportEvents",
    });
    await client.send("HeapProfiler.startSampling", {
      samplingInterval: intervalBytes,
      includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: true,
    });
    const startMs = await page.evaluate(
      (name) => performance.mark(name).startTime - window.routeStart(),
      markName,
    );
    await wait(crawl ? 11500 : 7300);
    const endMs = await page.evaluate(
      () => performance.now() - window.routeStart(),
    );
    await client.send("Tracing.end");
    // A lost CDP completion event must not leave the whole suite waiting.
    const timeout = AbortSignal.timeout(15000);
    await Promise.race([
      complete,
      new Promise((_, reject) =>
        timeout.addEventListener("abort", () => reject(timeout.reason), {
          once: true,
        }),
      ),
    ]);
    const { profile } = await client.send("HeapProfiler.stopSampling");
    const memoryTrace = {
      startMs,
      endMs,
      allocations: allocations(profile.head),
      events: mainThread(events, startMs),
    };
    console.log(JSON.stringify({ launch, memoryTrace }));
  } finally {
    await client.detach();
  }
}
