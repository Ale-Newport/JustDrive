// Compare render costs in a temporary Electron build. The shipped entry
// point does not export the scene or contain the measurement hooks.
import { build } from "vite";
import {
  copyFileSync,
  mkdtempSync,
  readdirSync,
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
      "document.fonts.ready.then(() => map.draw());",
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
  ],
};
export async function studyBuild(profile = "scene") {
  const app = mkdtempSync(resolve(".cache/study-"));
  const outDir = resolve(app, "dist");
  const markers =
    profile === "menu"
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
  const done = [];
  await build({
    base: "./",
    configFile: false,
    publicDir: false,
    logLevel: "error",
    build: { outDir, emptyOutDir: false },
    plugins: [
      {
        name: "measure-scene",
        enforce: "pre",
        transform(source, id) {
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
