import { BackSide, DoubleSide, FrontSide } from "three";
import { pairedDraws, pairedStats } from "./paired-gpu.mjs";

// Freeze the main HDR camera and auxiliary views. Reconstruct the original
// two-pass material on the first leaf, keeping the same transparent sort key.
export async function glassCost({ renderer, lighting, scene, cam }) {
  const target = lighting?.image;
  const gl = renderer.getContext();
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!timer || target?.width !== 1920 || target.height !== 1080)
    throw Error("Faltan temporizador y vista HDR a 1080p");
  const panes = [];
  const controls = new Map();
  scene.traverseVisible((back) => {
    const m = back.material;
    if (
      !m?.transparent ||
      m.side !== BackSide ||
      !(m.name === "glazing" || back.name === "Pistas · Siete Palmas")
    )
      return;
    const siblings = back.parent.children;
    const front = siblings[siblings.indexOf(back) + 1];
    if (
      front?.geometry !== back.geometry ||
      front.material.side !== FrontSide ||
      !front.visible ||
      front.id !== back.id + 1
    )
      throw Error("Pareja de lunas incompleta");
    if (!controls.has(m)) {
      const both = m.clone();
      both.side = DoubleSide;
      both.onBeforeCompile = m.onBeforeCompile;
      both.customProgramCacheKey = m.customProgramCacheKey;
      controls.set(m, both);
    }
    panes.push({ back, front, m, both: controls.get(m) });
  });
  const switchFaces = (separate) => {
    for (const { back, front, m, both } of panes) {
      back.material = separate ? m : both;
      front.visible = separate;
    }
  };
  const last = renderer.getRenderTarget();
  const shadows = renderer.shadowMap.autoUpdate;
  const draw = (separate) => {
    switchFaces(separate);
    renderer.render(scene, cam);
  };
  const materials = new Set(
    panes.flatMap((p) => [p.m, p.front.material, p.both]),
  );
  const versions = () =>
    Array.from(materials).reduce((s, m) => s + m.version, 0);
  const read = (separate) => {
    const start = versions();
    draw(separate);
    const pixels = new Uint16Array(target.width * target.height * 4);
    renderer.readRenderTargetPixels(
      target,
      0,
      0,
      target.width,
      target.height,
      pixels,
    );
    return {
      pixels,
      versions: versions() - start,
      calls: renderer.info.render.calls,
    };
  };
  const diff = (a, b) => {
    let changes = 0;
    for (let i = 0; i < a.length; i += 4)
      if (
        a[i] !== b[i] ||
        a[i + 1] !== b[i + 1] ||
        a[i + 2] !== b[i + 2] ||
        a[i + 3] !== b[i + 3]
      )
        changes++;
    return changes;
  };
  try {
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    // Warm up both variants including MSAA resolve and readback.
    for (let i = 0; i < 6; i++) {
      draw(i % 2 === 0);
      renderer.readRenderTargetPixels(target, 0, 0, 1, 1, new Uint16Array(4));
    }
    const a = read(true),
      b = read(false),
      c = read(true),
      d = read(false);
    const changed = diff(a.pixels, b.pixels);
    const unstable = diff(a.pixels, c.pixels) + diff(b.pixels, d.pixels);
    // MSAA coverage can fluctuate even on two reads with the same
    // material. Keep the whole-frame counts and also isolate the two
    // glass passes with the same camera, lights and frozen reflection.
    const direct = renderer.renderBufferDirect;
    let glassChanged, glassUnstable, glassCalls;
    try {
      renderer.renderBufferDirect = function (
        camera,
        scene,
        geometry,
        mat,
        object,
        group,
      ) {
        if (materials.has(mat))
          direct.call(this, camera, scene, geometry, mat, object, group);
      };
      const a0 = read(true),
        b0 = read(false),
        c0 = read(true),
        d0 = read(false);
      glassChanged = diff(a0.pixels, b0.pixels);
      glassUnstable = diff(a0.pixels, c0.pixels) + diff(b0.pixels, d0.pixels);
      glassCalls = a0.calls;
      if (!glassCalls || glassCalls !== b0.calls)
        throw Error("Faltan pasadas de las lunas");
    } finally {
      renderer.renderBufferDirect = direct;
    }
    if (
      !b.versions ||
      a.versions ||
      a.calls !== b.calls ||
      glassChanged ||
      glassUnstable ||
      (changed && !unstable)
    )
      throw Error(
        JSON.stringify({
          changed,
          unstable,
          glassChanged,
          glassUnstable,
          glassCalls,
          calls: [a.calls, b.calls],
          versions: [a.versions, b.versions],
        }),
      );
    return {
      changed,
      unstable,
      glassChanged,
      glassUnstable,
      glassCalls,
      calls: a.calls,
      versions: [b.versions, a.versions],
      ...pairedStats(await pairedDraws(gl, timer, draw)),
    };
  } finally {
    switchFaces(true);
    renderer.shadowMap.autoUpdate = shadows;
    renderer.setRenderTarget(last);
    for (const material of controls.values()) material.dispose();
  }
}
