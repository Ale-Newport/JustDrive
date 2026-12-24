import { roundDeck } from "./round-deck.ts";
import type { Trunk } from "../../core/contact.ts";
import type { Network } from "../../core/network.ts";
import { rng } from "../../core/network.ts";
import survey from "../../core/gregorio.json";
import {
  gregorio as centre,
  gregorioIsland,
  gregorioOutline,
  gregorioPaint,
  gregorioRims,
  gregorioSlab,
  gregorioWalks,
} from "../../core/gregorio.ts";
import type { Batch } from "./world.ts";

export const gregorioFinish = `
 if (abs(gcPosition.x-${centre.x})<64. && abs(gcPosition.z-${centre.z})<64.) {
   vec2 localRoad=gcPosition.xz-vec2(${centre.x},${centre.z});
   float radius=length(localRoad);
   float coarse=gcNoise(localRoad*.48);
   float dust=grain*.34+.32*gcNoise(localRoad*6.28)+.34*coarse;
   if(radius<24. && distance(vColor.rgb,vec3(.07619,.14126,.04231))<.003){
      float wetGrass=.54*gcNoise(localRoad*.127)+.21*coarse+.25*dust;
      float ring=1.-smoothstep(.012,.13,abs(radius-20.12+.09*(dust-.5)));
      float roots=1.-smoothstep(1.3,4.7,length(localRoad-vec2(2.44,9.12))+2.7*(coarse-.5));
      float mown=.028*sin(radius*3.68+.46*coarse);
      vec3 leaf=mix(vec3(.019,.059,.028),vec3(.086,.172,.042),smoothstep(.25,.78,wetGrass));
      diffuseColor.rgb=mix(leaf,vec3(.21,.158,.085),.57*roots+.64*ring)*(.59+.77*dust+mown);
   }
   if(distance(vColor.rgb,vec3(.6105,.521,.4233))<.005){
      vec2 uv=localRoad.y<0.?mat2(.825,-.565,.565,.825)*localRoad:mat2(.98,-.198,.198,.98)*localRoad;
      vec2 diagonal=abs(fract(vec2(uv.x+uv.y,uv.x-uv.y)/4.21)-.5);
      float stripe=1.-smoothstep(.028,.046,min(diagonal.x,diagonal.y));
      vec2 paver=abs(fract(uv*2.35)-.5);
      float seam=smoothstep(.467,.5,max(paver.x,paver.y))*(1.-smoothstep(.04,.18,fwidth(uv.x)));
      vec3 slab=mix(vec3(.58,.545,.462),vec3(.216,.194,.166),stripe);
      float garden=length((localRoad-vec2(-9.44,42.68))/vec2(4.63,3.8));
      garden=min(garden,length((localRoad-vec2(-37.47,-26.54))/vec2(3.21,4.55)));
      garden=min(garden,length((localRoad-vec2(24.77,-37.4))/vec2(2.36,2.52)));
      vec3 soil=mix(vec3(.064,.046,.026),vec3(.083,.136,.047),smoothstep(.27,.73,dust));
      diffuseColor.rgb=mix(slab*(1.-.25*seam),soil,1.-smoothstep(.89,.97,garden))*(.76+.41*dust);
   }
   if(distance(vColor.rgb,vec3(.5647,.3231,.1356))<.005){
     float dotTile=length(fract(localRoad*14.)-.5);
     float closeUp=1.-smoothstep(.01,.085,fwidth(localRoad.x));
     diffuseColor.rgb*=.87+.22*dust+closeUp*(.28-.41*smoothstep(.12,.29,dotTile));
   }
   bool asphalt=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
   bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
   if(asphalt||paint){
     float lane=min(min(abs(radius-26.44),abs(radius-31.02)),abs(radius-35.55));
     float tracks=1.-smoothstep(.07,.55,abs(lane-.79+.14*(coarse-.5)));
     float gutter=1.-smoothstep(.07,.65,radius-24.17);
     float roadBlend=1.-smoothstep(37.,42.,radius);
     if(asphalt){
       float scar=smoothstep(.71,.81,coarse*.52+dust*.48);
       diffuseColor.rgb*=1.+roadBlend*(.31*(dust-.49)-.181*tracks-.24*gutter-.16*scar);
     }else{
       float chip=.52*dust+.48*gcNoise(localRoad*13.4);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.066,.074),.06+.16*tracks+.67*smoothstep(.5,.83,chip));
     }
   }
 }`;

