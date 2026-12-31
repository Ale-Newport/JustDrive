import { ShaderChunk, LinearFilter, DataUtils } from "three";
import { skipDarkSpots } from "../apps/web/spotlight.ts";
import { pairedDraws, pairedStats } from "./paired-gpu.mjs";

export async function beamCost({ renderer, lighting, scene, cam }, mode) {
  const target = lighting?.image,
    gl = renderer.getContext();
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!timer || target?.width !== 1920 || target.height !== 1080)
    throw Error("Falta HDR a 1080p o el temporizador");
  const activeSource = ShaderChunk.lights_fragment_begin;
  const previous = activeSource
    .replace("if (any(notEqual(spotLight.color, vec3(0.0)))) {\n\t\t", "")
    .replace(
      /(if \(directLight.visible\) \{RE_Direct\( directLight,[^;\n]+\);\})\n\t\t\}/,
      "$1",
    );
  if (previous === activeSource || skipDarkSpots(previous) !== activeSource)
    throw Error("No se pudo reconstruir el control de los focos");
  const next = mode === "identity" ? activeSource : previous;
  const list = [],
    controls = new Map();
  let projected = 0,
    active = 0,
    spots = 0,
    linked = 0;
  function replace(m, profiles, source, tag) {
    if (!(
      m.isMeshStandardMaterial ||
      m.isMeshLambertMaterial ||
      m.isMeshPhongMaterial
    ))
      return m;
    if (profiles.has(m)) return profiles.get(m);
    // Keep the material id, textures and flags for exactly the same draw
    // order. The new object has its own program and disposal listeners.
    const copy = Object.create(m);
    copy._listeners = undefined;
    copy.customProgramCacheKey = () =>
      m.customProgramCacheKey() + "-study-" + tag;
    copy.onBeforeCompile = (p, r) => {
      m.onBeforeCompile(p, r);
      if (!p.fragmentShader.includes("#include <lights_fragment_begin>"))
        return;
      p.fragmentShader = p.fragmentShader.replace(
        "#include <lights_fragment_begin>",
        source,
      );
      linked++;
    };
    profiles.set(m, copy);
    return copy;
  }
  // Build two equivalent wrappers so neither branch has a cheaper
  // material lookup. Keep both sets alive across all measured pairs.
  const current = new Map();
  const baseline = (m) => replace(m, controls, next, "previous");
  const candidate = (m) => replace(m, current, activeSource, "current");
  scene.traverseVisible((o) => {
    if (o.isSpotLight) {
      spots++;
      if (o.intensity) active++;
      if (o.map) {
        projected++;
        if (
          o.map.generateMipmaps ||
          o.map.magFilter !== LinearFilter ||
          o.map.minFilter !== LinearFilter
        )
          throw Error("Filtro del proyector");
      }
    }
    if (!o.isMesh) return;
    const m = o.material;
    const c = Array.isArray(m) ? m.map(baseline) : baseline(m);
    if (c !== m)
      list.push([o, m, c, Array.isArray(m) ? m.map(candidate) : candidate(m)]);
  });
  const last = renderer.getRenderTarget(),
    auto = renderer.shadowMap.autoUpdate;
  const draw = (current) => {
    for (const [o, , c, a] of list) o.material = current ? a : c;
    renderer.render(scene, cam);
  };
  const shot = (current) => {
    draw(current);
    const pixels = new Uint16Array(target.width * target.height * 4);
    renderer.readRenderTargetPixels(
      target,
      0,
      0,
      target.width,
      target.height,
      pixels,
    );
    return { calls: renderer.info.render.calls, pixels };
  };
  try {
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    for (let i = 0; i < 6; i++) draw(i % 2 === 0);
    const a = shot(true),
      b = shot(false),
      c = shot(false),
      d = shot(true);
    let changed = 0,
      unstable = 0,
      fixed = 0,
      delta = 0,
      peak = 0;
    for (let i = 0; i < a.pixels.length; i += 4) {
      let ab = false,
        ad = false,
        bc = false;
      for (let j = i; j < i + 4; j++) {
        if (a.pixels[j] !== b.pixels[j]) ab = true;
        if (a.pixels[j] !== d.pixels[j]) ad = true;
        if (b.pixels[j] !== c.pixels[j]) bc = true;
      }
      if (ab) changed++;
      if (ad || bc) unstable++;
      else if (ab) {
        fixed++;
        for (let j = i; j < i + 4; j++) {
          delta = Math.max(
            delta,
            Math.abs(
              DataUtils.fromHalfFloat(a.pixels[j]) -
                DataUtils.fromHalfFloat(b.pixels[j]),
            ),
          );
          peak = Math.max(peak, Math.abs(a.pixels[j] - b.pixels[j]));
        }
      }
    }
    const stats = {
      mode,
      spots,
      active,
      projected,
      linked,
      calls: [a.calls, b.calls],
      changed,
      unstable,
      fixed,
      delta,
      peak,
    };
    if (!linked || !projected || a.calls !== b.calls)
      throw Error(JSON.stringify(stats));
    return { ...stats, ...pairedStats(await pairedDraws(gl, timer, draw)) };
  } finally {
    for (const [o, m] of list) o.material = m;
    for (const c of current.values()) c.dispose();
    for (const c of controls.values()) c.dispose();
    renderer.setRenderTarget(last);
    renderer.shadowMap.autoUpdate = auto;
  }
}
