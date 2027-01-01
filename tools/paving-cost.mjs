import * as T from "three";
import { pairedDraws, pairedStats } from "./paired-gpu.mjs";

// Inject a single uniform in the study, never into the shipped program.
// Both images use the same camera, lighting, wet texture and geometry.
export function pavingStudy(view) {
  const enabled = new T.Uniform(true);
  const materials = new Set();
  for (const sector of view.world.sectors.values())
    sector.traverse((m) => {
      if (
        !m.userData.streetBatch ||
        !m.material.customProgramCacheKey().endsWith("rain") ||
        materials.has(m.material)
      )
        return;
      const compile = m.material.onBeforeCompile;
      m.material.onBeforeCompile = function (shader, gl) {
        compile.call(this, shader, gl);
        const flag = "if(gcSlabSheen>0.";
        if (!shader.fragmentShader.includes(flag))
          throw Error("Falta el reflejo del pavimento");
        shader.uniforms.studyPavers = enabled;
        shader.fragmentShader =
          "uniform bool studyPavers;\n" +
          shader.fragmentShader.replace(
            flag,
            "if(studyPavers && gcSlabSheen>0.",
          );
      };
      materials.add(m.material);
    });
  return async () => {
    const { renderer, scene, cam, world } = view;
    const gl = renderer.getContext();
    const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    if (!timer || !world.reflection || !materials.size)
      throw Error("Se requiere lluvia y temporizador de GPU");
    const w = 1920,
      h = 1080;
    const target = new T.WebGLRenderTarget(w, h);
    const old = renderer.getRenderTarget(),
      shadow = renderer.shadowMap.autoUpdate;
    const wet = world.reflection.film,
      depth = wet.value;
    function draw(on) {
      enabled.value = on;
      renderer.setRenderTarget(target);
      renderer.render(scene, cam);
    }
    function image(on) {
      draw(on);
      const data = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, data);
      return data;
    }
    function diff(a, b) {
      let changed = 0,
        above = 0,
        max = 0;
      const bands = [0, 0, 0, 0]; // screen top to bottom
      for (let i = 0; i < a.length; i += 4) {
        let e = 0;
        for (let j = i; j < i + 3; j++) e = Math.max(e, Math.abs(a[j] - b[j]));
        if (!e) continue;
        changed++;
        max = Math.max(max, e);
        if (e > 2) {
          above++;
          bands[3 - Math.floor(i / (w * h))]++;
        }
      }
      return { changed, above, max, bands };
    }
    try {
      renderer.shadowMap.autoUpdate = false;
      const damp = diff(image(false), image(true));
      wet.value = 0;
      const empty = diff(image(false), image(true));
      wet.value = depth;
      const gpu = pairedStats(await pairedDraws(gl, timer, draw));
      return { materials: materials.size, depth, w, h, damp, empty, gpu };
    } finally {
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate = shadow;
      enabled.value = true;
      wet.value = depth;
      target.dispose();
    }
  };
}
