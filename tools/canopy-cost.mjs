// Rejoin the opaque leaf groups in the same scene. Only change the
// grouping of submissions. Keep all other material and camera state fixed.
import * as T from "three";
import { streetBounds } from "../apps/web/street-bounds.ts";
import { pairedDraws, pairedStats } from "./paired-gpu.mjs";
export async function compareCanopies(view) {
  const renderer = view.renderer,
    gl = renderer.getContext();
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!timer) throw Error("Falta temporizador de GPU");
  const groups = new Map();
  view.world.root.traverse((o) => {
    if (!o.geometry?.getAttribute("gcCrown")) return;
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(o);
  });
  const pairs = [];
  let instances = 0;
  for (const [material, parts] of groups) {
    if (parts.length < 2) continue;
    const first = parts[0],
      n = parts.reduce((a, p) => a + p.count, 0);
    const g = new T.BufferGeometry();
    for (const k of ["position", "normal", "uv"])
      g.setAttribute(k, first.geometry.getAttribute(k));
    g.setIndex(first.geometry.index);
    g.setDrawRange(0, first.geometry.drawRange.count);
    const sites = new Float32Array(n * 4);
    const whole = new T.InstancedMesh(g, material, n);
    whole.instanceColor = new T.InstancedBufferAttribute(
      new Float32Array(n * 3),
      3,
    );
    let at = 0;
    for (const part of parts) {
      whole.instanceMatrix.array.set(part.instanceMatrix.array, at * 16);
      whole.instanceColor.array.set(part.instanceColor.array, at * 3);
      sites.set(part.geometry.getAttribute("gcCrown").array, at * 4);
      at += part.count;
    }
    instances += n;
    g.setAttribute("gcCrown", new T.InstancedBufferAttribute(sites, 4));
    whole.layers.mask = first.layers.mask;
    whole.receiveShadow = first.receiveShadow;
    whole.matrixWorld.copy(first.matrixWorld);
    streetBounds(whole, 1.5);
    first.parent.add(whole);
    pairs.push({ whole, parts });
  }
  if (!pairs.length) throw Error("Faltan sectores con copas divididas");
  // Submit only the main view. The mirror, reflection and shadow maps
  // have already been drawn by the game. Use them for both variants.
  const old = renderer.getRenderTarget(),
    update = renderer.shadowMap.autoUpdate;
  const w = 1920,
    h = 1080,
    target = new T.WebGLRenderTarget(w, h);
  renderer.setRenderTarget(target);
  renderer.shadowMap.autoUpdate = false;
  const draw = (split) => {
    for (const { whole, parts } of pairs) {
      whole.visible = !split;
      for (const p of parts) p.visible = split;
    }
    renderer.render(view.scene, view.cam);
  };
  const read = () => {
    const pixels = new Uint8Array(4 * w * h);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    return pixels;
  };
  try {
    draw(false);
    const before = read();
    draw(true);
    const after = read();
    let changed = 0,
      above = 0,
      max = 0;
    for (let i = 0; i < before.length; i += 4) {
      let d = 0;
      for (let j = i; j < i + 4; j++)
        d = Math.max(d, Math.abs(before[j] - after[j]));
      if (d) changed++;
      if (d > 8) above++;
      max = Math.max(max, d);
    }
    const samples = await pairedDraws(gl, timer, draw);
    return {
      w,
      h,
      sectors: pairs.length,
      instances,
      changed,
      above,
      max,
      gpu: pairedStats(samples),
    };
  } finally {
    renderer.shadowMap.autoUpdate = update;
    renderer.setRenderTarget(old);
    target.dispose();
    for (const { whole, parts } of pairs) {
      whole.removeFromParent();
      whole.dispose();
      for (const p of parts) p.visible = true;
    }
  }
}
