// Opt-in cold-start diagnosis for the desktop harness. Measure JS wall
// time inside WebGL calls, not GPU execution time. Classify shaders at
// submission, without polling link status or reading source back from GL.
export function beginStartupTrace(syncUploads = false) {
  const proto = WebGL2RenderingContext.prototype;
  const sources = new WeakMap(),
    programs = new WeakMap(),
    undo = [];
  const entries = [],
    phases = [];
  let phase, active;
  const uploads = [];
  const trace = {
    syncUploads,
    uploads,
    entries,
    phases,
    start(name) {
      phase = name;
      phases.push([name, performance.now()]);
    },
    finish() {
      for (const f of undo) f();
      delete window.startupTrace;
    },
  };
  window.startupTrace = trace;
  function wrap(key, fn) {
    const real = proto[key];
    if (!real) return;
    proto[key] = function (...args) {
      return fn(this, real, args);
    };
    undo.push(() => {
      proto[key] = real;
    });
  }
  wrap("shaderSource", (ctx, real, args) => {
    const [shader, source] = args;
    if (source.includes("gl_FragColor") || source.includes("pc_fragColor")) {
      const features = [];
      for (const [name, tag] of [
        ["city", "gcPosition"],
        ["paving", "varying vec3 gcPaving;"],
        ["ortho", "#define LOCAL_TERRAIN"],
        ["sky", "gcStreetSky"],
        ["glass", "varying vec3 gcPane;"],
        ["palm", "vPinna"],
        ["wet", "#define WET_STREET"],
        ["car", "streetEnvironment"],
      ])
        if (source.includes(tag)) features.push(name);
      sources.set(shader, [
        source.match(/#define SHADER_TYPE (\w+)/)?.[1] ?? "custom",
        source.length,
        ...features,
      ]);
    }
    return real.apply(ctx, args);
  });
  wrap("attachShader", (ctx, real, args) => {
    const data = sources.get(args[1]);
    if (data) programs.set(args[0], data);
    return real.apply(ctx, args);
  });
  for (const key of [
    "compileShader",
    "linkProgram",
    "getProgramInfoLog",
    "getShaderInfoLog",
    "getAttribLocation",
    "getShaderParameter",
    "getProgramParameter",
    "getActiveUniform",
    "getActiveAttrib",
    "getUniformLocation",
    "useProgram",
    "drawElements",
    "drawArrays",
    "drawArraysInstanced",
    "drawElementsInstanced",
    "texImage2D",
    "texSubImage2D",
    "bufferData",
    "readPixels",
    "checkFramebufferStatus",
    "getError",
  ]) {
    wrap(key, (ctx, real, args) => {
      let data;
      if (key === "texImage2D" || key === "texSubImage2D") {
        // WebGL 2 also supports the short signature with a TexImageSource.
        // Leave blank render-target allocations out of the texture sample.
        const first = key === "texImage2D" ? 3 : 4;
        const pixels = args.length >= 9 ? args[8] : args.at(-1);
        if (pixels != null) {
          const w =
            args.length >= 9
              ? args[first]
              : pixels.videoWidth || pixels.naturalWidth || pixels.width;
          const h =
            args.length >= 9
              ? args[first + 1]
              : pixels.videoHeight || pixels.naturalHeight || pixels.height;
          if (w * h >= 256 * 256) {
            const before = performance.now();
            if (syncUploads) ctx.finish();
            data = {
              phase,
              key,
              w,
              h,
              wait: syncUploads ? performance.now() - before : 0,
            };
          }
        }
      }
      const start = performance.now();
      const res = real.apply(ctx, args);
      const ms = performance.now() - start;
      if (data) uploads.push({ ...data, ms });
      if (key === "useProgram") active = programs.get(args[0]);
      if (ms > 2)
        entries.push({
          phase,
          key,
          start,
          ms,
          program:
            programs.get(args[0]) ??
            sources.get(args[0]) ??
            (key.startsWith("draw") ? active : undefined),
        });
      return res;
    });
  }
}

export function endStartupTrace() {
  const { entries, phases, finish, uploads, syncUploads } = window.startupTrace;
  finish();
  // Report the calls from each camera preparation in full. A global
  // top 20 loses short stalls and can mix the cockpit with the pedal view,
  // both of which use camera 1. Times are on the calling thread only.
  const passes = [];
  let pass;
  const stages = phases.slice(0, -1).map(([name, t], i) => {
    const slow = entries.filter(
      (a) => a.start >= t && a.start < phases[i + 1][1],
    );
    if (name.endsWith(" scene")) {
      pass = {
        camera: Number(name.split(" ")[0]),
        elapsed: 0,
        slow: 0,
        calls: {},
      };
      passes.push(pass);
    }
    const elapsed = phases[i + 1][1] - t;
    if (pass) {
      pass.elapsed += elapsed;
      for (const { key, ms } of slow) {
        pass.slow += ms;
        const call = (pass.calls[key] ??= { count: 0, ms: 0 });
        call.ms += ms;
        call.count++;
      }
      if (name.endsWith(" present")) pass = undefined;
    }
    return [
      name,
      Math.round(elapsed),
      Math.round(slow.reduce((a, e) => a + e.ms, 0)),
      slow.length,
    ];
  });
  const total = {};
  for (const e of entries) total[e.key] = (total[e.key] ?? 0) + e.ms;
  const sum = (field) => +uploads.reduce((a, v) => a + v[field], 0).toFixed(2);
  return {
    textures: {
      syncUploads,
      calls: uploads.length,
      wait: sum("wait"),
      ms: sum("ms"),
      slowest: uploads
        .sort((a, b) => b.ms + b.wait - a.ms - a.wait)
        .slice(0, 8),
    },
    stages,
    passes,
    total,
    slowest: entries.sort((a, b) => b.ms - a.ms).slice(0, 20),
  };
}
