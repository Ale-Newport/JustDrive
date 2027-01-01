import * as T from "three";
import { pairedDraws, pairedStats } from "./paired-gpu.mjs";

// A fixed scene and identical shadow maps. Compare every texel sent to
// the puddles, then the main view using its corresponding reflection.
export async function compareSpans(view) {
  const { world, renderer, scene, cam } = view;
  const gl = renderer.getContext();
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!timer) throw Error("Falta temporizador de GPU");
  const wet = world.reflection;
  if (!wet || !view.horizon)
    throw Error("La prueba de reflejos requiere lluvia y calidad Alta");
  const mall = world.shops?.children.find((o) => o.userData.streetBatch);
  const meshes = [view.horizon.mesh, ...(mall ? [mall] : [])];
  const full = mall?.geometry.index
    ? mall.geometry.toNonIndexed()
    : mall?.geometry;
  const states = meshes.map((mesh) => ({
    mesh,
    geometry: mesh.geometry,
    draw: mesh.onBeforeRender,
  }));
  const old = renderer.getRenderTarget(),
    shadows = renderer.shadowMap.autoUpdate,
    cabin = view.cabin.visible;
  const main = new T.WebGLRenderTarget(1920, 1080);
  function setup(reduced) {
    for (const s of states) {
      s.mesh.onBeforeRender = reduced
        ? s.draw
        : T.Object3D.prototype.onBeforeRender;
      s.mesh.geometry = !reduced && s.mesh === mall ? full : s.geometry;
    }
  }
  const read = (target) => {
    const data = new Uint8Array(target.width * target.height * 4);
    renderer.readRenderTargetPixels(
      target,
      0,
      0,
      target.width,
      target.height,
      data,
    );
    return data;
  };
  const compare = (target, before, after) => {
    let pixels = 0,
      above = 0,
      max = 0;
    for (let i = 0; i < before.length; i += 4) {
      let delta = 0;
      for (let k = i; k < i + 4; k++)
        delta = Math.max(delta, Math.abs(before[k] - after[k]));
      if (delta) pixels++;
      if (delta > 2) above++;
      max = Math.max(max, delta);
    }
    return { w: target.width, h: target.height, pixels, above, max };
  };
  const draw = (reduced) => {
    setup(reduced);
    renderer.setRenderTarget(wet.target);
    renderer.render(scene, wet.view);
  };
  const sample = (reduced) => {
    view.rows?.preview(-view.root.position.x, -view.root.position.z);
    view.cabin.visible = false;
    draw(reduced);
    const reflection = read(wet.target);
    view.rows?.finishPreview();
    view.cabin.visible = cabin;
    renderer.setRenderTarget(main);
    renderer.render(scene, cam);
    return { reflection, front: read(main) };
  };
  try {
    renderer.shadowMap.autoUpdate = false;
    const control = sample(false),
      current = sample(true);
    const reflection = compare(
      wet.target,
      control.reflection,
      current.reflection,
    );
    const front = compare(main, control.front, current.front);
    view.rows?.preview(-view.root.position.x, -view.root.position.z);
    view.cabin.visible = false;
    const gpu = pairedStats(await pairedDraws(gl, timer, draw));
    const bytes = (g) =>
      Object.values(g.attributes).reduce(
        (n, a) => n + a.array.byteLength,
        g.index?.array.byteLength ?? 0,
      );
    return {
      front,
      reflection,
      gpu,
      ...(mall
        ? { originalBytes: bytes(full), packedBytes: bytes(states[1].geometry) }
        : {}),
    };
  } finally {
    view.cabin.visible = cabin;
    view.rows?.finishPreview();
    setup(true);
    if (full && full !== mall.geometry) full.dispose();
    renderer.setRenderTarget(old);
    renderer.shadowMap.autoUpdate = shadows;
    main.dispose();
  }
}
