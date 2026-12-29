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
vec2 gcDx=dFdx(gcStone),gcDy=dFdy(gcStone);
`;
export const sampleAggregate = `
  mat2 fineGrid=mat2(.84,.47,-.47,.84);
  mat2 coarseGrid=mat2(.31,-.23,.23,.31);
  // A small positive mip bias suppresses high frequencies before they
  // cross a pixel. Preserve anisotropy in the distance.
  vec3 fineStone=textureGrad(gcStoneMap,fineGrid*gcStone,fineGrid*gcDx*1.35,fineGrid*gcDy*1.35).rgb;
  vec3 coarseStone=textureGrad(gcStoneMap,coarseGrid*gcStone,coarseGrid*gcDx*1.17,coarseGrid*gcDy*1.17).rgb;
  vec3 mineral=.6*fineStone+.4*coarseStone;
  float visibleGrain=1.-smoothstep(.013,.052,max(length(gcDx),length(gcDy)));
  grain=clamp(.5+visibleGrain*dot(mineral-vec3(.499,.209,.052),vec3(.69,.94,-.81)),.02,.98);
`;

// Colour of the ordinary asphalt. Old asphalt is a neutral grey, never as
// dark as the fresh binder. What the eye reads as a road at close range is
// its aggregate, the polished wheel tracks, sealed cracks and patches with
// straight edges, not soft clouds.
export const roadTone = `
  bool gcWetRoad=vColor.r<.05;
  float gcAge=gcNoise(surface*.041)*.62+gcNoise(surface*.19)*.38;
  diffuseColor.rgb=mix(vec3(.079,.079,.08),vec3(.118,.115,.108),smoothstep(.2,.8,gcAge));
  diffuseColor.rgb*=.80+.40*grain;
  float gcFine=1.-smoothstep(.02,.11,max(length(gcDx),length(gcDy)));
  if(gcPaving.x>19.5){
    float gcWide=gcPaving.x-20.;
    float gcQ=mod(gcPaving.z,gcWide)-.5*gcWide;
    gcQ+=.22*(gcNoise(surface*.07)-.5);
    float gcTrack=1.-smoothstep(.12,.46,abs(abs(gcQ)-.79));
    float gcOil=1.-smoothstep(.05,.42,abs(gcQ));
    float gcSpots=gcNoise(surface*vec2(1.7,1.9));
    diffuseColor.rgb*=1.05-.12*gcTrack*(.62+.5*gcSpots)-.10*gcOil*(.35+.9*gcSpots);
    diffuseColor.rgb*=1.-.05*gcTrack*(grain-.5);
    // Grit gathers where no wheel passes.
    float gcSide=smoothstep(.36*gcWide,.5*gcWide,abs(gcQ));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.139,.12)*(.7+.6*grain),.24*gcSide*(.4+.9*gcSpots));
  }
  if(gcFine>.01&&gcPaving.x>19.5){
    // Joints between the strips of asphalt, cracks straight across the lane
    // and the bitumen that seals them, only where the road is old.
    vec2 gcRoad=gcPaving.yz;
    float gcWave=gcNoise(surface*1.3)-.5,gcFray=gcNoise(surface*9.)-.5;
    float gcOld=smoothstep(.5,.66,gcNoise(surface*.031+31.));
    float gcPixel=length(fwidth(gcRoad))*.8;
    float gcAlongRoad=abs(gcRoad.y-(gcPaving.x-20.)*floor(gcRoad.y/(gcPaving.x-20.)+.5)+.16+.05*gcWave+.015*gcFray);
    float gcCell=floor(gcRoad.x/7.3);
    float gcWhere=(gcCell+.18+.64*hash2(vec2(gcCell,floor(surface.x*.004))))*7.3;
    float gcAcrossRoad=abs(gcRoad.x-gcWhere+.34*gcWave+.05*gcFray);
    gcAcrossRoad+=step(.55,hash2(vec2(gcCell,7.)))*9.;
    float gcSealed=1.-smoothstep(.028,.034+gcPixel,min(gcAlongRoad,gcAcrossRoad));
    diffuseColor.rgb*=1.-.42*gcSealed*gcOld*gcFine*smoothstep(-.42,-.1,gcWave);
  }
  if(gcWetRoad)diffuseColor.rgb=diffuseColor.rgb*.5+vec3(.006,.012,.019);
`;
