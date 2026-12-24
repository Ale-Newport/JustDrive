import {
  nardoOutline,
  nardoPaint,
  nardoRims,
  hortensiaWalk,
} from "../../core/nardo.ts";
import {
  violetaRims,
  violetaOutline,
  violetaWalk,
  violetaPaint,
} from "../../core/violeta.ts";
import {
  mimosaAxis,
  mimosaCentre,
  mimosaOutline,
  mimosaRims,
  mimosaPaint,
  mimosaSlab,
  mimosaWalks,
} from "../../core/mimosa.ts";
import {
  acaciaAxis,
  acaciaLane,
  acaciaBacks,
  acaciaPosts,
  acaciaOutline,
  acaciaPaint,
  acaciaRims,
  acaciaWalks,
} from "../../core/acacia.ts";
import {
  cocoteroBacks,
  cocoteroCentre,
  cocoteroOutline,
  cocoteroPaint,
  cocoteroPosts,
  cocoteroRims,
  cocoteroWalks,
} from "../../core/cocotero.ts";
import { roundDeck } from "./round-deck.ts";
// Vary wheel wear on the approaches, keeping the band tangent to the
// stops. This finish is illustrative and never changes the friction map.
const { x, z, yaw } = mimosaAxis;
export const mimosaFinish = `
if(gcPosition.x>45697.&&gcPosition.x<45894.&&abs(gcPosition.z-9960.)<89.){
 vec2 p=gcPosition.xz-vec2(${x},${z});
 vec2 axisM=vec2(${Math.cos(yaw).toFixed(7)},${Math.sin(yaw).toFixed(7)});
 float s=dot(p,axisM),q=dot(p,vec2(-axisM.y,axisM.x));
 bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
 bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
 if((road||paint)&&q< -17. && s>22. && s<124.){
   float t=q+48.43-.011*(s-92.54);
   float arm=s-92.54-.027*(q+48.43);
   float nearRoad=1.-smoothstep(2.4,4.,abs(t));
   float nearArm=1.-smoothstep(2.8,4.2,abs(arm));
   float weight=max(nearRoad*smoothstep(22.,32.,s)*(1.-smoothstep(113.,124.,s)),
                    nearArm*smoothstep(-68.,-57.,q)*(1.-smoothstep(-34.,-25.,q)));
   float margin=smoothstep(1.75,2.38,abs(t))*(1.-smoothstep(3.,4.7,abs(t)))*(1.-nearArm);
   float tracks=min(abs(abs(t)-.84),abs(abs(arm)-.85));
   float wear=(1.-smoothstep(.06,.48,tracks))*(.45+.55*gcNoise(p*.31));
   float repair=smoothstep(.57,.76,gcNoise(vec2(.25*s,1.42*q)))*smoothstep(5.,11.,abs(arm));
   float stone=.53*grain+.47*gcNoise(p*.67);
   float shade=paint?1.-.44*wear-.52*smoothstep(.48,.91,stone):
                    .89+.29*stone-.26*margin-.24*wear-.2*repair;
   float scale=length(fwidth(p));
   // Filter the aggregate and the partly erased edge of the repair
   // independently. Fixed coordinates keep it still at shallow angles.
   float close=1.-smoothstep(.043,.235,scale);
   vec2 local=vec2(s,t);
   float grit=gcNoise(p*13.53)*.54+grain*.46;
   float chip=gcNoise(local*vec2(4.5,16.3))*.67+.33*grit;
   float seal=abs(t-1.42+.061*gcNoise(p*3.1));
   float seam=(1.-smoothstep(.012,.036+scale*.52,seal))*smoothstep(.29,.48,stone);
   shade*=1.+close*(grit-.5)*.81;
   shade*=1.-close*(paint?.66*smoothstep(.57,.84,chip):.43*seam);
   diffuseColor.rgb*=mix(1.,shade,weight);
 }
 if((road||paint)&&s<22.&&s> -50.&&q< -27.&&q> -91.){
   float ds=s+18.62-.074*(q+49.92);
   float dq=q+49.91-.0126*(s+18.62)+2.94*(1.-smoothstep(-33.,-15.,s))-.09*min(0.,s+33.);
   float along=1.-smoothstep(2.8,4.2,abs(ds));
   float lateral=1.-smoothstep(2.2,3.8,abs(dq));
   float travel=min(abs(abs(abs(ds)-1.56)-.93),abs(abs(dq)-.81));
   float wear=(1.-smoothstep(.085,.51,travel))*(.61+.39*gcNoise(p*.41));
   float line=along*smoothstep(-91.,-82.,q)*(1.-smoothstep(-34.,-27.,q));
   float side=lateral*smoothstep(-50.,-40.,s)*(1.-smoothstep(12.,22.,s));
   float binder=gcNoise(p*vec2(.84,.34));
   float grit=grain*.53+gcNoise(p*9.15)*.47;
   float shade=paint?1.-.39*wear-.52*smoothstep(.53,.86,grit):
     .93+.18*binder-.19*wear-.21*smoothstep(2.51,3.24,abs(ds))*(1.-lateral);
   diffuseColor.rgb*=mix(1.,shade+(grit-.5)*.51*(1.-smoothstep(.05,.22,length(fwidth(p)))),max(side,line));
 }
 if((road||paint)&&s>0.&&s<148.&&abs(q)<5.2){
  float gutter=smoothstep(4.01,4.85,abs(q-.003*s+.21));
  float platform=1.-smoothstep(8.,39.,abs(s-(q>.5?64.:119.6)));
  float lane=q>.5?mix(2.48,3.17,platform):mix(-1.04,-3.04,platform);
  float wear=1.-smoothstep(.07,.53,abs(abs(q-lane)-.88+.09*(gcNoise(p*.21)-.5)));
  float scuff=.58*gcNoise(vec2(.29*s,3.14*q))+.42*grain;
  float shoulder=gutter*(1.-smoothstep(.24,.56,abs(s-92.)*.04))*-.29+gutter*.33;
  float blendM=smoothstep(0.,6.,s)*(1.-smoothstep(130.,148.,s));
  vec3 originalM=diffuseColor.rgb;
  if(paint)diffuseColor.rgb*=1.04-.23*wear-.46*smoothstep(.57,.85,scuff);
  else{
   diffuseColor.rgb*=.91-.28*scuff*wear-shoulder+.23*gcNoise(p*.55);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.027,.02),.39*platform*smoothstep(.54,.91,scuff));
  }
  diffuseColor.rgb=mix(originalM,diffuseColor.rgb,blendM);
 }
}
`;
// Hortensia has a single lane between two rows of parked cars. Wear the
// wheel paths, stain the bays and leave the yellow boxes half erased, as
// in the images. Neither of them changes the friction map.
const axes = (p: { yaw: number }) =>
  `vec2(${Math.cos(p.yaw).toFixed(7)},${Math.sin(p.yaw).toFixed(7)})`;
