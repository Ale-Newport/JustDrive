import * as T from "three";
import { openingFilter } from "./distant-walls.ts";

// Keep level windows from roof to street on all quality settings.
// Estimate storeys from the height above the highest sampled point.
// Reserve at least half a metre of masonry below the ground floor.
export function wallLayout(width: number, nominal: number, door: number) {
  const height = Math.floor(10 * Math.min(nominal, door) + 1e-6) / 10;
  const bays = Math.min(22, Math.floor((width + 0.0001) / 2.8));
  const rows = Math.max(
    0,
    Math.min(Math.round(height / 3.1), Math.floor(height / 2.7)),
  );
  const pitch = height / Math.max(1, rows);
  const sill = 1.6 + (pitch - 1.6) * 0.5;
  const entrance = Math.floor((width + 0.0001) * 100) > 310 && door >= 2.7;
  return { bays, height, pitch, rows, sill, entrance };
}

// Canopy and projecting balcony must clear one another in both levels.
export const hoyaOpening = 1.66 + 0.97;

// Input footprint points are on a decimetre grid. The same wall must
// have the same seed after reordering sectors or moving the render origin.
export function frontageSeed(x: number, z: number, X: number, Z: number) {
  let n =
    Math.imul(Math.round((x + X) * 10), 374761393) ^
    Math.imul(Math.round((z + Z) * 10), 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) & 1023;
}

// The unsigned short used for horizontal distance used to contain only
// 0 or the width. One bit is enough. Use the other bits for the facade
// seed and the drop to the pavement at each end of the quad.
export class StreetWalls {
  private rows: number[] = [];
  add(
    start: number,
    end: number,
    width: number,
    drop: number,
    height: number,
    door: number,
    seed = 0,
    left = door,
    right = door,
    hoya = false,
  ) {
    if (
      end - start !== 18 ||
      width < 0.3 ||
      height < 1 ||
      height > 204.7 ||
      drop + 1e-6 < height ||
      door + 1e-6 < height ||
      width > 655.35 ||
      drop > 327.67
    )
      return;
    const extra = (d: number) =>
      Math.min(31, Math.max(0, Math.round((d - height) * 5)));
    this.rows.push(
      start / 3,
      Math.floor((width + 0.0001) * 100),
      Math.round(drop * 100),
      Math.round(height * 10) * 32 + extra(door),
      seed * 32 + extra(left),
      32768 + seed * 32 + extra(right),
      hoya ? 32768 : 0,
    );
  }
  bind(geometry: T.BufferGeometry) {
    if (!this.rows.length) return false;
    const data = new Uint16Array(geometry.getAttribute("position").count * 4);
    for (let i = 0; i < this.rows.length; i += 7) {
      const first = this.rows[i],
        w = this.rows[i + 1],
        h = this.rows[i + 2],
        z = this.rows[i + 3],
        a = this.rows[i + 4],
        b = this.rows[i + 5],
        top = this.rows[i + 6],
        bottom = top + h;
      data.set(
        [
          a,
          bottom,
          w,
          z,
          b,
          bottom,
          w,
          z,
          b,
          top,
          w,
          z,
          b,
          top,
          w,
          z,
          a,
          top,
          w,
          z,
          a,
          bottom,
          w,
          z,
        ],
        4 * first,
      );
    }
    geometry.setAttribute("front", new T.BufferAttribute(data, 4));
    return true;
  }
}

