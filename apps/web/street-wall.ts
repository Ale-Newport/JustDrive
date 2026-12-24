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
  const entrance = width > 3.1 && door >= 2.7;
  return { bays, height, pitch, rows, sill, entrance };
}

// Keep the original wall triangles. Coordinates are distances in cm
// along the wall and down from the roof, with the same origin at both
// ends of the shared diagonal. Width zero denotes an untagged triangle.
export class StreetWalls {
  private rows: number[] = [];
  add(
    start: number,
    end: number,
    width: number,
    drop: number,
    height: number,
    door: number,
  ) {
    // A portal cut can turn a quad into a fan. Never decorate its lining.
    if (
      end - start !== 18 ||
      width < 0.3 ||
      height < 1 ||
      height > 204.7 ||
      drop < height ||
      door < height ||
      Math.max(width, drop) > 655.35
    )
      return;
    // 11 bits store the usable height in decimetres and five the
    // additional drop to the door on sloping terrain in 20 cm units.
    const extra = Math.min(31, Math.round((door - height) * 5));
    this.rows.push(
      start / 3,
      Math.round(width * 100),
      Math.round(drop * 100),
      Math.round(height * 10) * 32 + extra,
    );
  }
  bind(geometry: T.BufferGeometry) {
    if (!this.rows.length) return false;
    const data = new Uint16Array(geometry.getAttribute("position").count * 4);
    for (let i = 0; i < this.rows.length; i += 4) {
      const first = this.rows[i],
        w = this.rows[i + 1],
        h = this.rows[i + 2],
        z = this.rows[i + 3];
      data.set(
        [
          0,
          h,
          w,
          z,
          w,
          h,
          w,
          z,
          w,
          0,
          w,
          z,
          w,
          0,
          w,
          z,
          0,
          0,
          w,
          z,
          0,
          h,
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

export const wallUniforms = `
varying vec4 gcFront;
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
 float u=gcFront.x,drop=gcFront.y;
 float base=entryH-drop;
 float centre=u-.5*span;
 float bays=clamp(floor((span+.002)/2.8),1.,22.);
 float pitch=span/bays;
 // Match the centre lines and sill spacing in the detailed mesh.
 vec2 uv=vec2(u/pitch,drop/rise);
 vec2 foot=fwidth(uv);
 vec2 part=floor(uv);
 float sharp=1.-smoothstep(.15,.55,max(foot.x,foot.y));
 float seed=floor(span*10.+.5)+floor(height*10.+.5)*.167;
 float key=hash2(vec2(seed,part.x)+part.y*vec2(.11,1.31));
 float col=hash2(vec2(seed+.38,part.x));
 float tall=step(.5,rows);
 float portal=step(3.101,span)*step(2.699,entryH);
 float door=portal*step(abs(centre),.76)*step(base,2.38);
 float panel=portal*step(abs(centre),.94)*step(2.38,base)*step(base,2.55);
 vec3 stone=vec3(.256,.214,.181);
 vec3 plaster=diffuseColor.rgb;
 float footwall=1.-smoothstep(.67,.75,base);
 diffuseColor.rgb=mix(plaster,stone,footwall);
 float roof=1.-smoothstep(.21,.26,drop);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.817,.757,.675),roof);
 float lip=opening(uv.y-.91/rise,.13/rise,foot.y);
 float mid=(part.x+.5)*pitch-.5*span;
 float reserved=portal*step(abs(mid),1.77)*step(entryH-2.65,(part.y+.5)*rise+.8);
 float visible=step(2.8,span)*(1.-reserved)*tall*step(part.y+.5,rows);
 float frameX=opening(uv.x,1.56/pitch,foot.x);
 float frameY=opening(uv.y,1.77/rise,foot.y);
 float glass=opening(uv.x,1.31/pitch,foot.x)*opening(uv.y,1.60/rise,foot.y);
 vec3 frame=vec3(.061,.053,.045);
 diffuseColor.rgb*=1.-.19*frameX*opening(uv.y-.37,.095,foot.y)*visible;
 diffuseColor.rgb=mix(diffuseColor.rgb,frame,frameX*frameY*visible);
 float shade=step(.63,col)*smoothstep(.15,.42,key)*sharp;
 float blind=1.-smoothstep(.267,.31,fract(uv.y)-shade*.32);
 vec3 pane=mix(vec3(.026,.054,.074),vec3(.08,.121,.156),col);
 float curtain=step(.47,key)*smoothstep(.113,.14,abs(fract(uv.x)-.5))*sharp;
 pane*=.77+.39*key;
 pane=mix(pane,vec3(.303,.258,.217),curtain*.74);
 pane=mix(pane,vec3(.214,.246,.253),blind*sharp*.77);
 float split=opening(uv.x,.06/pitch,foot.x)*sharp;
 pane=mix(pane,vec3(.593,.573,.516),split);
 diffuseColor.rgb=mix(diffuseColor.rgb,pane,glass*visible);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.536,.487),visible*lip*frameX);
 vec3 entry=mix(vec3(.064,.037,.026),vec3(.024,.043,.053),step(.69,base)*step(base,2.08)*step(abs(centre),.53));
 diffuseColor.rgb=mix(diffuseColor.rgb,entry,door);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.413,.32),panel);
 // The luminous part is added after diffuse shading. Far away, blend
 // unresolved rooms to the mean fraction of windows with lights on.
 float lit=mix(.22,step(.78,key),sharp);
 vec3 bulb=mix(vec3(.389,.199,.073),vec3(.226,.289,.326),step(.93,key));
 gcInterior=gcDusk*visible*glass*lit*bulb*(1.-.8*blind*sharp)*(1.-split);
}
`;
