import * as T from "three";
import { pairedDraws, pairedStats } from "./paired-gpu.mjs";

// A fixed scene and identical shadow maps. Compare every texel sent to
// the puddles, then the main view using its corresponding reflection.
export async function compareSpans(view, sectors = false, previous = false) {
  const { world, renderer, scene, cam } = view;
  const gl = renderer.getContext();
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!timer) throw Error("Falta temporizador de GPU");
  const wet = world.reflection;
  if (!wet || !view.horizon)
    throw Error("La prueba de reflejos requiere lluvia y calidad Alta");
  const mall = sectors
    ? undefined
    : world.shops?.children.find((o) => o.userData.streetBatch);
  const meshes = sectors ? [] : [view.horizon.mesh, ...(mall ? [mall] : [])];
  if (sectors) {
    for (const root of world.sectors.values())
      root.traverse((o) => {
        if (o.userData.sectorSpan) meshes.push(o);
      });
    for (const root of [world.park, world.venues])
      root?.traverse((o) => {
        if (o.userData.sectorSpan) meshes.push(o);
      });
    if (!meshes.length) throw Error("Sin bloques de prueba");
  }
  const full = mall?.geometry.index
    ? mall.geometry.toNonIndexed()
    : mall?.geometry;
  const states = meshes.map((mesh) => ({
    mesh,
    geometry: mesh.geometry,
    draw: mesh.onBeforeRender,
    finish: mesh.onAfterRender,
  }));
  // Restore the original 128-triangle clipping on unsplit sectors for the
  // control. Keep the same object ids, transforms, materials and depth ties.
  if (previous) {
    const { sectorSpan } = await import("/apps/web/draw-span.ts");
    for (const s of states) {
      const { mesh, geometry } = s;
      const ref = new T.Mesh(geometry, mesh.material);
      ref.matrixWorld.copy(mesh.matrixWorld);
      if (
        mesh.userData.streetBatch &&
        mesh !== world.park &&
        mesh !== world.venues
      ) {
        ref.userData.streetBatch = true;
        sectorSpan(ref);
      }
      s.ref = ref;
    }
  }
  const old = renderer.getRenderTarget(),
    shadows = renderer.shadowMap.autoUpdate,
    cabin = view.cabin.visible;
  const main = new T.WebGLRenderTarget(1920, 1080);
  const rear = sectors
    ? new T.WebGLRenderTarget(view.mirror.width, view.mirror.height)
    : null;
  function setup(reduced) {
    for (const s of states) {
      if (s.ref) {
        s.mesh.onBeforeRender = reduced ? s.draw : s.ref.onBeforeRender;
        s.mesh.onAfterRender = reduced ? s.finish : s.ref.onAfterRender;
        continue;
      }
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
    let mirror;
    if (rear) {
      renderer.setRenderTarget(rear);
      renderer.render(scene, view.rear);
      mirror = read(rear);
    }
    view.rows?.finishPreview();
    view.cabin.visible = cabin;
    renderer.setRenderTarget(main);
    renderer.render(scene, cam);
    return { reflection, front: read(main), mirror };
  };
  try {
    renderer.shadowMap.autoUpdate = false;
    const control = sample(false),
      current = sample(true),
      repeated = sectors ? sample(true) : undefined,
      replicate = sectors ? sample(false) : undefined;
    // Keep the unfiltered readbacks as well as a strict count where
    // both identical draws agree and the two versions disagree.
    const stable = (key) => {
      const a = control[key],
        b = current[key],
        x = replicate[key],
        y = repeated[key];
      let changed = 0,
        varying = 0;
      for (let i = 0; i < a.length; i += 4) {
        let different = false,
          jitter = false;
        for (let j = i; j < i + 4; j++) {
          different ||= a[j] !== b[j];
          jitter ||= a[j] !== x[j] || b[j] !== y[j];
        }
        if (jitter) varying++;
        else if (different) changed++;
      }
      return { changed, varying };
    };
    const checks = (a, b) => ({
      front: compare(main, a.front, b.front),
      reflection: compare(wet.target, a.reflection, b.reflection),
      mirror: compare(rear, a.mirror, b.mirror),
    });
    const reflection = compare(
      wet.target,
      control.reflection,
      current.reflection,
    );
    const front = compare(main, control.front, current.front);
    view.rows?.preview(-view.root.position.x, -view.root.position.z);
    view.cabin.visible = false;
    const gpu = pairedStats(await pairedDraws(gl, timer, draw));
    let mainGpu, rearGpu;
    if (rear) {
      const sampleCamera = async (target, eye) =>
        pairedStats(
          await pairedDraws(gl, timer, (reduced) => {
            setup(reduced);
            renderer.setRenderTarget(target);
            renderer.render(scene, eye);
          }),
        );
      rearGpu = await sampleCamera(rear, view.rear);
      view.rows?.finishPreview();
      view.cabin.visible = cabin;
      mainGpu = await sampleCamera(main, cam);
    }
    const bytes = (g) =>
      Object.values(g.attributes).reduce(
        (n, a) => n + a.array.byteLength,
        g.index?.array.byteLength ?? 0,
      );
    return {
      front,
      reflection,
      gpu,
      ...(sectors
        ? {
            stable: {
              front: stable("front"),
              mirror: stable("mirror"),
              reflection: stable("reflection"),
            },
            checks: {
              control: checks(control, replicate),
              candidate: checks(current, repeated),
              second: checks(replicate, repeated),
            },
            mainGpu,
            rearGpu,
            blocks: meshes.length,
            mirror: compare(rear, control.mirror, current.mirror),
          }
        : {}),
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
    rear?.dispose();
    main.dispose();
  }
}
