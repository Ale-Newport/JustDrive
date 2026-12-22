import { gunzipSync } from "fflate";
import * as T from "three";
import type { Network, Point } from "../../core/network.ts";

// South-positive EPSG:4083 offsets, texel centres at half a grid step.
// Red = estimated loss of diffuse skylight, green = height reference.
export const atlas = {
  x: 44800,
  z: 10880,
  extent: 1440,
  pitch: 1.5,
  stamp: "2026-12-20T21:21:20Z",
};
const side = atlas.extent / atlas.pitch;
export function nearAtlas(p: Point, margin = 0) {
  return (
    p.x >= atlas.x - margin &&
    p.x <= atlas.x + atlas.extent + margin &&
    p.z >= atlas.z - margin &&
    p.z <= atlas.z + atlas.extent + margin
  );
}
export function unpack(data: Uint8Array) {
  const bytes = gunzipSync(data);
  if (bytes.length !== 2 * side * side)
    throw Error("Tamaño incorrecto de la malla de luz");
  const map = new T.DataTexture(bytes, side, side, T.RGFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
// One texture per running world, shared by overlapping sectors, dry/wet
// roads and detailed landmarks. The base shading remains the fallback.
export class Skylight {
  map?: T.DataTexture;
  private job?: Promise<void>;
  private closed = false;
  constructor(private net: Network) {}
  prepare(p: Point) {
    if (
      this.closed ||
      this.net.meta.stamp !== atlas.stamp ||
      !this.net.palmas ||
      !nearAtlas(p, 960)
    )
      return;
    return (this.job ??= fetch(new URL("./street-sky.bin", import.meta.url))
      .then(async (response) => {
        if (!response.ok) throw Error(String(response.status));
        const data = await response.arrayBuffer();
        if (!this.closed) this.map = unpack(new Uint8Array(data));
      })
      .catch((err) => console.warn("Sin malla de luz local", err)));
  }
  dispose() {
    this.closed = true;
    this.map?.dispose();
  }
}
export const skyShade = `
  vec2 skyUV=(gcPosition.xz-vec2(${atlas.x}.,${atlas.z}.))/${atlas.extent}.;
  vec2 skyData=texture2D(gcStreetSky,skyUV).rg;
  float skyEdge=max(abs(skyUV.x-.5),abs(skyUV.y-.5));
  float skyBlend=1.-smoothstep(.451,.5,skyEdge);
  float above=gcPosition.y-(64.+255.*skyData.g);
  // Only the street-level receiver has a baked value. Reduce it with
  // elevation, leaving roofs, the direct sun and headlights unchanged.
  float groundFactor=1.-smoothstep(1.35,12.5,above);
  float covered=skyData.r*groundFactor;
  shaded=mix(shaded,covered,skyBlend);
`;
