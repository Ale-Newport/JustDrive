// Sample the renderer only in a temporary Electron build. The hidden maps
// stay on disk. A hit is one sample, never a duration or a GPU measurement.
import { SourceMap } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

function localFrames(directory) {
  const assets = join(directory, "dist", "assets");
  const files = new Set(
    readdirSync(assets).filter((s) => s.endsWith(".js.map")),
  );
  const cache = new Map();
  return ({ url, lineNumber, columnNumber, functionName }) => {
    const name = url?.split(/[?#]/)[0].split("/").at(-1) + ".map";
    if (files.has(name) && lineNumber >= 0 && columnNumber >= 0) {
      let map = cache.get(name);
      if (!map) {
        map = new SourceMap(
          JSON.parse(readFileSync(join(assets, name), "utf8")),
        );
        cache.set(name, map);
      }
      const {
        originalSource: source,
        originalLine: line,
        name: original,
      } = map.findEntry(lineNumber, columnNumber);
      if (source && line !== undefined) {
        const path = source.replace(/^(\.\.\/)+/, "");
        const project = /^(apps|core)\//.test(path);
        return {
          key:
            path.split("/").slice(-2).join("/") +
            ":" +
            (line + 1) +
            " " +
            (original || functionName),
          project,
        };
      }
    }
    return { key: functionName || "(anonymous)", project: false };
  };
}

export function sampleSummary({ nodes, samples = [] }, identify) {
  const parent = new Map(),
    frames = new Map();
  for (const n of nodes) {
    frames.set(n.id, identify(n.callFrame));
    for (const k of n.children ?? []) parent.set(k, n.id);
  }
  const counts = new Map();
  for (const id of samples) counts.set(id, (counts.get(id) ?? 0) + 1);
  const own = new Map(),
    stack = new Map(),
    callers = new Map();
  function add(row, name, hits) {
    row.set(name, (row.get(name) ?? 0) + hits);
  }
  for (const [id, hits] of counts) {
    const key = frames.get(id)?.key ?? "(unknown)";
    add(own, key, hits);
    const visited = new Set();
    let owner;
    for (let i = id; i !== undefined; i = parent.get(i)) {
      const frame = frames.get(i);
      if (!frame?.project || visited.has(frame.key)) continue;
      visited.add(frame.key);
      owner ??= frame.key;
      add(stack, frame.key, hits);
    }
    add(callers, owner ?? "(external)", hits);
  }
  const top = (row) => [...row].sort((a, b) => b[1] - a[1]).slice(0, 40);
  return {
    samples: samples.length,
    self: top(own),
    caller: top(callers),
    inclusive: top(stack),
  };
}

export async function beginCPU(page, directory) {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Profiler.enable");
    await session.send("Profiler.setSamplingInterval", { interval: 1000 });
    await session.send("Profiler.start");
  } catch (e) {
    await session.detach();
    throw e;
  }
  return async () => {
    try {
      const { profile } = await session.send("Profiler.stop");
      return sampleSummary(profile, localFrames(directory));
    } finally {
      await session.detach();
    }
  };
}
