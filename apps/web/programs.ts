import type * as T from "three";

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
