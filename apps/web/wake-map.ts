import * as T from "three";
import { gridSize, metres, type WheelWake } from "../../core/wheel-wake.ts";
import { roadAggregate } from "./aggregate.ts";

// Paved sectors under the street sky already use all 16 fragment
// samplers. Repeat the original aggregate twice on each axis in layer 0
// and update only the wheel layer. The texture derivatives scale with it.
export class WakeMap {
  readonly map: T.DataArrayTexture;
  readonly origin = new T.Uniform(new T.Vector4(0, 0, 0, 0));
  private last = -1;
  private pixels: Uint8Array;
  private second: Uint8Array;
  constructor() {
    const n = gridSize;
    const source = roadAggregate().image;
    const plane = n * n * 4;
    const data = new Uint8Array(plane * 3);
    if (!source.data) throw new Error("Falta la textura del asfalto");
    const stride = source.width * 4;
    for (let i = 0; i < n; i++) {
      const offset = (i % source.height) * stride;
      const row = source.data.subarray(offset, offset + stride);
      for (let j = 0; j < n * 4; j += stride) data.set(row, i * n * 4 + j);
    }
    this.pixels = data.subarray(plane, plane * 2);
    this.second = data.subarray(plane * 2);
    const map = (this.map = new T.DataArrayTexture(data, n, n, 3));
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.anisotropy = 4;
    map.generateMipmaps = true;
    map.needsUpdate = true;
  }
  update(wake: WheelWake | undefined, base: T.Vector3) {
    const center = this.origin.value;
    if (!wake || !wake.size) {
      center.w = 0;
      this.last = -1;
      return;
    }
    const dt = wake.time - this.last;
    if (
      dt >= 0 &&
      dt < 1 / 30 - 1e-6 &&
      Math.abs(center.x + base.x) < 2 &&
      Math.abs(center.y + base.z) < 2
    )
      return;
    const x = Math.round(-base.x),
      z = Math.round(-base.z),
      h = -base.y;
    const count = wake.write(this.pixels, x, z, h, this.second);
    center.set(x, z, h, count ? (wake.stacked ? 2 : 1) : 0);
    this.last = wake.time;
    // The first allocation must include the aggregate.
    if (count) {
      if (this.map.version > 1) {
        this.map.addLayerUpdate(1);
        if (wake.stacked) this.map.addLayerUpdate(2);
      }
      this.map.needsUpdate = true;
    }
  }
}

export const clearedFilm = `
  float cleared=0.;
  if(gcWake.w>.5){
    vec2 shift=gcPosition.xz-gcWake.xy;
    float edge=max(abs(shift.x),abs(shift.y));
    if(edge<${metres / 2}.){
      float lod=clamp(log2(max(pixelGC*${gridSize / metres}.,1.)),0.,3.);
      vec3 mark=textureLod(gcStoneMap,vec3(shift/${metres}.+.5,1.),lod).rgb;
      float height=gcWake.z+16.*(mark.g/max(.001,mark.b)-.5);
      float sameDeck=1.-smoothstep(.48,1.2,abs(gcPosition.y-height));
      cleared=mark.r*sameDeck;
      if(gcWake.w>1.5){
        vec3 upper=textureLod(gcStoneMap,vec3(shift/${metres}.+.5,2.),lod).rgb;
        float high=gcWake.z+16.*(upper.g/max(.001,upper.b)-.5);
        cleared+=upper.r*(1.-smoothstep(.48,1.2,abs(gcPosition.y-high)));
      }
      cleared=min(.8,cleared)*(1.-smoothstep(${metres / 2 - 3}.,${metres / 2}.,edge));
      depth*=1.-cleared;
    }
  }
`;
