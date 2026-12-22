import * as T from "three";
import type { Material } from "../../core/surface.ts";

// Keep expensive attributes off the ordinary asphalt sectors. Record the
// ranges as triangles are emitted, after any tunnel clipping has happened.
export const pavementCode: Record<Material, number> = {
  asphalt: 0,
  paint: 0,
  concrete: 1,
  paving: 2,
  cobbles: 3,
  track: 4,
  gravel: 5,
  dirt: 6,
  mud: 7,
};
export class Pavement {
  runs: number[] = [];
  add(start: number, end: number, id: number, cos: number, sin: number) {
    if (end > start) this.runs.push(start, end, id, cos, sin);
  }
  bind(g: T.BufferGeometry) {
    if (!this.runs.length) return false;
    const attr = new Float32Array(g.getAttribute("position").count * 3);
    for (let i = 0; i < this.runs.length; i += 5) {
      for (let j = this.runs[i]; j < this.runs[i + 1]; j += 3) {
        attr[j] = this.runs[i + 2];
        attr[j + 1] = this.runs[i + 3];
        attr[j + 2] = this.runs[i + 4];
      }
    }
    g.setAttribute("pavingType", new T.BufferAttribute(attr, 3));
    return true;
  }
}

// The type and longitudinal vector are constant across each triangle.
export const pavementShader = `
 if(gcPaving.x>.5){
   vec2 axis=gcPaving.yz;
   vec2 uv=vec2(dot(localXZ,axis),dot(localXZ,vec2(-axis.y,axis.x)));
   float dust=gcNoise(surface*.43)*.45+gcNoise(surface*2.83)*.37+grain*.18;
   if(gcPaving.x<3.5){
     bool slab=gcPaving.x<1.5;
     bool stone=gcPaving.x>2.5;
     vec2 units=uv*(slab?vec2(.31,.38):stone?vec2(5.4,6.65):vec2(3.28,6.32));
     if(!slab)units.x+=.5*mod(floor(units.y),2.);
     if(stone)units+=vec2(gcNoise(uv*8.),gcNoise(uv*12.))*.32;
     vec2 inner=abs(fract(units)-.5);
     float joint=slab?.006:stone?.066:.029;
     float shade=smoothstep(.5-joint-.024,.5-joint+.024,max(inner.x,inner.y));
     float variance=hash2(floor(units));
     float fade=1.-smoothstep(.06,.68,length(fwidth(uv))*(slab?.3:4.));
     vec3 tone=slab?vec3(.32,.294,.254):stone?vec3(.144,.136,.128):vec3(.295,.218,.173);
     diffuseColor.rgb=tone*(.63+dust*.71)*mix(.96,.81+.38*variance-.53*shade,fade);
   }else{
     float grains=gcNoise(surface*18.);
     float ridges=gcNoise(uv*vec2(.19,3.8));
     vec3 soil=gcPaving.x>6.5?vec3(.138,.083,.047):gcPaving.x>5.5?vec3(.288,.174,.098):
       gcPaving.x>4.5?vec3(.25,.234,.205):vec3(.335,.264,.17);
     diffuseColor.rgb=soil*(.18+.85*dust+.5*grains+.24*ridges);
   }
   #ifdef WET_STREET
     diffuseColor.rgb*=.64;
   #endif
 }`;