export const acaciaFinish = `
if(gcPosition.x>45868.&&gcPosition.x<46004.&&gcPosition.z>9778.&&gcPosition.z<9916.){
 bool gold=distance(vColor.rgb,vec3(.7305,.4125,.0513))<.006;
 bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
 bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
 if(road||paint||gold){
  vec2 axisH=${axes(acaciaAxis)},axisA=${axes(acaciaLane)};
  vec2 p=gcPosition.xz-vec2(${acaciaAxis.x.toFixed(2)},${acaciaAxis.z.toFixed(2)});
  vec2 r=gcPosition.xz-vec2(${acaciaLane.x.toFixed(2)},${acaciaLane.z.toFixed(2)});
  float s=dot(p,axisH),q=dot(p,vec2(-axisH.y,axisH.x));
  float k=dot(r,axisA),t=dot(r,vec2(-axisA.y,axisA.x));
  float street=smoothstep(-86.,-74.,s)*(1.-smoothstep(62.,75.,s))*(1.-smoothstep(4.9,6.1,abs(q+1.)));
  float arm=(1.-smoothstep(3.5,4.7,abs(t-.6)))*smoothstep(-44.,-36.,k)*(1.-smoothstep(-6.,-1.6,k));
  float weight=max(street,arm);
  float lane=-.9-.3*smoothstep(24.,40.,s);
  float drift=.17*(gcNoise(p*.19)-.5);
  float track=min(abs(abs(q-lane)-.79+drift)+4.*(1.-street),abs(abs(t+.07)-.79+drift)+4.*(1.-arm));
  float wear=(1.-smoothstep(.07,.51,track))*(.52+.48*gcNoise(p*.34));
  float close=1.-smoothstep(.043,.235,length(fwidth(p)));
  float grit=gcNoise(p*12.7)*.52+grain*.48;
  float stone=.51*grain+.49*gcNoise(p*.69);
  float shade;
  if(road){
   float bay=max(smoothstep(.95,1.7,abs(q-lane))*street,smoothstep(1.4,2.1,t)*arm);
   float oil=bay*smoothstep(.59,.83,gcNoise(vec2(.37*s,1.16*q)));
   float repair=smoothstep(.6,.79,gcNoise(vec2(.19*s,1.37*q)));
   shade=.91+.25*stone-.22*wear-.23*oil-.15*repair;
   shade*=1.+close*(grit-.5)*.66;
  }else{
   float chip=gcNoise(vec2(s,q)*vec2(5.1,14.2))*.6+.4*grit;
   float lost=smoothstep(gold?.33:.54,gold?.71:.87,.55*chip+.45*gcNoise(p*.83))*(gold?.78:.5);
   shade=1.-.34*wear;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.071,.071,.068),lost*weight);
  }
  diffuseColor.rgb*=mix(1.,shade,weight);
 }
}
`;
// Two lanes come down Gomez Bosch and one leaves on each side of the
// island. The wheel paths follow the lanes used by the traffic.
export const cocoteroFinish = `
if(gcPosition.x>45972.&&gcPosition.x<46018.&&gcPosition.z>9756.&&gcPosition.z<9811.){
 bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
 bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
 if(road||paint){
  vec2 p=gcPosition.xz-vec2(${cocoteroCentre.x.toFixed(2)},${cocoteroCentre.z.toFixed(2)});
  float lane=9.2-.142*p.y+.0045*p.y*p.y;
  float across=(p.x-lane)*.97;
  float weight=smoothstep(-30.,-22.,p.y)*(1.-smoothstep(17.,23.,p.y))*smoothstep(-15.,-9.,p.x);
  float main=smoothstep(-5.4,-4.2,across)*(1.-smoothstep(1.3,2.4,across));
  float drift=.18*(gcNoise(p*.21)-.5);
  float track=min(abs(abs(across)-.8+drift),abs(abs(across+3.1)-.8+drift));
  float wear=main*(1.-smoothstep(.07,.52,track))*(.5+.5*gcNoise(p*.33));
  float close=1.-smoothstep(.043,.235,length(fwidth(p)));
  float grit=gcNoise(p*12.9)*.52+grain*.48;
  float stone=.52*grain+.48*gcNoise(p*.71);
  float shade;
  if(road){
   float bay=smoothstep(1.4,2.2,across)*smoothstep(.57,.82,gcNoise(p*vec2(1.1,.41)));
   shade=(.92+.24*stone-.2*wear-.2*bay)*(1.+close*(grit-.5)*.66);
  }else{
   float lost=smoothstep(.56,.88,.55*gcNoise(p*vec2(9.7,7.3))+.45*gcNoise(p*.87));
   shade=1.-.32*wear-.38*lost;
  }
  diffuseColor.rgb*=mix(1.,shade,weight);
 }
}
`;
export const cocoteroScene = roundDeck({
  centre: mimosaCentre,
  island: [],
  outline: cocoteroOutline,
  rims: cocoteroRims,
  backs: cocoteroBacks,
  paint: cocoteroPaint,
  slab: mimosaSlab,
  walks: cocoteroWalks,
  medians: [],
  widths: [4.9, 4.4, 3.7, 4.4],
  posts: cocoteroPosts,
  tactile: [false, false],
});
export const nardoScene = roundDeck({
  centre: mimosaCentre,
  island: [],
  outline: nardoOutline,
  rims: nardoRims,
  paint: nardoPaint,
  slab: mimosaSlab,
  walks: [hortensiaWalk],
  medians: [],
  widths: [2.2, 3.1, 2.4, 2.55],
  posts: [],
  tactile: [false],
});
export const acaciaScene = roundDeck({
  centre: mimosaCentre,
  island: [],
  outline: acaciaOutline,
  rims: acaciaRims,
  backs: acaciaBacks,
  paint: acaciaPaint,
  slab: mimosaSlab,
  walks: acaciaWalks,
  medians: [],
  widths: [3.4, 2.9, 2.75],
  posts: acaciaPosts,
  tactile: [false, false],
});
export const violetaScene = roundDeck({
  centre: mimosaCentre,
  island: [],
  outline: violetaOutline,
  rims: violetaRims,
  paint: violetaPaint,
  slab: mimosaSlab,
  walks: [violetaWalk],
  medians: [],
  widths: [2.6, 2.1, 2.4, 2.65],
  posts: [],
  tactile: [false],
});
export const mimosaScene = roundDeck({
  centre: mimosaCentre,
  island: [],
  outline: mimosaOutline,
  rims: mimosaRims,
  paint: mimosaPaint,
  slab: mimosaSlab,
  walks: mimosaWalks,
  medians: [],
  widths: [2.8, 2.5, 2.75, 3.8, 3, 3.45],
  posts: [],
  tactile: [false, false, false],
});
