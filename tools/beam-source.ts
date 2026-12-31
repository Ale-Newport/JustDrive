// Diagnostic only. Faster in static views, but it stalled during the Hoya drive.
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