const render = roundDeck({
  centre,
  island: gregorioIsland,
  outline: gregorioOutline,
  rims: gregorioRims,
  paint: gregorioPaint,
  slab: gregorioSlab,
  walks: gregorioWalks,
  medians: [0, 4, 7],
  widths: [0, 2.52, 0, 2.34, 0, 2.06, 2.42, 0, 2.72, 0],
  tactile: survey.walks.map((w) => !!w.tactile),
  posts: [
    [39.49, 3.52],
    [36.12, -15.58],
    [23.07, -33.16],
    [-0.12, -39.81],
    [-20.3, -36.14],
    [-33.83, -23.89],
    [-39.91, -2.14],
    [-35.58, 20.68],
    [-25.93, 33.16],
    [-8.26, 39.56],
    [12.15, 36.73],
    [28.49, 27.28],
  ],
});
export function gregorioScene(
  b: Batch,
  props: Batch,
  posts: Trunk[],
  net: Network,
  inside: (x: number, z: number) => boolean,
  road: number,
  quality: number,
) {
  const { vertex, own } = render(b, props, posts, net, inside, road, quality);
  for (const [index, [lo, hi]] of survey.beds.entries()) {
    const angle = (s: number) => ((lo + (hi - lo) * s) * Math.PI) / 180;
    const count = quality ? 49 : 28;
    for (let i = 0; i < count; i++) {
      const a = angle(i / count),
        d = angle((i + 1) / count),
        m = (a + d) * 0.5;
      if (!own(21.86 * Math.cos(m), 21.86 * Math.sin(m))) continue;
      for (const [r, R, h, H, color] of [
        [20.35, 20.47, 0.013, 0.081, 0xb6ab8e],
        [20.47, 20.61, 0.081, 0.081, 0xccc1a9],
        [20.61, 21.08, 0.081, 0.23, 0x49252c],
        [21.08, 22.94, 0.23, 0.23, 0x552435],
        [22.94, 23.24, 0.23, 0.081, 0x41232c],
        [23.24, 23.36, 0.081, 0.081, 0xb4a68e],
        [23.36, 23.45, 0.081, 0.013, 0x88765e],
      ])
        b.quad(
          vertex(a, r, h),
          vertex(a, R, H),
          vertex(d, R, H),
          vertex(d, r, h),
          color,
        );
      if (!i || i === count - 1) {
        const t = i ? d : a;
        b.quad(
          vertex(t, 20.46),
          vertex(t, 23.34),
          vertex(t, 22.94, 0.23),
          vertex(t, 21.08, 0.23),
          0x8c7967,
        );
      }
      const random = rng(index * 713 + i + 1053);
      for (let j = 0; j < (quality ? 18 : 6); j++) {
        const t = a + (d - a) * random(),
          r = 20.82 + 2.21 * random(),
          h = 0.21 + 0.135 * random();
        const top = vertex(t, r, h),
          color = [0x612031, 0x7f3543, 0x582639, 0x421724, 0x703036][j % 5];
        b.tri(
          vertex(t - 0.006, r, 0.157),
          top,
          vertex(t + 0.006, r, 0.157),
          color,
        );
        b.tri(
          vertex(t, r - 0.12, 0.167),
          top,
          vertex(t, r + 0.12, 0.167),
          color,
        );
      }
    }
  }
}
