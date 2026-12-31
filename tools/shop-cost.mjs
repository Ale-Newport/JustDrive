import { pairedDraws, pairedOpaqueSort, pairedStats } from "./paired-gpu.mjs";
import { shopWindow } from "../apps/web/mall.ts";

// Called after the usual park-front scene setup. Keep the camera, lights,
// weather, mirrors, shadow maps and road reflection at the last frame.
// Draw the same main HDR view for both cases. Read back only before timing.
export async function shopCost(view, reference) {
  const identity = reference === "identity";
  const previous = identity
    ? { shopWindow }
    : await import(/* @vite-ignore */ "/" + reference + "/apps/web/mall.ts");
  if (!previous.shopWindow || (!identity && previous.shopWindow === shopWindow))
    throw Error("Falta un material de referencia distinto");
  const { renderer, scene, cam, lighting } = view;
  const mesh = view.world.shops?.children.find((m) =>
    m.geometry?.getAttribute("pane"),
  );
  const target = lighting?.image;
  if (!mesh || !target || target.width !== 1920 || target.height !== 1080)
    throw Error("Falta el centro comercial o la vista HDR a 1080p");
  const gl = renderer.getContext();
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!timer) throw Error("Falta temporizador de GPU");
  const current = mesh.material;
  if (current.transparent || current.transmission > 0 || !renderer.sortObjects)
    throw Error("Se esperaba vidrio opaco ordenado por material");
  const control = current.clone();
  control.customProgramCacheKey = () =>
    current.customProgramCacheKey() + "-reference";
  control.onBeforeCompile = (shader, renderer) => {
    current.onBeforeCompile(shader, renderer);
    if (shader.fragmentShader.split(shopWindow).length !== 2)
      throw Error("Falta el material de los escaparates");
    shader.fragmentShader = shader.fragmentShader.replace(
      shopWindow,
      () => previous.shopWindow,
    );
  };
  const last = renderer.getRenderTarget();
  const shadows = renderer.shadowMap.autoUpdate;
  const draw = (newMaterial) => {
    mesh.material = newMaterial ? current : control;
    renderer.render(scene, cam);
  };
  const read = (useNew) => {
    draw(useNew);
    const pixels = new Uint16Array(target.width * target.height * 4);
    renderer.readRenderTargetPixels(
      target,
      0,
      0,
      target.width,
      target.height,
      pixels,
    );
    return pixels;
  };
  try {
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    // On the identity run also reproduce the previous comparison with
    // different material ids and otherwise identical shaders.
    let originalOrder;
    if (identity) {
      draw(true);
      draw(false);
      const a = read(true),
        b = read(false);
      let changed = 0;
      for (let i = 0; i < a.length; i += 4)
        if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2])
          changed++;
      originalOrder = {
        changed,
        ...pairedStats(await pairedDraws(gl, timer, draw)),
      };
    }
    renderer.setOpaqueSort(pairedOpaqueSort(current, control));
    // Prepare both programs and let Three settle its texture and
    // lighting state before comparing copies of the same view.
    draw(true);
    draw(false);
    const a = read(true),
      b = read(false),
      c = read(true);
    const differences = [];
    let changed = 0,
      unstable = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2])
        changed++;
      if (a[i] !== c[i] || a[i + 1] !== c[i + 1] || a[i + 2] !== c[i + 2]) {
        if (unstable < 4)
          differences.push({
            x: (i / 4) % target.width,
            y: target.height - 1 - Math.floor(i / 4 / target.width),
            before: [...a.slice(i, i + 3)],
            after: [...c.slice(i, i + 3)],
          });
        unstable++;
      }
    }
    if ((identity ? changed !== 0 : !changed) || unstable)
      throw Error(JSON.stringify({ changed, unstable, differences }));
    const samples = await pairedDraws(gl, timer, draw);
    return {
      identity,
      originalOrder,
      changed,
      unstable,
      ...pairedStats(samples),
      samples,
    };
  } finally {
    renderer.setOpaqueSort(null);
    mesh.material = current;
    renderer.shadowMap.autoUpdate = shadows;
    renderer.setRenderTarget(last);
    control.dispose();
  }
}
