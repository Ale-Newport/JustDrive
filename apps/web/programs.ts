import * as T from "three";

// Linking a shader doesn't populate the driver's render pipelines. The
// mirror target and the HDR scene have different attachment formats.
// Let one real batch per layout reach both on the first cockpit draw,
// even if its bounds miss the narrow rear frustum at spawn. Use the
// smallest batch available. Clipping, layers and depth tests stay active.
export function prepareStreetViews(root: T.Object3D, draw: () => void) {
  const layouts = new Map<string, T.Mesh>();
  const size = (g: T.BufferGeometry) =>
    g.index?.count ?? g.getAttribute("position").count;
  root.traverseVisible((m) => {
    if (!(m instanceof T.Mesh) || !m.userData.streetBatch) return;
    const g = m.geometry;
    const key = [
      m.material.customProgramCacheKey(),
      m.layers.mask,
      ...Object.keys(g.attributes).sort(),
    ].join("|");
    const old = layouts.get(key);
    if (
      !old ||
      (!m.frustumCulled && old.frustumCulled) ||
      (m.frustumCulled === old.frustumCulled && size(g) < size(old.geometry))
    )
      layouts.set(key, m);
  });
  const changed = [...layouts.values()].filter((m) => m.frustumCulled);
  try {
    for (const mesh of changed) mesh.frustumCulled = false;
    draw();
  } finally {
    for (const mesh of changed) mesh.frustumCulled = true;
  }
}

// The first draw of a material waits for its program, and one after another
// they stop the game for many seconds the first time. Ask the driver for all
// of them at once, wait without blocking and draw afterwards.
export function requestPrograms(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  // The mirrors and the HDR image do not use the same variants as the screen.
  targets: readonly (T.WebGLRenderTarget | null)[],
) {
  const target = renderer.getRenderTarget(),
    face = renderer.getActiveCubeFace(),
    mip = renderer.getActiveMipmapLevel();
  try {
    for (const to of targets) {
      renderer.setRenderTarget(to);
      renderer.compile(scene, camera);
    }
  } finally {
    renderer.setRenderTarget(target, face, mip);
  }
}

// Three.js has it, but its types do not.
type Program = { isReady?: () => boolean };
export async function programsReady(
  programs: () => readonly unknown[],
  progress: (fraction: number) => void,
  pause = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms)),
  // A program that never answers is left for the first draw.
  limit = 12000,
) {
  for (let k = 0; k < limit; k++) {
    const all = programs(),
      left = all.filter((p) => (p as Program).isReady?.() === false).length;
    progress(all.length ? 1 - left / all.length : 1);
    if (!left) return true;
    await pause(16);
  }
  return false;
}
