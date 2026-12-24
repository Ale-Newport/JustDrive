import * as T from "three";

// A single tile shared by the road materials. Keep the samples linear.
// Red is the binder, green the exposed faces of rounded chippings. Blue
// stores their darker margins. Wrap the stones themselves over the seam.
export function aggregateTile() {
  const n = 256,
    data = new Uint8Array(n * n * 4);
  let state = 0x875b1a;
  function unit() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 * unit();
    data[i + 3] = 255;
  }
  for (let k = 0; k < 7900; k++) {
    const x = unit() * n,
      y = unit() * n,
      a = 0.69 + 2.34 * unit() ** 3,
      b = a * (0.44 + 0.56 * unit()),
      angle = Math.PI * unit(),
      c = Math.cos(angle),
      s = Math.sin(angle),
      tint = 36 + 219 * unit();
    for (let j = Math.floor(y - a - 1); j <= y + a + 1; j++)
      for (let i = Math.floor(x - a - 1); i <= x + a + 1; i++) {
        const u = i - x,
          v = j - y;
        const r = ((u * c + v * s) / a) ** 2 + ((u * s - v * c) / b) ** 2;
        if (r > 1.85) continue;
        const index = 4 * ((i & 255) + n * (j & 255));
        if (r < 1) {
          data[index + 1] = tint * (1 - 0.32 * r);
          data[index + 2] = 0;
        } else if (!data[index + 1]) data[index + 2] = 145 * (1.85 - r);
      }
  }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

let tile: T.DataTexture | undefined;
export const roadAggregate = () => (tile ??= aggregateTile());

// Two differently oriented scales break up repetition. Derivatives come
// from continuous coordinates, before branching on the pavement colour.
// Mipmaps filter the gravel at grazing angles and in mirrors.
export const asphaltGrain = `
vec2 gcStone=gcPosition.xz-vec2(45800.,10800.);
vec2 gcDx=dFdx(gcStone),gcDy=dFdy(gcStone);
`;
export const sampleAggregate = `
  mat2 fineGrid=mat2(.84,.47,-.47,.84);
  mat2 coarseGrid=mat2(.31,-.23,.23,.31);
  vec3 fineStone=textureGrad(gcStoneMap,fineGrid*gcStone,fineGrid*gcDx,fineGrid*gcDy).rgb;
  vec3 coarseStone=textureGrad(gcStoneMap,coarseGrid*gcStone,coarseGrid*gcDx,coarseGrid*gcDy).rgb;
  vec3 mineral=.6*fineStone+.4*coarseStone;
  float visibleGrain=1.-smoothstep(.013,.052,max(length(gcDx),length(gcDy)));
  grain=clamp(.5+visibleGrain*dot(mineral-vec3(.499,.209,.052),vec3(.69,.94,-.81)),.02,.98);
`;
