import type { Material, WebGLRenderer } from "three";

// The main HDR buffer has multiple samples, but the same material can
// also appear in a single-sample mirror, probe or wet-road reflection.
// Read the context attribute once, never ask the GPU inside a draw loop.
const screen = new WeakMap<WebGLRenderer, boolean>();
export function distanceCoverage(material: Material) {
  const multiple = { value: false };
  material.alphaToCoverage = true;
  material.onBeforeRender = (renderer) => {
    const target = renderer.getRenderTarget();
    if (target) multiple.value = target.samples > 1;
    else {
      let aa = screen.get(renderer);
      if (aa === undefined) {
        aa = renderer.getContextAttributes().antialias === true;
        screen.set(renderer, aa);
      }
      multiple.value = aa;
    }
  };
  return multiple;
}

// Write partial sample coverage only to multisampled targets. On a
// single-sample target fall back to a binary depth decision, retaining
// the full opacity of surviving fragments (including in a reflection).
export const distanceShader = `
  uniform bool gcMultisample;
  float gcCoverage(float fraction) {
    if(fraction<=0.)discard;
    if(fraction>=1.)return 1.;
    if(gcMultisample)return fraction;
    vec3 a=fract(vec3(floor(gl_FragCoord.xy).xyx)*.1031);
    a+=dot(a,a.yzx+33.33);
    if(fraction<=fract((a.x+a.y)*a.z))discard;
    return 1.;
  }
`;
