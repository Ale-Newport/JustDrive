// Installed only in an instrumented build. Wall time between the end of
// one callback and entry into the next can include unrelated work, vsync
// or a blocked compositor. It cannot be attributed to the GPU or to JS.
export const workMarkers = [
  [
    "    if (entry.isConnected) {",
    "const driveProbe=window.driveWork;driveProbe?.start(ticks);try{",
  ],
  ["    const sceneTime = review", "driveProbe?.physicsDone(ticks);"],
  [
    "    if (ticks % 120 === 1) {",
    "const trackStart=ticks%120===1?performance.now():undefined;",
  ],
  [
    "    transit?.waitForDriver();",
    "if(trackStart!==undefined)window.driveWork?.population(trackStart);",
  ],
  [
    "      traffic.tick(step * 4, t, c, edge);",
    "const trafficStart=performance.now();",
  ],
  [
    "      for (const h of traffic.horns.splice(0))",
    "window.driveWork?.decision(trafficStart);",
  ],
  [
    "    if (!review) traffic.distant(c, t, view.distant);",
    "driveProbe?.far();",
  ],
  ["    stillActors = actors;", "driveProbe?.farDone();"],
  [
    "    view.render(c, actors, sceneTime, powered && lights, wind);",
    "driveProbe?.draw();",
  ],
  ["    if (cockpit !== (view.mode === 1))", "driveProbe?.drawDone();"],
  ["  }\n  try {\n    view.edge = edge;", "}finally{driveProbe?.end();}"],
];

// Serialized and installed directly in the browser by Playwright. Keep
// allocations, sorting and formatting outside the measurement interval.
export function beginWork(now = () => performance.now(), limit = 24000) {
  const width = 11,
    rows = new Float64Array(limit * width);
  let i = 0,
    dropped = 0;
  const meter = {
    start(tick) {
      rows[i] = now();
      rows[i + 1] = tick;
    },
    physicsDone(tick) {
      rows[i + 2] = now();
      rows[i + 3] = tick;
    },
    population(start) {
      rows[i + 4] += now() - start;
    },
    decision(start) {
      rows[i + 5] += now() - start;
    },
    far() {
      rows[i + 6] = now();
    },
    farDone() {
      rows[i + 7] = now();
    },
    draw() {
      rows[i + 8] = now();
    },
    drawDone() {
      rows[i + 9] = now();
    },
    end() {
      rows[i + 10] = now();
      if (i >= rows.length) dropped++;
      else if (rows[i + 9] > 0) i += width;
      else rows.fill(0, i, i + width);
    },
    finish(origin) {
      const samples = [];
      for (let j = 0; j + width < i; j += width) {
        const span = rows[j + width] - rows[j];
        const physics = rows[j + 2] - rows[j],
          population = rows[j + 4],
          decisions = rows[j + 5];
        samples.push({
          start: rows[j] - origin,
          step: rows[j + 1],
          steps: rows[j + 3] - rows[j + 1],
          span,
          callback: rows[j + 10] - rows[j],
          between: rows[j + width] - rows[j + 10],
          population,
          decisions,
          otherPhysics: physics - population - decisions,
          distant: rows[j + 7] - rows[j + 6],
          prepare: rows[j + 6] - rows[j + 2] + (rows[j + 8] - rows[j + 7]),
          draw: rows[j + 9] - rows[j + 8],
          after: rows[j + 10] - rows[j + 9],
        });
      }
      return { samples, dropped };
    },
  };
  if (typeof window !== "undefined") window.driveWork = meter;
  else return meter;
}

export function workStats({ samples, dropped }) {
  if (dropped || !samples.length)
    throw Error("Registro de conducción incompleto");
  const round = (x) => +x.toFixed(3);
  const fields = [
    "span",
    "callback",
    "between",
    "population",
    "decisions",
    "otherPhysics",
    "distant",
    "prepare",
    "draw",
    "after",
  ];
  const metrics = {};
  const costly = new Set();
  for (const name of fields) {
    const sorted = samples
      .filter((p) => !["population", "decisions"].includes(name) || p[name] > 0)
      .sort((a, b) => a[name] - b[name]);
    const n = sorted.length;
    if (!n) continue;
    const at = (q) => round(sorted[Math.ceil(n * q) - 1][name]);
    metrics[name] = {
      count: n,
      median: at(0.5),
      p95: at(0.95),
      p99: at(0.99),
      peak: at(1),
    };
    for (const row of sorted.slice(-3)) costly.add(row);
  }
  for (const s of samples) {
    const sum = fields.slice(3).reduce((a, k) => a + s[k], 0);
    if (!(
      Number.isFinite(s.span) &&
      s.span >= s.callback &&
      s.between >= 0 &&
      Math.abs(sum - s.callback) < 0.001 &&
      s.steps >= 0
    ))
      throw Error("Fases de conducción incompatibles");
  }
  const compact = (r) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k, round(v)]));
  return {
    metrics,
    over: samples.filter((p) => p.span > 1000 / 60 + 0.1).length,
    peaks: samples.filter((p) => costly.has(p)).map(compact),
  };
}
