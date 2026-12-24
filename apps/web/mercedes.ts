import type { Batch, V } from "./world.ts";
import {
  mercedesPoint,
  mercedesGarden,
  mercedesWalks,
} from "../../core/mercedes.ts";
import { reinaSlab } from "../../core/reina.ts";
import { member } from "./matias.ts";

// The soil sits below both sloping landings and the shallow paving.
export function gardenLevel(x: number, z: number) {
  let h = 0.126;
  for (let j = 0; j < 2; j++) {
    const w = mercedesWalks[j];
    const dx = x + 46365.48 - w.axis.x,
      dz = z + 10128.6 - w.axis.z,
      c = Math.cos(w.axis.yaw),
      s = Math.sin(w.axis.yaw);
    const d = (j ? -1 : 1) * (dz * c - dx * s) - w.half;
    if (d > -0.12 && d < 1.68)
      h = Math.min(
        h,
        reinaSlab(Math.abs(dx * c + dz * s), Math.max(0, d)) - 0.014,
      );
  }
  return h;
}

// Reduce the width at the three tips. A constant offset would take
// the paving across the opposite kerb and into the carriageway.
export function gardenPath(x: number, z: number) {
  let width = 1.75;
  for (const j of [0, 4, 8]) {
    const [a, b] = mercedesGarden[j];
    width = Math.min(width, Math.max(0.24, 0.65 * Math.hypot(x - a, z - b)));
  }
  return width;
}

// Low stone edging and original rosettes inside the mapped group of
// four trees. Only the positions of those trees come from the PBF.
const bed = [
  [473, 1092],
  [491, 1104],
  [517, 1130],
  [535, 1149],
  [567, 1195],
  [574, 1187],
  [608, 1144],
  [655, 1074],
  [676, 1052],
  [629, 1038],
  [606, 1024],
  [561, 1021],
  [535, 1027],
  [513, 1041],
  [478, 1081],
].map(([x, z]) => mercedesPoint(x, z));
export function gardenPlanting(
  b: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h: number) => V,
  quality: number,
) {
  for (const [i, [x, z]] of bed.entries()) {
    const [u, v] = bed[(i + 1) % bed.length];
    const blocks = Math.ceil(Math.hypot(u - x, v - z) / 0.64);
    const p = (j: number) =>
      pos(x + ((u - x) * j) / blocks, z + ((v - z) * j) / blocks, 0.177);
    for (let j = 0; j < blocks; j++) {
      const t = (j + 0.5) / blocks;
      if (own(x + t * (u - x), z + t * (v - z)))
        member(
          b,
          p(j + 0.012),
          p(j + 0.988),
          0.166,
          0.152,
          [0x796c59, 0x645d54, 0x827565, 0x796e63][(j * 3 + i) % 4],
        );
    }
  }
  if (!quality) return;
  for (const [k, [i, j, r]] of [
    [511, 1083, 0.57],
    [517, 1075, 0.45],
    [524, 1094, 0.63],
    [539, 1101, 0.37],
    [530, 1106, 0.51],
    [544, 1041, 0.61],
    [564, 1048, 0.67],
    [595, 1085, 0.71],
    [605, 1076, 0.52],
    [604, 1097, 0.59],
    [587, 1113, 0.41],
    [603, 1046, 0.52],
    [624, 1062, 0.63],
    [634, 1067, 0.42],
    [591, 1144, 0.6],
    [569, 1165, 0.51],
    [569, 1151, 0.55],
  ].entries()) {
    const [x, z] = mercedesPoint(i, j);
    if (!own(x, z)) continue;
    const root = pos(x, z, 0.108);
    for (let n = 0; n < 21; n++) {
      const a = 2.4 * n + k * 0.61,
        c = Math.cos(a),
        s = Math.sin(a);
      const upright = n / 21,
        d = r * (1 - 0.83 * upright),
        h = 0.14 + r * (0.29 + upright * 0.91);
      const f = (t: number, q: number, y: number): V => [
        root[0] + c * d * t - s * q,
        root[1] + y,
        root[2] + s * d * t + c * q,
      ];
      const w = 0.146 * r;
      const l = f(0.52, -w, h * 0.64),
        m = f(0.58, 0, h * 0.53),
        p = f(0.52, w, h * 0.64),
        tip = f(1, 0, h);
      b.tri(root, l, m, 0x46533a);
      b.tri(root, m, p, 0x556337);
      b.tri(m, l, tip, n % 4 ? 0x72804b : 0x9a874a);
      b.tri(m, p, tip, n % 4 ? 0x879059 : 0xad9149);
    }
  }
}

