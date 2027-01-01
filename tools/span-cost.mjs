import * as T from "three";
import { pairedDraws, pairedStats } from "./paired-gpu.mjs";

// A fixed scene and identical shadow maps. Compare every texel sent to
// the puddles, then the main view using its corresponding reflection.
export async function compareSpans(
  view,
  sectors = false,
  previous = false,
  tree,
) {
  const { world, renderer, scene, cam } = view;
  const gl = renderer.getContext();
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!timer && tree !== "pixels") throw Error("Falta temporizador de GPU");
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
  if (tree) {
    const { triangleSpan } = await import("/apps/web/draw-span.ts");
    for (const s of states) {
      const { mesh, geometry } = s;
      const ref = new T.Mesh(geometry, mesh.material);
      ref.matrixWorld.copy(mesh.matrixWorld);
      ref.userData.sectorSpan = true;
      ref.userData.streetFade = mesh.userData.streetFade;
      triangleSpan(ref, ref.userData.streetFade ? 64 : 128, false);
      s.ref = ref;
    }
  } else if (previous) {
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
  const submitted = {};
  const submit = renderer.renderBufferDirect;
  const sample = (reduced, measure = false) => {
    if (tree && measure) {
      const counter = (submitted[reduced ? "after" : "before"] =
        Object.fromEntries(
          ["front", "mirror", "reflection"].map((k) => [
            k,
            { calls: 0, triangles: 0 },
          ]),
        ));
      renderer.renderBufferDirect = function (camera, ...args) {
        const { triangles, calls } = renderer.info.render;
        submit.call(renderer, camera, ...args);
        const row =
          counter[
            camera === view.rear
              ? "mirror"
              : camera === cam
                ? "front"
                : "reflection"
          ];
        row.calls += renderer.info.render.calls - calls;
        row.triangles += renderer.info.render.triangles - triangles;
      };
    }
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
    renderer.renderBufferDirect = submit;
    return { reflection, front: read(main), mirror };
  };
  try {
    renderer.shadowMap.autoUpdate = false;
    const control = sample(false, true),
      current = sample(true, true),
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
    const gpu =
      tree === "pixels"
        ? undefined
        : pairedStats(await pairedDraws(gl, timer, draw));
    let mainGpu, rearGpu;
    if (rear && tree !== "pixels") {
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
      ...(tree ? { submitted } : {}),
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
    renderer.renderBufferDirect = submit;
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
