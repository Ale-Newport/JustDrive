import type { WebGLRenderer } from "three";
import { REVISION } from "three";

// Three r188 walks the entire light array every time a linked program
// is reselected, even between two objects in the same camera pass.
// Keep its per-field cache, but visit that cache once per light block,
// program and render. Unlike the sampler units, the vectors and scalars
// belong to the program and survive a switch to another material.
type Block = {
  seq: unknown[];
  setValue: (gl: unknown, value: unknown, textures: unknown) => void;
};
const blocks = [
  "spotLights",
  "spotLightShadows",
  "directionalLights",
  "directionalLightShadows",
  "hemisphereLights",
  "pointLights",
];
const prepared = new WeakSet<Block>();

export function prepareLightBlocks(renderer: WebGLRenderer) {
  // The program uniform layout is internal. If the driver or Three
  // changes it, leave the original upload path alone.
  if (REVISION !== "188") return;
  const { render, programs } = renderer.info;
  for (const program of programs ?? []) {
    if (!/^(standard|physical|lambert|phong),/.test(program.cacheKey)) continue;
    const uniforms = program.getUniforms() as { map?: Record<string, Block> };
    for (const id of blocks) {
      const block = uniforms.map?.[id];
      if (
        !Array.isArray(block?.seq) ||
        typeof block.setValue !== "function" ||
        prepared.has(block)
      )
        continue;
      prepared.add(block);
      const upload = block.setValue;
      let frame = -1,
        source: unknown;
      block.setValue = function (gl, value, textures) {
        // Each mirror, wet reflection, cube face and main camera uses
        // a separate renderer.render() in View. XR can draw several
        // cameras in one render, so keep its per-switch uploads.
        if (
          render.frame === frame &&
          value === source &&
          !renderer.xr.isPresenting
        )
          return;
        upload.call(this, gl, value, textures);
        frame = render.frame;
        source = value;
      };
    }
  }
}
