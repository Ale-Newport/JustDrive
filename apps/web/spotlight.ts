import { ShaderChunk } from "three";

// Every mapped spot in JustDrive projects a photometric pattern. Outside
// its valid depth or UV range there is no beam. Falling back to the
// unmodulated lamp there can put full power on a thin strip of asphalt.
// Keep the texture read unconditional so implicit derivatives are valid.
export function clipProjectors(source: string) {
  const expression =
    "inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;";
  const at = source.indexOf(expression);
  if (at < 0 || at !== source.lastIndexOf(expression)) return source;
  return source.replace(
    expression,
    "inSpotLightMap ? directLight.color * spotColor.rgb : vec3( 0.0 );",
  );
}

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

// Three expands this include after onBeforeCompile. Install once for all
// views, including materials with custom glazing, paint and wet surfaces.
export function installSpotlightFilter() {
  ShaderChunk.lights_fragment_begin = skipUnlitSpotlights(
    clipProjectors(skipDarkSun(ShaderChunk.lights_fragment_begin)),
  );
}
