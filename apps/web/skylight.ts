import { gunzipSync } from "fflate";
import * as T from "three";
import type { Network, Point } from "../../core/network.ts";

// South-positive EPSG:4083 offsets, texel centres at half a grid step.
// Red = estimated loss of diffuse skylight, green = height reference.
export const atlas = {
  x: 44800,
  z: 9920,
  width: 2112,
  depth: 2400,
  pitch: 1.5,
  stamp: "2026-12-20T21:21:20Z",
};
const columns = atlas.width / atlas.pitch,
  rows = atlas.depth / atlas.pitch;
export function nearAtlas(p: Point, margin = 0) {
  return (
    p.x >= atlas.x - margin &&
    p.x <= atlas.x + atlas.width + margin &&
    p.z >= atlas.z - margin &&
    p.z <= atlas.z + atlas.depth + margin
  );
}
export function unpack(data: Uint8Array) {
  const bytes = gunzipSync(data);
  if (bytes.length !== 2 * columns * rows)
    throw Error("Tamaño incorrecto de la malla de luz");
  const map = new T.DataTexture(bytes, columns, rows, T.RGFormat);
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
  vec2 spanGC=vec2(${atlas.width}.,${atlas.depth}.);
  vec2 localSkyGC=gcPosition.xz-vec2(${atlas.x}.,${atlas.z}.);
  vec2 skyUV=localSkyGC/spanGC;
  vec2 skyData=texture2D(gcStreetSky,skyUV).rg;
  vec2 edgeSkyGC=min(localSkyGC,spanGC-localSkyGC);
  float skyBlend=smoothstep(0.,70.56,min(edgeSkyGC.x,edgeSkyGC.y));
  float above=gcPosition.y-(64.+255.*skyData.g);
  // Only the street-level receiver has a baked value. Reduce it with
  // elevation, leaving roofs, the direct sun and headlights unchanged.
  float groundFactor=1.-smoothstep(1.35,12.5,above);
  float covered=skyData.r*groundFactor;
  shaded=mix(shaded,covered,skyBlend);
`;