export const estateFinish = `
 if (abs(gcPosition.x-46009.)<58. && abs(gcPosition.z-10366.)<67.){
    vec2 d=gcPosition.xz-vec2(46008.5,10367.4);
    vec2 a=vec2(dot(d,vec2(.711024,-.703168)),dot(d,vec2(.703168,.711024)));
    // The tangents diverge slightly on the bend into the roundabout.
    a.y-=.14*max(-a.x-47.,0.);
    float fade=smoothstep(-83.,-73.,a.x)*(1.-smoothstep(41.,51.,a.x))*(1.-smoothstep(7.,10.,abs(a.y)));
    bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
    bool stripe=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
    if(road||stripe){
      float grit=gcNoise(a*.22)*.28+gcNoise(a*1.7)*.22+grain*.32+gcNoise(a*6.7)*.18;
      float axle=abs(abs(abs(a.y-.16)-1.75)-.79+(grit-.5)*.24);
      float tyre=1.-smoothstep(.07,.53,axle);
      if(road){
        float join=abs(a.y-3.98+.089*(gcNoise(vec2(a.x*1.64,.1))-.5));
        float repair=(1.-smoothstep(.04,.087+fwidth(a.y),join))*smoothstep(.31,.6,grit);
        float verge=smoothstep(3.2,6.6,abs(a.y-.46));
        diffuseColor.rgb*=1.+fade*(.84*(grit-.5)-.21*tyre-.39*repair);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.136,.102,.069),fade*verge*(.08+.31*grit));
      }else{
        float loss=smoothstep(.57,.84,.38*grit+.62*gcNoise(a*16.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.064,.062,.059),fade*(.056+.21*tyre+.68*loss));
      }
    }
 }

 if(abs(gcPosition.x-46052.)<43.&&abs(gcPosition.z-10311.)<40.){
  vec2 p=gcPosition.xz-vec2(46044.7,10331.6);
  float mask=(1.-smoothstep(33.,42.,abs(p.x-7.3)))*(1.-smoothstep(33.,39.,abs(p.y+20.6)));
  float dust=gcNoise(p*.47)*.34+gcNoise(p*.135)*.29+gcNoise(p*2.35)*.21+grain*.16;
  bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
  bool white=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
  bool yellow=distance(vColor.rgb,vec3(.73046,.41254,.05127))<.006;
  vec2 axis=vec2(dot(p,vec2(.6174,-.7866)),dot(p,vec2(.7866,.6174)));
  if(white||yellow||road){
    float main=abs(abs(axis.y)-1.65);
    float upper=abs(abs(p.y+35.5+.035*(p.x-10.))-1.64);
    float curve=abs(length(p-vec2(-13.8,-11.4))-7.7);
    float path=min(main,min(upper+.7*smoothstep(21.,27.,p.x),curve));
    float swept=1.-smoothstep(.064,.55,abs(path-.79+.09*(dust-.5)));
    float wear=smoothstep(.57,.81,.42*grain+.21*dust+.37*gcNoise(p*11.));
    if(road){
      float seal=smoothstep(.69,.78,.62*gcNoise(p*.63)+.38*dust);
      diffuseColor.rgb*=1.+mask*(.83*(dust-.5)-.21*seal-.19*swept);
    }else{
      float loss=(yellow?.39:.085)+.16*swept+.66*wear;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.064,.071),mask*min(loss,.97));
    }
  }else if(distance(vColor.rgb,vec3(.41788,.38133,.30947))<.008){
    vec2 g=(abs(axis.y)<9.?axis:p)*2.46;
    g.x+=.5*mod(floor(g.y),2.);
    vec2 d=abs(fract(g)-.5);
    float joint=smoothstep(.426,.492,max(d.x,d.y))*(1.-smoothstep(.025,.69,length(fwidth(p))*2.46));
    diffuseColor.rgb*=1.+mask*(-.28+.28*dust+.18*hash2(floor(g))-.27*joint);
  }else if(distance(vColor.rgb,vec3(.21586,.12744,.05781))<.005){
    diffuseColor.rgb=mix(vec3(.051,.036,.023),vec3(.243,.173,.089),smoothstep(.26,.73,dust))*(.47+.93*grain);
  }
 }
`;
