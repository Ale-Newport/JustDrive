// Compare render costs in a temporary Electron build. The shipped entry
// point does not export the scene or contain the measurement hooks.
import { build } from "vite";
import { workMarkers } from "./drive-work.mjs";
import { observeFlow } from "./flow-trace.mjs";
import {
  copyFileSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

// Electron's custom protocol can omit the graph files from resource
// timing. Add marks to a disposable build without changing the app.
const menuMarkers = {
  "web/main.ts": [
    [
      'preview = mod.preview($("vehicle"));',
      'performance.mark("jd-menu-preview-start");',
    ],
    [
      'update();\n  })\n  .catch(() => toast("La vista 3D requiere WebGL 2"));',
      'performance.mark("jd-menu-preview-end");',
    ],
    [
      'map = new Island($("island"), net);',
      'performance.mark("jd-menu-map-network");',
    ],
    [
      "map.onSelect = (e, t) => select(e, t, false);",
      'performance.mark("jd-menu-map-ui");',
    ],
    [
      '$<HTMLButtonElement>("go").disabled = false;\n    person();',
      'performance.mark("jd-menu-map-ready");',
    ],
  ],
  "network.ts": [
    [
      "const meta: Manifest = JSON.parse(",
      'performance.mark("jd-menu-map-start");',
    ],
    [
      "const [p, e, n] = await Promise.all(",
      'performance.mark("jd-menu-map-manifest");',
    ],
    [
      "return new Network(\n    meta,",
      'performance.mark("jd-menu-map-binary");',
    ],
    ["this.meta = meta;", 'performance.mark("jd-menu-map-parsed");'],
    [
      "const res = (this.sides = new Map<number, number[]>()",
      'performance.mark("jd-halves-start");',
    ],
    [
      "return res;\n  }\n  point(i: number",
      'performance.mark("jd-halves-ready");',
    ],
  ],
};
// Stringified into the diagnostic build. The timer excludes the scan.
function verifyPanels(g, attributes, ids, size, count, ms) {
  const stats = (window.panelStats ??= {
    batches: 0,
    triangles: 0,
    vertices: 0,
    unique: 0,
    source: 0,
    packed: 0,
    ms: 0,
    maxMs: 0,
  });
  stats.batches++;
  stats.ms += ms;
  stats.maxMs = Math.max(stats.maxMs, ms);
  stats.triangles += count / 3;
  stats.vertices += count;
  stats.unique += size;
  stats.packed += ids.byteLength;
  for (const [name, old] of attributes) {
    const a = g.attributes[name];
    stats.source += old.array.byteLength;
    stats.packed += a.array.byteLength;
    if (
      a.itemSize !== old.itemSize ||
      a.normalized !== old.normalized ||
      a.array.constructor !== old.array.constructor
    )
      throw Error("Formato de atributo distinto " + name);
    const n = a.itemSize;
    for (let j = 0; j < count; j++)
      for (let k = 0; k < n; k++)
        if (old.array[j * n + k] !== a.array[ids[j] * n + k])
          throw Error("Vértice distinto " + name + " " + j);
  }
}

export async function studyBuild(
  profile = "scene",
  traceFlow = false,
  cpu = false,
  traceWork = false,
) {
  const app = mkdtempSync(resolve(".cache/study-"));
  const outDir = resolve(app, "dist");
  const markers = cpu
    ? {}
    : profile === "menu"
      ? menuMarkers
      : {
          "view.ts": [
            [
              "this.mirrorRefresh = new MirrorRefresh(this.cabin);",
              "window.studyView=this;",
            ],
          ],
          "world.ts": [
            [
              "m.receiveShadow = true;\n    return m;",
              "g.userData.park=this.park;",
            ],
          ],
          "pilar.ts": [
            [
              "surface(promenade,",
              "const startLot=b.xyz.length/3, startFrames=props.xyz.length/3;",
            ],
            [
              "surface(patch,",
              "b.park=[[startLot,b.xyz.length/3]];props.park=[[startFrames,props.xyz.length/3]];",
            ],
            ["let seed = 2179;", "const startPlants=props.xyz.length/3;"],
            [
              "// Low dark stone border",
              "props.park.push([startPlants,props.xyz.length/3]);",
            ],
          ],
        };
  // The park exclusion study addresses the original ranges of Pilar's
  // furniture by vertex number. Only this diagnostic needs those ranges.
  if (profile === "filter")
    markers["world.ts"].push(
      [
        "if (!travelling) packPanels(mesh.geometry);\n      divideStreet(mesh);",
        "if(!props.park)",
      ],
      ["divideStreet(mesh);", "if(!props.park)"],
    );
  if (profile === "panels")
    markers["pack-panels.ts"] = [
      [
        "const count = g.attributes.position.count;",
        `const before=performance.now();`,
      ],
      [
        "g.setIndex(new T.BufferAttribute(ids, 1));",
        `(${verifyPanels})(g, attributes, ids, size, count, performance.now()-before);`,
      ],
    ];
  if (profile === "corridor")
    markers["drive.ts"] = [
      [
        "const surface = net.contactPlane(c, edge, spec);",
        "window.corridorDrive?.(c,u,edge,spec);",
      ],
    ];
  if (cpu && profile === "corridor")
    markers["view.ts"] = [
      [
        "this.mirrorRefresh = new MirrorRefresh(this.cabin);",
        "window.studyView=this;",
      ],
    ];
  if (traceFlow) {
    markers["world.ts"].push([
      "this.crowd.begin();",
      "window.flowTrace?.people(near);",
    ]);
    (markers["drive.ts"] ??= []).push(
      ["  vehicleContact,", "  hullContact, hullDistance,"],
      [
        "const fleet = !review",
        `window.flowTrace=(${observeFlow})(traffic,
        (a,b) => overlapsLevel(net,a,a.edge ?? 0,b,b.edge ?? 0), hullContact,
        (p,i) => p.bus !== undefined ? busBody : cars[trafficModel(p.slot ?? i)], hullDistance);`,
      ],
      [
        "stillActors = actors;",
        "window.flowTrace.frame(actors,view.distant,ticks,motion,c,view.world);",
      ],
      [
        "for (const h of traffic.horns.splice(0))",
        "window.flowTrace.step({...bodyCenter(c,spec),edge},spec,c.v);",
      ],
      [
        "const speed = resolveContact(c, hit, a, a.v);",
        "window.flowTrace.player(a);",
      ],
      [
        "const speed = resolveContact(c, hit, p);",
        "window.flowTrace.walker();",
      ],
    );
  }
  if (traceWork) (markers["drive.ts"] ??= []).push(...workMarkers);
  const done = [];
  await build({
    base: "./",
    configFile: false,
    publicDir: false,
    logLevel: "error",
    build: { outDir, emptyOutDir: false, sourcemap: cpu ? "hidden" : false },
    plugins: [
      {
        name: "measure-scene",
        enforce: "pre",
        // Keep the corridor controller on the original TypeScript lines.
        // A transform without a map makes the minifier attribute the whole
        // drive loop to the previous input module in sampled profiles.
        load(id) {
          if (!cpu || profile !== "corridor") return;
          const key = Object.keys(markers).find((name) =>
            id.endsWith("/apps/web/" + name),
          );
          if (!key) return;
          const source = readFileSync(id, "utf8");
          const [anchor, insert] = markers[key][0];
          assert.equal(source.split(anchor).length, 2);
          done.push(key);
          return source.replace(anchor, insert + " " + anchor);
        },
        transform(source, id) {
          if (cpu) return;
          for (const [key, pairs] of Object.entries(markers)) {
            const file =
              profile === "menu"
                ? key === "network.ts"
                  ? "/core/"
                  : "/apps/"
                : "/apps/web/";
            if (!id.endsWith(file + key)) continue;
            done.push(key);
            for (const [anchor, insert] of pairs) {
              assert.equal(source.split(anchor).length, 2, anchor);
              source = source.replace(anchor, insert + "\n" + anchor);
            }
            return source;
          }
        },
      },
    ],
  });
  assert.deepEqual(done.sort(), Object.keys(markers).sort());
  for (const key of readdirSync("public"))
    symlinkSync(resolve("public", key), resolve(outDir, key));
  copyFileSync("apps/desktop/main.cjs", resolve(app, "main.cjs"));
  writeFileSync(
    resolve(app, "package.json"),
    JSON.stringify({ name: "justdrive-study", main: "main.cjs" }),
  );
  return app;
}

// Change only one part of the same view at a time. The frame counts include
// mirrors, reflections, rain and post-processing. Each pass runs forward and
// then in reverse to reduce bias from the traffic moving during the session.
export async function measureScene(page) {
  const rows = await page.evaluate(async () => {
    const view = window.studyView;
    const { info } = view.renderer;
    const full = "todo";
    const groups = [];
    const stats = { facades: 0, park: 0, crowns: 0 };
    const variants = new Map();
    const world = view.world;
    world.root.traverse((o) => {
      if (!o.geometry) return;
      const g = o.geometry,
        mat = o.material;
      if (o.name.endsWith("-palms")) {
        const shown = o.visible;
        groups.push((mode) => {
          o.visible = shown && mode !== "sinPalmas";
        });
      }
      if (
        o.name === "street-ground" ||
        mat.customProgramCacheKey?.().startsWith("facade-")
      ) {
        const skip = o.name === "street-ground" ? "sinSuelo" : "sinFachadas";
        const shown = o.visible;
        groups.push((mode) => {
          o.visible = shown && mode !== skip;
        });
      }
      if (mat.customProgramCacheKey?.().includes("skylight-")) {
        const flat = mat.clone();
        variants.set(mat, flat);
        flat.onBeforeRender = mat.onBeforeRender;
        flat.onBeforeCompile = (shader, renderer) => {
          mat.onBeforeCompile(shader, renderer);
          const simple = shader.fragmentShader.replace(
            "shaded=mix(shaded,covered,skyBlend);",
            "",
          );
          if (simple === shader.fragmentShader)
            throw Error("Material de luz inesperado");
          shader.fragmentShader = simple;
        };
        flat.customProgramCacheKey = () =>
          mat.customProgramCacheKey() + "noLight";
        groups.push((mode) => {
          o.material = mode === "sinMalla" ? flat : mat;
        });
      }
      if (g.userData.park) {
        const skip = g.userData.park;
        const keep = [];
        for (let j = 0; j < g.attributes.position.count; j++) {
          if (!skip.some(([l, r]) => j >= l && j < r)) keep.push(j);
        }
        stats.park += (g.attributes.position.count - keep.length) / 3;
        if (keep.length === g.attributes.position.count) return;
        if (g.index) throw Error("La malla del parque ya usa índices");
        g.setIndex(keep);
        const small = g.index;
        g.setIndex(null);
        groups.push((mode) => g.setIndex(mode === "sinParque" ? small : null));
      }
      if (o.name.startsWith("Horizonte ")) {
        stats.facades += g.index.count / 3;
        if (!variants.has(mat)) {
          const flat = mat.clone();
          flat.uniforms = mat.uniforms;
          flat.onBeforeRender = mat.onBeforeRender;
          const fragment = mat.fragmentShader.replace(
            /vec3 rgb=blockColour\([^;]+;/,
            "vec3 rgb=vec3(.4,.36,.33)*day;",
          );
          if (fragment === mat.fragmentShader)
            throw Error("Material lejano inesperado");
          flat.fragmentShader = fragment;
          variants.set(mat, flat);
        }
        const visible = o.visible;
        groups.push((mode) => {
          o.visible = visible && mode !== "sinHorizonte";
          o.material = mode === "sinVentanas" ? variants.get(mat) : mat;
        });
      }
      if (g.attributes.gcCrown) {
        stats.crowns += o.count;
        const flat = mat.clone();
        flat.onBeforeCompile = (shader, renderer) => {
          mat.onBeforeCompile(shader, renderer);
          const simple = shader.fragmentShader.replace(
            "if(gcTwig.w>0.)",
            "if(false)",
          );
          if (simple === shader.fragmentShader)
            throw Error("Material de copa inesperado");
          shader.fragmentShader = simple;
        };
        variants.set(mat, flat);
        flat.customProgramCacheKey = () => "flatCrown";
        const visible = o.visible;
        groups.push((mode) => {
          o.visible = visible && mode !== "sinRamas";
          o.material = mode === "sinEnvolvente" ? flat : mat;
        });
      }
    });
    if (!stats.facades || !stats.crowns) throw Error("Falta la escena");
    const modes = [
      full,
      "sinVentanas",
      "sinHorizonte",
      "sinEnvolvente",
      "sinRamas",
    ];
    if (
      groups.length &&
      [...variants.keys()].some((mat) =>
        mat.customProgramCacheKey().includes("skylight-"),
      )
    )
      modes.push("sinMalla");
    if (stats.park) modes.push("sinParque");
    modes.push("sinPalmas", "sinSuelo", "sinFachadas");
    const counts = {};
    const direct = view.renderer.renderBufferDirect;
    view.renderer.renderBufferDirect = function (
      camera,
      scene,
      g,
      m,
      o,
      group,
    ) {
      const n = info.render.triangles;
      direct.call(this, camera, scene, g, m, o, group);
      const target = this.getRenderTarget();
      const name = o.name.startsWith("Horizonte ")
        ? "far"
        : g.attributes.gcCrown
          ? "leaves"
          : o.name.endsWith("-palms")
            ? "palms"
            : m.customProgramCacheKey().startsWith("facade-")
              ? "facade"
              : o.name === "street-ground"
                ? "ground"
                : "other";
      const key = (target?.width ?? 0) + "-" + name;
      counts[key] = (counts[key] ?? 0) + info.render.triangles - n;
    };
    const next = () => new Promise(requestAnimationFrame);
    const rows = [];
    info.autoReset = false;
    for (let i = 0; i < 60; i++) await next();
    view.renderer.renderBufferDirect = direct;
    for (const k in counts) counts[k] = Math.round(counts[k] / 60);
    try {
      for (const mode of [...modes, ...modes.toReversed()]) {
        for (const change of groups) change(mode);
        let t = await next(),
          start = t;
        let warm = 0;
        while (t - start < 520 || warm < 22) {
          t = await next();
          warm++;
        }
        start = t;
        info.reset();
        let n = 0;
        while (t - start < 1650) {
          t = await next();
          n++;
        }
        rows.push({
          mode,
          n,
          ms: Math.round(t - start),
          hz: +((1000 * n) / (t - start)).toFixed(2),
          triangles: Math.round(info.render.triangles / n),
          calls: Math.round(info.render.calls / n),
        });
      }
    } finally {
      for (const change of groups) change(full);
      info.autoReset = true;
      for (const mat of variants.values()) mat.dispose();
    }
    return { rows, stats, counts };
  });
  console.log(JSON.stringify(rows));
  for (const mode of new Set(rows.rows.map((r) => r.mode))) {
    const pair = rows.rows.filter((r) => r.mode === mode);
    assert.equal(pair.length, 2);
    console.log(
      mode,
      pair.map((p) => p.hz),
      Math.round(pair.reduce((s, p) => s + p.triangles, 0) / 2),
    );
  }
}

// Installed only in a temporary build by --trace-passes or --trace-gpu.
// CPU spans include submission. GPU queries cover individual renderer
// calls and are polled on later frames, never with finish() or a spin.
export function instrumentPasses({
  gpu = false,
  clock = false,
  mix = false,
} = {}) {
  const view = window.studyView,
    renderer = view.renderer;
  const gl = renderer.getContext();
  const ext = gpu && gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const render = view.render,
    draw = renderer.render;
  const before = new Set(renderer.info.programs);
  const frames = [],
    pending = [],
    elapsed = {};
  // Sample one out of four occurrences of each pass. On tile GPUs
  // bracketing every post-process stage can change the render cost.
  const calls = Object.create(null);
  // A vehicle entering the detailed range may allocate its body or cabin
  // without linking a new program. Record just these activations so they
  // can be distinguished from the renderer and sector changes.
  const born = [],
    started = performance.now();
  // A program linked during loading may still query the driver on first use.
  // Time the engine's own read, without requesting extra WebGL state.
  const firstReads = [],
    infoLog = gl.getProgramInfoLog,
    previous = Object.getOwnPropertyDescriptor(gl, "getProgramInfoLog");
  gl.getProgramInfoLog = function (program) {
    const t = performance.now();
    const log = infoLog.call(this, program);
    const duration = performance.now() - t;
    const entry = renderer.info.programs.find((p) => p.program === program);
    firstReads.push({
      frame: frames.length,
      startMs: +(t - started).toFixed(2),
      durationMs: +duration.toFixed(2),
      linkedAtStart: entry ? before.has(entry) : null,
      vehicle: entry ? entry.cacheKey.endsWith("-vehicle-light") : null,
    });
    return log;
  };
  const pool = view.traffic,
    create = pool.create;
  let driver;
  pool.create = function (slot) {
    const t = performance.now();
    const model = create.call(this, slot);
    const elapsed = performance.now() - t;
    born.push({
      slot,
      frame: frames.length,
      startMs: +(t - started).toFixed(2),
      durationMs: +elapsed.toFixed(2),
      distanceM: driver ? +driver.dist.toFixed(2) : null,
      cell: view.lastCell,
    });
    return model;
  };
  let active,
    nested = false,
    invalid = 0,
    skipped = 0;
  function collect(end = false) {
    if (!ext) return;
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
    while (pending.length) {
      const { query, key, start, frame } = pending[0];
      if (disjoint) invalid++;
      else if (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        const ns = gl.getQueryParameter(query, gl.QUERY_RESULT);
        if (ns > 0) (elapsed[key] ??= []).push({ start, frame, ms: ns / 1e6 });
        else invalid++;
      } else if (!end) break;
      else skipped++;
      gl.deleteQuery(query);
      pending.shift();
    }
  }
  // A body pass must see the contact mesh from this very frame, even
  // after another camera has already cached the world transforms.
  const pan = view.shade,
    project = pan?.project;
  const oldProject = pan && Object.getOwnPropertyDescriptor(pan, "project");
  const playerBody = {
    frames: 0,
    draws: 0,
    projections: 0,
    unused: 0,
    stale: 0,
    ms: 0,
  };
  if (project)
    pan.project = function (...args) {
      const t = performance.now();
      const res = project.apply(this, args);
      if (active) {
        playerBody.ms += performance.now() - t;
        playerBody.projections++;
        active.projected = true;
      }
      return res;
    };
  view.render = function (...args) {
    if (ext && frames.length % 8 === 0) collect();
    const start = performance.now();
    driver = args[0];
    const road = view.world.net.gc23.byEdge.get(Math.abs(view.edge));
    active = {
      covered: road?.covered,
      start,
      cell: view.lastCell,
      distance: driver?.dist,
    };
    if (clock) {
      // document.timeline uses the same presentation time as the rAF
      // callback, regardless of earlier work on the main thread.
      active.now = window.document.timeline.currentTime;
      active.sim = args[2];
      active.speed = driver.v;
    }
    try {
      return render.apply(this, args);
    } finally {
      active.total = performance.now() - start;
      if (active.body) playerBody.frames++;
      if (active.projected && !active.body) playerBody.unused++;
      frames.push(active);
      active = undefined;
      driver = undefined;
    }
  };
  renderer.render = function (scene, cam, ...args) {
    if (!active || nested) return draw.call(this, scene, cam, ...args);
    if (project && scene === view.scene && view.model.visible) {
      playerBody.draws++;
      active.body = true;
      if (!active.projected) playerBody.stale++;
    }
    const target = this.getRenderTarget();
    const key =
      cam === view.cam
        ? "main"
        : cam === view.rear
          ? "rear"
          : cam === view.sideCamera
            ? "side"
            : target?.isWebGLCubeRenderTarget
              ? "probe"
              : target && target === view.world.reflection?.target
                ? "wet"
                : "other";
    const sequence = (calls[key] = (calls[key] ?? 0) + 1);
    // A fixed phase can miss one cadence completely, e.g. a mirror
    // updated every eighth display. Select one slot per four calls of
    // each camera, independently of the simulated traffic and timing.
    const slot = mix
      ? Math.imul(
          ((sequence - 1) >>> 2) + Math.imul(key.charCodeAt(0), 771),
          0x9e3779b1,
        ) >>> 30
      : 3;
    const measure = ext && key !== "other" && (sequence - 1) % 4 === slot;
    const query = measure && pending.length < 96 ? gl.createQuery() : null;
    if (measure && !query) skipped++;
    if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
    const start = performance.now();
    nested = true;
    try {
      return draw.call(this, scene, cam, ...args);
    } finally {
      nested = false;
      active[key] = (active[key] ?? 0) + (performance.now() - start);
      if (query) {
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        pending.push({ query, key, start: active.start, frame: frames.length });
      }
    }
  };
  window.finishPasses = (peaks = []) => {
    view.render = render;
    renderer.render = draw;
    pool.create = create;
    if (oldProject) Object.defineProperty(pan, "project", oldProject);
    else if (project) delete pan.project;
    if (previous) Object.defineProperty(gl, "getProgramInfoLog", previous);
    else delete gl.getProgramInfoLog;
    collect(true);
    function summary(a) {
      if (!a.length) return { samples: 0 };
      a.sort((x, y) => x - y);
      const pct = (q) => +a[Math.ceil(a.length * q) - 1].toFixed(3);
      return {
        samples: a.length,
        median: pct(0.5),
        p95: pct(0.95),
        p99: pct(0.99),
        peak: pct(1),
      };
    }
    // Only rank completed draw pairs, after removing all probes. This
    // uses performance.now(), independent of the compositor timestamp.
    // Time outside render() also includes the simulation, uploads and
    // scheduling. It must not be reported as a GPU duration.
    const origin = window.routeStart?.() ?? started;
    // Attribute asynchronous results to the frame that issued the
    // query, even when it is collected several seconds later.
    const gpuEntries = Object.entries(elapsed);
    const gpuPasses = (second) =>
      Object.fromEntries(
        gpuEntries.map(([key, rows]) => [
          key,
          summary(
            rows
              .filter(
                (r) =>
                  second === undefined ||
                  Math.floor((r.start - origin) / 1000) === second,
              )
              .map((r) => r.ms),
          ),
        ]),
      );
    const gaps = frames
      .slice(1)
      .map((next, frame) => ({
        frame,
        ms: next.start - frames[frame].start,
      }))
      .sort((a, b) => b.ms - a.ms);
    const describe = ({ frame, ms }) => {
      const row = frames[frame];
      const round = (n) => +n.toFixed(2);
      return {
        frame,
        startMs: round(row.start - origin),
        spanMs: round(ms),
        inRenderMs: round(row.total),
        outsideRenderMs: round(ms - row.total),
        cell: row.cell,
        covered: row.covered,
        distanceM: row.distance == null ? null : round(row.distance),
        passesMs: Object.fromEntries(
          ["main", "wet", "probe", "rear", "side", "other"]
            .filter((key) => key in row)
            .map((key) => [key, round(row[key])]),
        ),
      };
    };
    // Keep a CPU interval for the same second as each GPU bucket even
    // when it is below the first eight gaps in the whole run.
    const largest = new Map();
    for (const gap of gaps) {
      const second = Math.floor((frames[gap.frame].start - origin) / 1000);
      if (!largest.has(second)) largest.set(second, gap);
    }
    const interval = (second) =>
      largest.has(second) ? describe(largest.get(second)) : null;
    const auxiliary = ["wet", "probe", "rear", "side"];
    // Group after collection so the diagnostic does not add a per-frame
    // sort to the workload. Use the same cell as slowestDraws (on entry).
    function workload(rows) {
      return {
        frames: rows.length,
        wetAndProbe: rows.filter((r) => "wet" in r && "probe" in r).length,
        threeOrMore: rows.filter(
          (r) => auxiliary.filter((k) => k in r).length >= 3,
        ).length,
        cpu: Object.fromEntries(
          ["total", "main", ...auxiliary, "other"].map((key) => [
            key,
            summary(rows.filter((r) => key in r).map((r) => r[key])),
          ]),
        ),
      };
    }
    // Group by all the cameras that actually drew, including passes
    // submitted after this query. Two draws can share a clock timestamp.
    function grouped() {
      const names = frames.map(
        (r) => auxiliary.filter((k) => k in r).join("+") || "mainOnly",
      );
      const groups = Map.groupBy(
        frames.map((_, i) => i),
        (i) => names[i],
      );
      return Object.fromEntries(
        Array.from(groups, ([name, ids]) => {
          const spans = ids
            .filter((i) => i + 1 < frames.length)
            .map((i) => frames[i + 1].start - frames[i].start);
          return [
            name,
            {
              frames: ids.length,
              span: summary(spans),
              over: spans.filter((n) => n > 1000 / 60 + 0.1).length,
              cpu: summary(ids.map((i) => frames[i].total)),
              rearCpu: summary(
                ids
                  .filter((i) => "rear" in frames[i])
                  .map((i) => frames[i].rear),
              ),
              passes: Object.fromEntries(
                gpuEntries
                  .map(([k, a]) => [
                    k,
                    summary(
                      a.filter((r) => names[r.frame] === name).map((r) => r.ms),
                    ),
                  ])
                  .filter(([, v]) => v.samples),
              ),
            },
          ];
        }),
      );
    }
    const section = (covered) => {
      const rows = frames.filter((f) => f.covered === covered);
      return {
        frames: rows.length,
        wet: summary(rows.filter((f) => "wet" in f).map((f) => f.wet)),
        cpu: summary(rows.map((f) => f.total)),
      };
    };
    return {
      // Only read keys after timing. Reporting the source type alone
      // cannot distinguish two materials sharing the same Three.js flags.
      newPrograms: renderer.info.programs
        .filter((p) => !before.has(p))
        .map((p) => p.cacheKey),
      traffic: born,
      ...(project ? { playerBody } : {}),
      firstReads,
      probeOffsetMs: +(started - origin).toFixed(2),
      ...(clock
        ? {
            timing: frames.map((row) => [
              row.now,
              Math.round(120 * row.sim),
              Math.abs(row.speed) >= 0.1 ? 1 : 0,
              +("probe" in row) +
                2 * ("wet" in row) +
                4 * ("rear" in row) +
                8 * ("side" in row),
            ]),
          }
        : {}),
      slowestDraws: gaps.slice(0, 8).map(describe),
      // rAF timestamps and JS draw starts have the same origin, but
      // different scheduling. Retain adjoining completed pairs as context,
      // including a render that started earlier and overlaps this interval.
      // No matching, sorting or new clock reads in the driving loop.
      peakWindows: peaks.map(({ startMs, ms }) => {
        const begin = origin + startMs,
          end = begin + ms;
        return {
          startMs,
          ms,
          draws: gaps
            .filter(
              ({ frame }) =>
                frames[frame].start <= end + 1000 / 60 &&
                frames[frame + 1].start >= begin - 1000 / 60,
            )
            .sort((a, b) => a.frame - b.frame)
            .map(describe),
        };
      }),
      firstSeconds: Array.from({ length: 10 }, (_, i) => interval(i)),
      open: section(false),
      covered: section(true),
      ...workload(frames),
      byCell: Array.from(
        Map.groupBy(frames, (row) => row.cell),
        ([cell, rows]) => ({
          cell,
          ...workload(rows),
        }),
      ),
      gpu: !gpu
        ? "off"
        : !ext
          ? "unavailable"
          : {
              invalid,
              skipped,
              passes: gpuPasses(),
              sampling: mix ? "stratified" : "fourth",
              byViewSet: grouped(),
              bySecond: Array.from(
                new Set(
                  frames.map((f) => Math.floor((f.start - origin) / 1000)),
                ),
                (second) => ({
                  second,
                  slowestDraw: interval(second),
                  passes: gpuPasses(second),
                }),
              ),
            },
    };
  };
}
