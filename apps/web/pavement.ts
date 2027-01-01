import { arcadeUV } from "./shop-walk.ts";
import { schoolDrains } from "../../core/saramago.ts";
import { avenueDrains } from "../../core/avenue.ts";
import { mallGrates, mallLocal } from "../../core/mall.ts";
import { alferezGrates } from "../../core/alferez.ts";
import { signalStart } from "../../core/home.ts";
import { centralAxis } from "../../core/light-frame.ts";
import { paving, axis as street } from "../../core/central-walk.json";
import * as T from "three";
import {
  asLocal,
  homeLength,
  parkEnd,
  eastLip,
  westLip,
} from "../../core/home.ts";
import { upperCrossings, upperPoint } from "../../core/alferez-sur.ts";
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
  // IDs -1 through -3 are ordinary curved roads and footways. Only
  // specialised panels need the drain table and local wear samplers.
  detailed = false;
  add(start: number, end: number, id: number, cos: number, sin: number) {
    if (end <= start) return;
    if (id < -3.5) this.detailed = true;
    this.runs.push(start, end, id, cos, sin);
  }
  // Negative codes carry interpolated station and cross-section distance
  // on a curved strip. Use the same two triangles as Batch.quad.
  panel(
    end: number,
    id: -1 | -2 | -3 | -4 | -6 | -7 | -8,
    u: number,
    U: number,
    q: number,
    Q: number,
    r: number,
    R: number,
  ) {
    const from = end - 18;
    this.add(from, from + 3, id, u, q);
    this.add(from + 3, from + 6, id, U, Q);
    this.add(from + 6, from + 12, id, U, R);
    this.add(from + 12, from + 15, id, u, r);
    this.add(from + 15, end, id, u, q);
  }
  // Type 19 lies between the arcade (12..18) and traffic lanes (20+).
  // Carry the same longitudinal joint around the face and both bevels.
  // Some streets emit the section first, others the station first.
  kerb(
    start: number,
    end: number,
    u: number,
    U: number,
    q: number,
    Q: number,
    alongFirst = false,
  ) {
    if (end - start !== 18) return;
    this.add(start, start + 3, 19, u, q);
    this.add(start + 3, start + 6, 19, alongFirst ? U : u, alongFirst ? q : Q);
    this.add(start + 6, start + 12, 19, U, Q);
    this.add(
      start + 12,
      start + 15,
      19,
      alongFirst ? u : U,
      alongFirst ? Q : q,
    );
    this.add(start + 15, end, 19, u, q);
  }
  // An ordinary quad of roadway: metres along the street and across it from
  // its left edge, and the width of a lane, for the marks left by traffic.
  lane(end: number, lane: number, u: number, U: number, q: number, Q: number) {
    const from = end - 18,
      id = 20 + Math.min(9, lane);
    this.add(from, from + 3, id, u, q);
    this.add(from + 3, from + 6, id, U, q);
    this.add(from + 6, from + 12, id, U, Q);
    this.add(from + 12, from + 15, id, u, Q);
    this.add(from + 15, end, id, u, q);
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

// Evaluate the measured bars in the same tangent frame as upperArea.
// Use station only for the early out. The road bends under the crossing.
// As part of the road these receive tyre shadows and the wet reflection.
const crossings = upperCrossings
  .map(({ u, half, stripes }) => {
    const { x, z, yaw } = upperPoint(u);
    return `
    if (abs(uv.x - ${u.toFixed(3)}) < ${(half + 0.6).toFixed(3)}) {
      vec2 along = vec2(${Math.cos(yaw).toFixed(8)},${Math.sin(yaw).toFixed(8)});
      vec2 deltaZebra = gcPosition.xz - vec2(${x.toFixed(4)},${z.toFixed(4)});
      vec2 p = vec2(dot(deltaZebra,along),dot(deltaZebra,vec2(-along.y,along.x)));
      float border = 10.;
      ${stripes
        .map(
          ([q, width]) =>
            `border = min(border, abs(p.y - (${q.toFixed(4)})) - ${(width / 2).toFixed(4)});`,
        )
        .join("\n      ")}
      vec2 dist = vec2(abs(p.x) - ${half.toFixed(3)}, border);
      vec2 ink = vec2(1.) - smoothstep(-edgeAA,edgeAA,dist);
      float scuff = gcNoise(p*vec2(4.2,10.5))*.46 + grain*.54;
      float wear = smoothstep(.57-.14*rubber,.8-.10*rubber,scuff);
      vec3 enamel = vec3(.807,.784,.687) * (.79+.17*mottling+.07*grain);
      #ifdef WET_STREET
        enamel *= .65;
      #endif
      diffuseColor.rgb = mix(diffuseColor.rgb,enamel,ink.x*ink.y*(1.-.77*wear));
    }`;
  })
  .join("\n");

// Local (station, offset) coordinates preserve the independently fitted
// pitch, phase and skew of both runs of pale stone across sector seams.
const pair = (key: number) =>
  "vec2(" + paving.map((row) => row[key].toFixed(6)).join(",") + ")";
const curve = [[signalStart, centralAxis(signalStart)], ...street].map(asLocal);
const shoulder = curve
  .slice(1)
  .map(([v, r], i) => {
    const [u, q] = curve[i];
    return `+(${(r - q).toFixed(6)})*clamp((uv.x-(${u.toFixed(5)}))/${(v - u).toFixed(5)},0.,1.)`;
  })
  .join("");
// Conventional materials use a constant axis. Curved panels use local UVs.
const inlets = [
  ...alferezGrates,
  ...mallGrates.map(mallLocal),
  ...avenueDrains,
  ...schoolDrains,
].map(
  ({ a, b }) => "vec4(" + [...a, ...b].map((n) => n.toFixed(5)).join(",") + ")",
);
export const panelShader = `
 if(gcPaving.x < -8.5){
   vec2 local=gcPaving.yz;
   vec2 uv=(local+vec2(42.,89.))/vec2(80.,136.);
   if(gcPaving.x< -9.5)uv=(local-gcWearBounds.xy)*gcWearBounds.z/vec2(textureSize(gcWear,0));
   vec2 mask=texture2D(gcWear,uv).rg;
   float enamel=mask.r;
   float chip=gcNoise(local*vec2(10.7,7.3))*.41+grain*.59;
   float rub=gcNoise(local*vec2(.73,1.31));
   float exposed=smoothstep(.57,.84,chip*.79+rub*.21);
   vec3 tint=vec3(.785,.763,.672)*(.73+.24*rub+.15*grain);
   #ifdef WET_STREET
     tint*=.66;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.064,.089),.29*smoothstep(.36,.79,rub));
   #endif
   // Valeriano uses the second channel for the tyre paths on the
   // central plaza. The nearest promenade gutters lie beyond the flares.
   bool onRing=rVal<34. && gcPaving.x< -9.5;
   if(onRing){
     float sweep=mask.g*(1.-smoothstep(30.,33.84,rVal));
     float abrasion=sweep*(.49+.51*rub);
     diffuseColor.rgb*=1.-abrasion*(.12+.09*grain);
     exposed=min(1.,exposed+.27*abrasion);
     #ifdef WET_STREET
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.039,.052,.061),.31*abrasion);
     #endif
   }
   diffuseColor.rgb=mix(diffuseColor.rgb,tint,enamel*(1.-.78*exposed));
   bool hasGutter=gcPaving.x< -9.5;
   if(hasGutter&&!onRing){
     // A shallow channel, accumulated grit and a dark contact shadow
     // follow the measured outline through the curved slip road.
     float nearEdge=mask.g;
     float grit=gcNoise(local*vec2(8.7,12.1))*.46+grain*.54;
     float buildup=smoothstep(.22,.91,nearEdge+.45*(rub-.5));
     float cut=(1.-smoothstep(.007,.032+fwidth(nearEdge),abs(nearEdge-.61)))*(1.-smoothstep(.05,.4,fwidth(nearEdge)));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.105,.093)*(.58+.64*grit),buildup*.62);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.237,.148,.063),.69*buildup*smoothstep(.58,.87,grit));
     diffuseColor.rgb*=1.-.4*cut-.53*smoothstep(.81,1.,nearEdge);
     #ifdef WET_STREET
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.029,.044,.061),.47*buildup);
     #endif
   }
   if(gcPaving.x< -10.5){
     const vec4 drains[${inlets.length}]=vec4[${inlets.length}](${inlets.join(",")});
     vec4 ab=drains[clamp(int(-gcPaving.x-10.5),0,${inlets.length - 1})];
     vec2 dir=ab.zw-ab.xy;
     float len=length(dir);
     dir/=len;
     vec2 rel=local-(ab.xy+ab.zw)*.5;
     vec2 iron=vec2(dot(rel,dir),dot(rel,vec2(-dir.y,dir.x)));
     vec2 box=abs(iron)-vec2(.5*len,gcPaving.x< -${(10.5 + alferezGrates.length).toFixed(1)} && gcPaving.x> -${(10.5 + alferezGrates.length + mallGrates.length).toFixed(1)} ? .179 : .17);
     float d=max(box.x,box.y);
     float aa=clamp(.52*length(fwidth(iron)),.001,.062);
     float bars=max(3.,floor((len-.08)/.07+.5));
     float pitch=(len-.08)/bars;
     float bar=abs(fract((iron.x+.5*len-.04)/pitch)-.5)*pitch;
     float opening=max(max(bar-.017,box.x+.041),max(abs(iron.y)-.131,.012-abs(iron.y)));
     float dark=(1.-smoothstep(-aa,aa,opening))*(1.-smoothstep(.012,.036,aa));
     float bevel=1.-smoothstep(.001,.005+aa,abs(d+.016));
     float joint=1.-smoothstep(.001,.004+aa,abs(d+.028));
     float bolts=length(abs(iron)-vec2(.5*len-.022,.146));
     float bolt=1.-smoothstep(.005,.009+aa,bolts);
     vec3 metal=mix(vec3(.073,.086,.093),vec3(.118,.065,.044),smoothstep(.47,.84,rub*.58+chip*.42));
     metal*=.63+.61*grain+.21*chip+.62*bevel-.58*joint;
     metal=mix(metal,vec3(.167,.174,.179),bolt);
     metal=mix(metal,vec3(.006,.007,.008),dark);
     metal*=.51+.49*smoothstep(0.,.01+aa,-d);
     diffuseColor.rgb=mix(diffuseColor.rgb,metal,1.-smoothstep(-aa,aa,d));
   }else if(!hasGutter && mask.g>.001){
     vec3 metal=vec3(.11,.124,.139)*(.63+.87*chip);
     vec3 slot=mix(vec3(.009,.011,.014),metal,smoothstep(.46,.93,mask.g));
     diffuseColor.rgb=mix(diffuseColor.rgb,slot,smoothstep(.01,.4,mask.g));
   }
 }else if(gcPaving.x < -7.5){
   vec2 local=gcPaving.yz-vec2(.75,1.09);
   float t=local.x*10.;
   float x=fract(t)-.5;
   float relief=(1.-smoothstep(.115,.236,abs(x)))*(.61+1.6*x);
   vec2 joint=abs(fract(local*2.5+.5)-.5);
   float seam=1.-smoothstep(.004,.027,min(joint.x,joint.y));
   float nearGC=1.-smoothstep(.16,1.18,fwidth(t));
   diffuseColor.rgb*=.78+.22*gcNoise(local*4.)+.13*grain+nearGC*(relief-.28*seam);
   #ifdef WET_STREET
     diffuseColor.rgb*=.67;
   #endif
 }else if(gcPaving.x < -6.5){
   vec2 local=gcPaving.yz;
   vec2 pitch=${pair(2)};
   vec2 metres=local.x*${pair(0)}+local.y*${pair(1)};
   vec2 uv=metres/pitch-${pair(3)};
   vec2 dist=abs(fract(uv+.5)-.5)*pitch;
   vec2 aa=clamp(fwidth(metres)*.61,vec2(.005),vec2(.74));
   vec2 halfStripe=.5*${pair(4)};
   vec2 ink=vec2(1.)-smoothstep(halfStripe-aa,halfStripe+aa,dist);
   float pale=max(ink.x,ink.y);
   vec2 p=uv*16.;
   vec2 joint=abs(fract(p+.5)-.5);
   float fade=1.-smoothstep(.09,.63,length(fwidth(p)));
   float seam=1.-smoothstep(.002,.026,min(joint.x,joint.y));
   float rock=hash2(floor(p));
   float speck=gcNoise(local*1.83)*.31+grain*.39+.30*gcNoise(local*.38);
   float soil=smoothstep(.57,.82,speck);
   vec3 slab=mix(vec3(.137,.152,.162),vec3(.562,.57,.542),pale);
   slab*=.73+.54*speck+.18*fade*(rock-.5)-.41*fade*seam;
   // Weather along the short gate return and the line of the perimeter.
   float outer=smoothstep(16.1,19.7,local.y);
   float post=length(vec2(abs(local.x+41.8)-2.52,local.y-19.63));
   slab*=.64+.36*smoothstep(.24,.91,post);
   diffuseColor.rgb=mix(slab,vec3(.14,.098,.053),soil*(.22+.35*outer));
   #ifdef WET_STREET
     diffuseColor.rgb*=.49+.32*speck;
   #endif
 }else if(gcPaving.x < -5.5){
   vec2 uv=gcPaving.yz;
   float fade=gcNoise(uv*vec2(.33,1.3))*.45+gcNoise(uv*3.1)*.32+.23*grain;
   float edge=1.-smoothstep(.0,2.1,abs(uv.x));
   float scuff=smoothstep(.57-.12*edge,.79-.09*edge,fade);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.315,.272,.197),scuff*.34);
   diffuseColor.rgb*=.72+.53*fade+.09*grain;
 }else if(gcPaving.x < -4.5){
   vec2 uv=gcPaving.yz;
   vec2 texel=vec2(uv.x-gcWearBounds.x,uv.y+6.5)*gcWearBounds.yz;
   vec2 mask=texture2D(gcWear,texel).rg;
   float chips=gcNoise(uv*vec2(6.4,11.1))*.42+grain*.58;
   float tyre=abs(abs(abs(uv.y)-(uv.y>0.?1.31:1.75))-.78);
   float path=1.-smoothstep(.085,.42,tyre);
   float mottling=gcNoise(uv*vec2(.41,2.1))*.62+gcNoise(uv*2.7)*.38;
   float scuff=smoothstep(.57-.13*path,.83-.09*path,.77*chips+.23*mottling);
   vec3 tint=vec3(.785,.763,.672)*(.72+.26*mottling+.15*grain);
   float sideEnd=uv.y<0.?${homeLength.toFixed(3)}:${parkEnd.toFixed(3)};
   float lip=mix(5.33,uv.y<0.?${eastLip(60).toFixed(3)}:${westLip(60).toFixed(3)},smoothstep(0.,9.,min(uv.x,sideEnd-uv.x)));
   if(uv.x<0.)lip+=sign(uv.y)*(${curve[0][1].toFixed(6)}${shoulder});
   float inset=lip-abs(uv.y);
   float edge=1.-smoothstep(.21,.24+fwidth(uv.y),inset);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.156,.142,.118)*(.52+.92*chips),edge*.66);
   #ifdef WET_STREET
     tint*=.66;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.064,.089),smoothstep(.45,.79,mottling)*(.27+.4*edge));
   #endif
   // Only the three accessible bays share the drainage channel here.
   bool accessible=uv.y>2.65 && uv.x>-51. && uv.x< -34.;
   if(accessible && mask.g>.001){
     vec3 blue=vec3(.039,.185,.326)*(.81+.22*mottling+.15*grain);
     #ifdef WET_STREET
       blue*=.64;
     #endif
     diffuseColor.rgb=mix(diffuseColor.rgb,blue,mask.g*(1.-.64*scuff));
   }
   diffuseColor.rgb=mix(diffuseColor.rgb,tint,mask.r*(1.-.78*scuff));
   float widthAA=fwidth(uv.x)*12.5;
   if(!accessible && mask.g>.001){
     float rib=abs(fract(uv.x*12.5)-.5);
     float iron=smoothstep(.24-.37*widthAA,.31+.37*widthAA,rib);
     iron=mix(iron,.45,smoothstep(.25,1.1,widthAA));
     iron=max(iron,smoothstep(.128,.155,abs(inset-.22)));
     vec3 metal=vec3(.115,.121,.121)*(.53+.78*chips+.22*mottling);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.012,.014,.017),metal,iron),mask.g);
   }
 }else if(gcPaving.x < -3.5){
   // Continuous coordinates across texture rows keep the aggregate,
   // scuffs and repair seams stable through the northern curve.
   vec2 uv=sports;
   float t=uv.x;
   float centre=1.27112*clamp((t-335.986)/132.467,0.,1.)
                -1.372*clamp((t-468.453)/36.826,0.,1.)
                -2.897*clamp((t-505.279)/29.708,0.,1.)
                -4.375*clamp((t-534.987)/26.846,0.,1.)
                -1.902*clamp((t-561.833)/10.938,0.,1.);
   uv.y-=centre;
   float drift=.16*(gcNoise(uv*.12)-.5);
   float path=abs(abs(abs(uv.y+drift)-1.61)-.78);
   float track=1.-smoothstep(.07,.42,path);
   float grain2=gcNoise(uv*vec2(4.3,12.1))*.42+grain*.58;
   float dust=gcNoise(uv*vec2(.26,2.4))*.41+gcNoise(uv*2.7)*.29+grain2*.3;
   float edge=smoothstep(2.84,3.54,abs(uv.y));
   diffuseColor.rgb*=.85+.48*dust-track*(.078+.24*grain2)-.14*edge;
   vec2 patchUV=uv*vec2(.145,.412)+.06*gcNoise(uv*1.6);
   vec2 rim=abs(fract(patchUV)-.5);
   float tape=max(rim.x,rim.y);
   float repair=step(.876,hash2(floor(patchUV)))*(1.-smoothstep(.371,.38+length(fwidth(patchUV)),tape));
   diffuseColor.rgb*=1.-repair*(.14+.27*smoothstep(.35,.362,tape));
   float enamel=texture2D(gcWear,gcPaving.yz).r;
   float abrasion=smoothstep(.59-.14*track,.83-.12*track,grain2*.78+.22*dust);
   vec3 tint=vec3(.785,.763,.672)*(.74+.32*dust+.10*grain);
   #ifdef WET_STREET
     tint*=.66;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.061,.084),smoothstep(.46,.79,dust)*(.31+.33*edge));
   #endif
   diffuseColor.rgb=mix(diffuseColor.rgb,tint,enamel*(1.-.73*abrasion));
 }else `;
// Project a narrow joint onto each pixel axis separately. Integrating
// both edges avoids gaps along receding rows, while a distant groove
// converges to its share of a complete tile.
export const pavingFilter = `
float gcTileJoint(vec2 edge,vec2 span){
  vec2 width=clamp(span,vec2(.007),vec2(1.));
  vec2 joint=clamp((.5*width+.012-edge)/width,vec2(0.),min(vec2(1.),.024/width));
  joint=mix(joint,vec2(.024),smoothstep(vec2(.38),vec2(1.),width));
  return joint.x+joint.y-joint.x*joint.y;
}
`;
export const pavementShader = `
 if(gcPaving.x>19.5){
   // An ordinary lane. The asphalt itself reads its coordinates.
 }else if(gcPaving.x>18.5){
   // Metres along the road and unfolded distance from the chamfer.
   vec2 st=gcPaving.yz;
   float px=max(.001,length(fwidth(st))*.55);
   float closeStone=1.-smoothstep(.017,.09,px);
   float indexStone=floor(st.x+.36);
   float aggregate=gcNoise(st*vec2(13.2,21.5))*.54+grain*.46;
   float patchStone=gcNoise(st*vec2(1.37,6.12));
   float joint=abs(fract(st.x+.86)-.5);
   float bite=smoothstep(.56,.82,aggregate)*.016;
   float recess=1.-smoothstep(.002,.006+px+bite,joint);
   float edgeLight=1.-smoothstep(.006,.014+px+bite,joint);
   float lip=1.-smoothstep(.003,.023+px,abs(st.y-.024));
   float lower=1.-smoothstep(-.082,.04,st.y+patchStone*.042);
   float block=hash2(vec2(indexStone,7.63));
   float shade=.74+.17*block+.19*patchStone+.15*(aggregate-.5);
   shade*=1.-lower*.37+closeStone*(.13*edgeLight-.73*recess+.11*lip);
   diffuseColor.rgb*=shade;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.132,.103,.071),(.21+.21*lower)*smoothstep(.58,.88,patchStone*.54+aggregate*.46));
   #ifdef WET_STREET
     diffuseColor.rgb*=.87-.21*lower-.115*patchStone;
     gcSlabSheen=(.45+.26*block)*(1.-.85*recess)*(1.-lower);
   #endif
 }else if(gcPaving.x<-.5 || gcPaving.x>11.5){
   bool arcade=gcPaving.x>11.5;
   vec2 uv=arcade?${arcadeUV}:gcPaving.yz;
   float mottling=gcNoise(uv*vec2(.41,2.1))*.62+gcNoise(uv*2.7)*.38;
   if(!arcade && gcPaving.x> -1.5){
     float lane=uv.y<0.?-1.575:1.65;
     float trace=abs(abs(uv.y-lane+.1*(gcNoise(uv*.28)-.5))-.78);
     float rubber=1.-smoothstep(.078,.39,trace);
     float parking=smoothstep(3.08,3.8,abs(uv.y));
     float grit=gcNoise(uv*vec2(4.,12.))*.44+grain*.56;
     float gutter=smoothstep(4.65,5.25,abs(uv.y));
     float damp=smoothstep(.22,.74,mottling);
     diffuseColor.rgb*=1.08-(.082+.18*mottling)*rubber-.19*parking*damp;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.195,.143,.078),gutter*smoothstep(.43,.88,grit)*(.4+.56*damp));
     vec2 grid=uv*vec2(.26,.65);
     vec2 corner=abs(fract(grid)-.5);
     float seal=step(.87,hash2(floor(grid)))*(1.-smoothstep(.39,.403+length(fwidth(grid)),max(corner.x,corner.y)));
     diffuseColor.rgb*=1.-seal*(.12+.27*smoothstep(.36,.39,max(corner.x,corner.y)));
     #ifdef WET_STREET
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.075,.103),smoothstep(.51,.89,mottling)*(.4+.33*gutter));
     #endif
     vec2 edgeAA = clamp(.57*fwidth(uv),vec2(.004),vec2(.38));
     ${crossings}
   }else{
     vec2 slab=uv*2.5;
     vec2 inner=abs(fract(slab)-.5);
     vec2 span=fwidth(slab);
     float detail=1.-smoothstep(.086,.7,length(span));
     float joint=gcTileJoint(.5-inner,span);
     if(arcade){
        float px=clamp(.65*length(fwidth(uv)),.002,.08);
        // A low-contrast aggregate. The road's coarse hash would
        // otherwise project 24 mm square pixels on the concrete.
        grain=.5+.36*(gcNoise(uv*49.)-.5)*(1.-smoothstep(.004,.028,px));
        float edge=(.5-max(inner.x,inner.y))*.4;
        // Dark recess at the shoe, broader indirect shade beneath the
        // arcade. Match the square steel footing, including its corners.
        vec2 post=abs(gcPaving.yz)-.18;
        float d=length(max(post,vec2(0.)));
        float wall=max(0.,gcPaving.x-12.1);
        float stain=(.45+.55*mottling)*(1.-smoothstep(.04,.77,min(d,wall)));
        float baseShadow=1.-.52*exp(-d*19.)-.18*exp(-d*4.);
        float soffit=1.-.38*exp(-wall*4.9)-.19*exp(-wall*.55);
        diffuseColor.rgb*=baseShadow*soffit*(1.-stain*vec3(.11,.14,.18));
        diffuseColor.rgb*=1.+detail*.11*(1.-smoothstep(.003,.012+px,edge))*(1.-joint);
     }
     float variation=mix(.5,hash2(floor(slab)),detail);
     diffuseColor.rgb*=.72+.21*variation+.27*mottling+.09*grain-.37*joint;
     if(gcPaving.x< -2.5){
       vec2 button=fract(slab*6.)-.5;
       diffuseColor.rgb*=1.+(.73*button.y-.06)*(1.-smoothstep(.14,.37,length(button)))*detail;
     }else{
       vec2 edging=abs(fract(uv*vec2(.36,.5)+.5)-.5);
       float border=1.-smoothstep(.052,.073+length(fwidth(uv)),min(edging.x,edging.y));
       if(gcPosition.x>45700. && uv.x>25. && uv.x<147. && uv.y>0.)diffuseColor.rgb*=.82+.57*border;
       diffuseColor.rgb*=.76+.24*smoothstep(.23,1.3,abs(uv.y));
     }
     #ifdef WET_STREET
       diffuseColor.rgb*=.67;
       // The arcade is sheltered. On the exposed pavers water gathers
       // unevenly and the open joint breaks the reflection at each edge.
       if(!arcade && gcPaving.x> -3.5)
         gcSlabSheen=(.22+.46*mottling+.26*variation)*(1.-.84*joint)*(gcPaving.x< -2.5?.6:1.);
     #endif
   }
 }else if(gcPaving.x>10.5){
   // Hoya. The curbstone and the projecting bays shade the sidewalk.
   float base=max(0.,gcPaving.y-.04), kerb=gcPaving.z-.29;
   float contact=1.-.52*exp(-base*9.)-.18*exp(-base*1.72);
   diffuseColor.rgb*=contact*(1.-.23*exp(-max(0.,kerb)*20.));
 }else if(gcPaving.x>9.5){
   vec2 wall=vec2(dot(gcPosition.xz-vec2(46000.,10700.),gcPaving.yz),gcPosition.y);
   vec2 blocks=wall*vec2(1.63,3.7);
   blocks.x+=.5*mod(floor(blocks.y),2.);
   vec2 distEdge=abs(fract(blocks)-.5);
   float joints=smoothstep(.454,.493,max(distEdge.x,distEdge.y))*(1.-smoothstep(.096,.74,length(fwidth(blocks))));
   float dirt=.52*gcNoise(wall*vec2(6.6,.6))+.48*gcNoise(wall*vec2(.8,.3));
   diffuseColor.rgb*=.62+.23*hash2(floor(blocks))+.31*dirt+.17*grain-.31*joints;
   #ifdef WET_STREET
     diffuseColor.rgb*=.74+.19*dirt;
   #endif
 }else if(gcPaving.x>8.5){
   vec2 apron=gcPosition.xz-vec2(45963.55,10720.56);
   vec2 uv=vec2(dot(apron,gcPaving.yz),dot(apron,vec2(-gcPaving.z,gcPaving.y)));
   float wear=.48*gcNoise(uv*.38)+.27*gcNoise(uv*2.7)+.25*grain;
   float fade=smoothstep(.44,.67,wear);
   float bareSpot=gcNoise(uv*vec2(.21,.6));
   vec2 seam=abs(fract(uv/vec2(4.5,5.)+.5+(wear-.5)*.021)-.5);
   float split=(1.-smoothstep(0.,.004+length(fwidth(uv))*.014,min(seam.x,seam.y)))*(1.-smoothstep(.08,.47,length(fwidth(uv))));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.08,.076,.073),smoothstep(.58,.8,bareSpot)*fade*.81);
   diffuseColor.rgb*=.65+.37*wear+.15*grain-.27*split;
   #ifdef WET_STREET
     diffuseColor.rgb*=.62;
   #endif
 }else if(gcPaving.x>.5){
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
       gcPaving.x>4.5?vec3(.25,.234,.205):vec3(.232,.188,.137);
     // Volcanic aggregate and basalt borders retain their individual tones.
     if(gcPaving.x>7.5)soil=vColor.rgb*(.85+.22*gcNoise(surface*.43));
     diffuseColor.rgb=soil*(.18+.85*dust+.5*grains+.24*ridges);
   }
   #ifdef WET_STREET
     diffuseColor.rgb*=.64;
   #endif
 }`;
