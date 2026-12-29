import * as T from "three";
import { doorPanes } from "../apps/web/door-glass.ts";

// Wet and dry passes reuse the very same frame. Use a separate depth
// buffer to measure the visible door panes without the cabin trim.
export function checkDoorRain(view) {
  const { renderer, cam, scene, glass, lighting } = view;
  const canvas = renderer.domElement;
  const { width: w, height: h } = canvas;
  const film = glass.material.uniforms.doorSoak.value;
  const saved = film.clone();
  const ctx = new OffscreenCanvas(w, h).getContext("2d", {
    willReadFrequently: true,
  });
  const read = () => {
    if (lighting)
      lighting.render(
        renderer,
        scene,
        cam,
        view.sky.material.uniforms.solar.value,
        view.glare,
        view.headlights,
        view.night?.street,
      );
    else renderer.render(scene, cam);
    ctx.drawImage(canvas, 0, 0);
    return ctx.getImageData(0, 0, w, h).data;
  };
  const target = new T.WebGLRenderTarget(w, h);
  const layer = new T.Scene();
  const pane = new T.Mesh(
    doorPanes(),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  );
  layer.add(pane);
  const old = renderer.getRenderTarget(),
    auto = renderer.autoClear,
    color = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha();
  const shadow = renderer.shadowMap.autoUpdate;
  try {
    renderer.shadowMap.autoUpdate = false;
    film.set(0, 0);
    const dry = read();
    film.copy(saved);
    const wet = read();
    pane.matrixAutoUpdate = false;
    pane.matrix.copy(glass.matrixWorld);
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
    renderer.autoClear = false;
    renderer.setClearColor(0, 1);
    renderer.clear(true, false, false);
    renderer.render(layer, cam);
    const data = new Uint8Array(4 * w * h);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, data);
    let inside = 0,
      drops = 0,
      outside = 0,
      total = 0;
    for (let j = 0; j < w * h; j++) {
      const i = 4 * ((h - 1 - Math.floor(j / w)) * w + (j % w));
      const delta = Math.abs(dry[i + 1] - wet[i + 1]);
      if (data[4 * j] > 127) {
        inside++;
        if (delta >= 3) drops++;
        total += delta;
      } else if (delta >= 3) outside++;
    }
    return { inside, drops, outside, mean: total / inside };
  } finally {
    film.copy(saved);
    renderer.setRenderTarget(old);
    renderer.autoClear = auto;
    renderer.setClearColor(color, alpha);
    renderer.shadowMap.autoUpdate = shadow;
    pane.geometry.dispose();
    pane.material.dispose();
    target.dispose();
  }
}
