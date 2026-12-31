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

// A time-lapse retains the directional light even after sunset, so Three
// would still filter its shadow and evaluate the BRDF at zero irradiance.
// The light colour is uniform across the draw. Wrapping the whole block
// therefore keeps implicit texture derivatives valid across fragments.
export function skipDarkSun(source: string) {
  const marker = "getDirectionalLightInfo( directionalLight, directLight );";
  const guard = "if (any(notEqual(directionalLight.color, vec3(0.0)))) {";
  const start = source.indexOf(marker);
  if (
    start < 0 ||
    start !== source.lastIndexOf(marker) ||
    source.includes(guard)
  )
    return source;
  const end = source.indexOf("#pragma unroll_loop_end", start);
  if (end < 0) return source;
  const section = source.slice(start, end);
  const calls = section.match(/RE_Direct\( directLight,[^;\n]+\);/g);
  if (
    calls?.length !== 1 ||
    !section.includes("getShadow( directionalShadowMap[ i ]")
  )
    return source;
  return (
    source.slice(0, start) +
    guard +
    "\n" +
    section.replace(calls[0], calls[0] + "\n\t\t}") +
    source.slice(end)
  );
}

// A zero-intensity projector keeps its program, shadow slot and texture
// unit. Its uniform colour is identical across a draw, so this outer
// branch can skip even the implicit-derivative texture reads. Leave the
// inner, per-fragment test after those reads for enabled projectors.
const powered = "if (any(notEqual(spotLight.color, vec3(0.0)))) {";
export function skipDarkSpots(source: string) {
  const marker =
    "getSpotLightInfo( spotLight, geometryPosition, directLight );";
  const start = source.indexOf(marker);
  if (
    start < 0 ||
    start !== source.lastIndexOf(marker) ||
    source.includes(powered)
  )
    return source;
  const end = source.indexOf("#pragma unroll_loop_end", start);
  if (end < 0) return source;
  const block = source.slice(start, end);
  const invoke =
    /if \(directLight.visible\) \{RE_Direct\( directLight,[^;\n]+\);\}/g;
  if (
    !block.includes("texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ]") ||
    !block.includes("getShadow( spotShadowMap[ i ]") ||
    block.match(invoke)?.length !== 1
  )
    return source;
  return (
    source.slice(0, start) +
    powered +
    "\n\t\t" +
    block.replace(invoke, "$&\n\t\t}") +
    source.slice(end)
  );
}

// Three expands this include after onBeforeCompile. Install once for all
// views, including materials with custom glazing, paint and wet surfaces.
export function installSpotlightFilter() {
  ShaderChunk.lights_fragment_begin = skipDarkSpots(
    skipUnlitSpotlights(skipDarkSun(ShaderChunk.lights_fragment_begin)),
  );
}
