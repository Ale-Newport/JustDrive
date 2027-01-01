import { ShaderChunk } from "three";

// The reference page changes only the fallback of mapped spotlights.
// Restore the stock expression before the first WebGL program is linked.
export function fullProjector() {
  const src = ShaderChunk.lights_fragment_begin;
  const old = src.replace(
    "inSpotLightMap ? directLight.color * spotColor.rgb : vec3( 0.0 );",
    "inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;",
  );
  if (src === old) throw Error("Falta el recorte de los proyectores");
  ShaderChunk.lights_fragment_begin = old;
}

// A small patch of asphalt in the oblique hood camera, clear of the
// parking stripes. Also measure the lit area beyond it to guard against
// fixing the near strip by turning off the headlights.
export function beamEdge(view, car, actors) {
  const gl = view.renderer.getContext(),
    w = gl.drawingBufferWidth,
    h = gl.drawingBufferHeight;
  const image = (lights) => {
    view.render(car, actors, 1.4, lights);
    const a = new Uint8Array(4 * w * h);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
    return a;
  };
  const dark = image(false),
    on = image(true);
  let bright = 0,
    before = 0,
    peak = 0,
    lit = 0,
    strip = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = 4 * (y * w + x);
      if (
        x >= Math.floor(0.32 * w) &&
        x < 0.43 * w &&
        y >= Math.floor(0.05 * h) &&
        y < 0.21 * h
      ) {
        strip++;
        if (on[k] > 212 && on[k + 1] > 198) bright++;
        if (dark[k] > 212 && dark[k + 1] > 198) before++;
        peak = Math.max(peak, on[k] - dark[k]);
      }
      if (y > 0.25 * h && y < 0.71 * h && on[k] > dark[k] + 12) lit++;
    }
  return { w, h, strip, bright, before, peak, lit };
}