export const wallVaryings = `
varying vec4 gcFront;
varying vec3 gcEdge;
`;
export const wallVertex = `
  gcFront=vec4(step(32768.,front.x)*front.z*.01,mod(front.y,32768.)*.01,front.z*.01,front.w);
  gcEdge=vec3(floor(mod(front.x,32768.)/32.),mod(front.x,32.)*.2,step(32768.,front.y));
`;
export const wallUniforms = `
${wallVaryings}
${openingFilter}
`;
export const wallSurface = `
vec3 gcInterior=vec3(0.);
if(gcFront.z>0.){
 float span=gcFront.z;
 float packedH=floor(gcFront.w+.5);
 float height=floor(packedH/32.)*.1;
 float entryH=height+mod(packedH,32.)*.2;
 float rows=min(floor(height/3.1+.50001),floor(height/2.7+.00001));
 float rise=height/max(1.,rows);
 bool hoya=gcEdge.z>.5;
 if(hoya){rise=3.15;rows=3.;}
 float u=gcFront.x,drop=gcFront.y;
 float base=entryH-drop;
 float centre=u-.5*span;
 float bays=clamp(floor((span+.002)/2.8),1.,22.);
 float pitch=span/bays;
 // Match the centre lines and sill spacing in the detailed mesh.
 vec2 uv=vec2(u/pitch,(drop-(hoya?.255:0.))/rise);
 vec2 foot=fwidth(uv);
 vec2 part=floor(uv);
 float sharp=1.-smoothstep(.15,.55,max(foot.x,foot.y));
 vec2 code=vec2(floor(gcEdge.x+.5),32.*part.y+part.x);
 float key=hash2(code);
 float col=hash2(vec2(code.x+.38,part.x));
 float tall=step(.5,rows);
 float portal=step(hoya?9.001:3.101,span)*step(2.699,entryH);
 vec3 stone=vec3(.256,.214,.181);
 vec3 plaster=diffuseColor.rgb;
 // Follow the end elevations on a slope. Blend back to the sampled
 // centre near the portal so the door and its lintel stay level.
 float grade=mix(entryH,height+gcEdge.y,smoothstep(.86,max(1.13,.5*span),abs(centre)));
 float footwall=1.-smoothstep(.54,.63,grade-drop);
 diffuseColor.rgb=mix(plaster,stone,footwall);
 float roof=1.-smoothstep(.21,.26,drop);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.817,.757,.675),roof);
 float lip=opening(uv.y-.91/rise,.13/rise,foot.y);
 float mid=(part.x+.5)*pitch-.5*span;
 float reserved=portal*step(abs(mid),hoya?${hoyaOpening.toFixed(2)}:1.77)*step((hoya?2.:entryH-2.65),(hoya?part.y:(part.y+.5)*rise+.8));
 float visible=step(2.799,span)*(1.-reserved)*tall*step(part.y+.5,rows)*step(-.5,part.y);
 float frameX=opening(uv.x,1.56/pitch,foot.x);
 float frameY=opening(uv.y,1.77/rise,foot.y);
 float glass=opening(uv.x,1.31/pitch,foot.x)*opening(uv.y,1.60/rise,foot.y);
 vec3 frame=vec3(.061,.053,.045);
 diffuseColor.rgb*=1.-.19*frameX*opening(uv.y-.37,.095,foot.y)*visible;
 diffuseColor.rgb=mix(diffuseColor.rgb,frame,frameX*frameY*visible);
 float shade=blindDrop(code);
 float fromTop=(fract(uv.y)-.5)*rise+.8;
 float blind=1.-smoothstep(-.035,.035,fromTop-shade);
 vec3 pane=mix(vec3(.026,.054,.074),vec3(.08,.121,.156),col);
 float curtain=step(.47,key)*smoothstep(.113,.14,abs(fract(uv.x)-.5))*sharp;
 pane*=.77+.39*key;
 pane=mix(pane,vec3(.303,.258,.217),curtain*.74);
 pane=mix(pane,vec3(.214,.246,.253),blind*sharp*.77);
 float split=opening(uv.x,.06/pitch,foot.x)*sharp;
 pane=mix(pane,vec3(.593,.573,.516),split);
 diffuseColor.rgb=mix(diffuseColor.rgb,pane,glass*visible);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.536,.487),visible*lip*frameX);
 // Both quality settings draw the six Hoya lobbies in three dimensions.
 if(!hoya && portal>.5){
 int kind=entryIndex(code.x);
 vec3 lightGC=lightsGC[kind];
 float wide=lightGC.x+.21;
 float top=2.258;
 float door=step(abs(centre),wide)*step(base,top);
 float panel=step(abs(centre),wide+.18)*step(top+.125,base)*step(base,top+.28)*step(.5,mod(code.x,3.));
 float border=step(abs(centre),wide+.14)*step(base,top+.132);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.516,.464),border);
 vec3 casing=doorsGC[kind];
 float aperture=step(lightGC.y,base)*step(base,lightGC.z)*step(abs(centre),lightGC.x);
 vec3 entry=mix(casing,vec3(.024,.043,.053),aperture);
    float side=2.*mod(code.x,2.)-1.;
    float latch=1.-smoothstep(.019,.032+foot.x*pitch,abs(centre-side*(lightGC.x+.094)));
    vec3 metal=mix(vec3(.44,.31,.17),vec3(.46,.43,.393),step(4.,mod(code.x,8.)));
    entry=mix(entry,metal,latch*step(abs(base-1.12),.26)*sharp);
    entry=mix(entry,stone,step(base,.19));
 diffuseColor.rgb=mix(diffuseColor.rgb,entry,door);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.413,.32),panel);
 }
 // The luminous part is added after diffuse shading. Far away, blend
 // unresolved rooms to the mean fraction of windows with lights on.
 float lit=mix(.24,step(.76,hash2(code+vec2(77.,29.))),sharp);
 vec3 bulb=mix(vec3(.389,.199,.073),vec3(.226,.289,.326),step(.93,key));
 gcInterior=gcDusk*visible*glass*lit*bulb*(1.-.8*blind*sharp)*(1.-split);
}
`;
