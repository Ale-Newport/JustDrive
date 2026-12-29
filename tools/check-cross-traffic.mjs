import * as T from "three";

// Compare the approaching vehicle's opaque silhouette with the pixels
// passing the same camera's depth test, without changing its materials.
export function checkCrossTraffic(view, slot) {
  const result = crossVisibility(view, view.actors[slot]);
  if (!result.seen) throw Error(JSON.stringify(result));
  return result;
}

// A fully obscured vehicle is a valid result for the driver's eye.
export function crossVisibility(view, actor) {
  const { scene, cam, renderer } = view;
  const w = renderer.domElement.width,
    h = renderer.domElement.height;
  const target = new T.WebGLRenderTarget(w, h);
  const old = renderer.getRenderTarget(),
    auto = renderer.autoClear,
    color = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha();
  const layer = new T.Scene(),
    ink = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
  const data = new Uint8Array(w * h * 4);
  actor.updateWorldMatrix(true, true);
  actor.traverseVisible((o) => {
    if (
      !o.isMesh ||
      o.material.transparent ||
      o.isInstancedMesh ||
      o.isSkinnedMesh
    )
      return;
    const mesh = new T.Mesh(o.geometry, ink);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(o.matrixWorld);
    layer.add(mesh);
  });
  const read = (clearDepth) => {
    renderer.clear(true, clearDepth, true);
    renderer.render(layer, cam);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, data);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] > 127) count++;
    return count;
  };
  const visible = actor.visible;
  if (!visible || !layer.children.length)
    throw Error("Falta el vehículo transversal");
  try {
    actor.visible = false;
    renderer.setRenderTarget(target);
    renderer.autoClear = true;
    renderer.render(scene, cam);
    renderer.setClearColor(0, 1);
    renderer.autoClear = false;
    const seen = read(false),
      total = read(true);
    if (!(total > 250 && seen <= total))
      throw Error(JSON.stringify({ total, seen }));
    return { seen, total, ratio: seen / total };
  } finally {
    actor.visible = visible;
    renderer.autoClear = auto;
    renderer.setClearColor(color, alpha);
    renderer.setRenderTarget(old);
    target.dispose();
    ink.dispose();
    renderer.render(scene, cam);
  }
}
