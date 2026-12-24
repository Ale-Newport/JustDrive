import {
  mimosaAxis,
  mimosaCentre,
  mimosaOutline,
  mimosaRims,
  mimosaPaint,
  mimosaSlab,
  mimosaWalks,
} from "../../core/mimosa.ts";
import { roundDeck } from "./round-deck.ts";
// Vary wheel wear on the approaches, keeping the band tangent to the
// stops. This finish is illustrative and never changes the friction map.
const { x, z, yaw } = mimosaAxis;
export const mimosaFinish = `
if(abs(gcPosition.x-45770.)<68.&&abs(gcPosition.z-9960.)<80.){
 vec2 p=gcPosition.xz-vec2(${x},${z});
 vec2 axisM=vec2(${Math.cos(yaw).toFixed(7)},${Math.sin(yaw).toFixed(7)});
 float s=dot(p,axisM),q=dot(p,vec2(-axisM.y,axisM.x));
 bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
 bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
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
