import { ShaderChunk } from "three";

// Most fragments are outside most headlight and streetlamp cones. Three
// already sets visible=false when incident RGB is zero. Keep projected
// textures and shadow sampling in their original control flow (implicit
// derivatives), skipping just the direct BRDF for that zero contribution.
export function skipUnlitSpotlights(source: string) {
  const marker =
    "getSpotLightInfo( spotLight, geometryPosition, directLight );";
  const start = source.indexOf(marker);
  if (start < 0 || start !== source.lastIndexOf(marker)) return source;
  const end = source.indexOf("#pragma unroll_loop_end", start);
  if (end < 0) return source;
  const block = source.slice(start, end);
  const call = /^(\s*)RE_Direct\( directLight,[^;\n]+\);$/gm;
  if (block.match(call)?.length !== 1) return source;
  return (
    source.slice(0, start) +
    block.replace(
      call,
      (line) =>
        line.replace("RE_Direct(", "if (directLight.visible) {RE_Direct(") +
        "}",
    ) +
    source.slice(end)
  );
}

// Three expands this include after onBeforeCompile. Install once for all
// views, including materials with custom glazing, paint and wet surfaces.
export function installSpotlightFilter() {
  ShaderChunk.lights_fragment_begin = skipUnlitSpotlights(
    ShaderChunk.lights_fragment_begin,
  );
}
