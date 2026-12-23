import type { Batch, V } from "./world.ts";
import type { Pair } from "../../core/pilar.ts";
import type { Trunk } from "../../core/contact.ts";
import { member } from "./matias.ts";

// Approximate the light edge of the lot on the current flight. Its height,
// joints and finish are estimates. Leave the walking strip in front of it.
const ridge: Pair[] = [
  [-296.62, -72.4],
  [-281.24, -63.82],
  [-275.4, -60.44],
  [-271.46, -58.21],
  [-268.83, -56.99],
  [-265.86, -56.6],
  [-262.61, -56.83],
  [-258.07, -60.58],
  [-253.19, -64.75],
  [-246.14, -70.67],
];
export const ridgeFoot: Pair[] = [
  ...ridge,
  [-248.05, -67.31],
  [-256.78, -60.04],
  [-261.58, -55.14],
  [-265.66, -53.26],
  [-268.23, -53.04],
  [-271.86, -53.66],
  [-275.86, -55.81],
  [-281.03, -58.99],
  [-287.49, -64.86],
  [-295.35, -69.85],
];
export const courtFoot: Pair[] = [
  [-257.21, -43.93],
  [-249.71, -50.36],
  [-243.84, -55.08],
  [-238.96, -58.85],
  [-234.27, -62.96],
  [-229.55, -60.21],
  [-235.16, -53.21],
  [-242.88, -47.17],
  [-250.9, -43.23],
  [-254.34, -37.32],
  [-259.4, -39.42],
];
export const cornerFoot: Pair[] = [
  [-284.76, -50.62],
  [-273.74, -43.65],
  [-271.08, -41.46],
  [-270.03, -38.81],
  [-271.27, -35.13],
  [-273.28, -30.37],
  [-275.36, -30.64],
  [-274.31, -38.63],
  [-277.31, -41.64],
  [-286.47, -47.29],
];

export const barryFinish = `
 if(abs(gcPosition.x-46096.)<40.&&abs(gcPosition.z-10071.)<25.){
   vec2 p=gcPosition.xz-vec2(46365.48,10128.6);
   bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
   bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
   float fade=smoothstep(-302.,-296.,p.x)*(1.-smoothstep(-244.,-237.,p.x))*smoothstep(-72.,-65.,p.y)*(1.-smoothstep(-42.,-34.,p.y));
   float aggregate=.32*gcNoise(p*.41)+.29*gcNoise(p*2.7)+.39*grain;
   vec2 west=mat2(.859,-.512,.512,.859)*(p-vec2(-280.155,-53.676));
   vec2 east=mat2(-.773,-.634,.634,-.773)*(p-vec2(-254.142,-54.555));
   vec2 uv=west.x<16.2?west:east;
   if(road||paint){
     float sweep=1.-smoothstep(.055,.49,abs(abs(abs(uv.y)-1.57)-.767+(aggregate-.5)*.24));
     float scuffs=smoothstep(.48,.74,aggregate*.62+.38*gcNoise(uv*vec2(.73,5.1)));
     float passage=1.-smoothstep(8.,16.,uv.x);
     if(road){
       float scar=1.-smoothstep(.005,.042+fwidth(uv.y),abs(uv.y-2.67+.067*gcNoise(p*3.2)));
       float grit=smoothstep(2.44,4.52,abs(uv.y)+aggregate*.4);
       diffuseColor.rgb*=1.+fade*(.72*(aggregate-.56)-passage*(.19*sweep+.45*scar+.27*scuffs));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.122,.102,.069),grit*fade*passage*(.16+.42*aggregate));
     }else{
       float peel=smoothstep(.47,.74,.46*gcNoise(p*9.)+.36*aggregate+.18*gcNoise(p*2.3));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.064,.061,.057),fade*(.09+.13*sweep+.71*peel));
     }
   }
   if(distance(vColor.rgb,vec3(.41788,.38133,.30947))<.008){
     vec2 grid=uv*vec2(2.5,2.52);
     vec2 cut=abs(fract(grid)-.5);
     float joint=(1.-smoothstep(.023,.061,min(cut.x,cut.y)))*(1.-smoothstep(.03,.38,length(fwidth(grid))));
     diffuseColor.rgb*=1.+fade*(.21*hash2(floor(grid+.5))-.31+.52*(aggregate-.5)-.38*joint);
   }
 }`;

export function ridgeWall(
  b: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h?: number) => V,
  posts: Trunk[],
  quality: number,
) {
  for (let j = 1; j < ridge.length; j++) {
    const [x, z] = ridge[j - 1],
      [u, v] = ridge[j];
    const length = Math.hypot(u - x, v - z);
    const n = Math.ceil(length / 0.98);
    const point = (k: number, h: number) =>
      pos(x + ((u - x) * k) / n, z + ((v - z) * k) / n, h);
    for (let i = 0; i < n; i++) {
      const [X, , Z] = point(i + 0.5, 0);
      if (!own(X - 46365.48, Z - 10128.6)) continue;
      const top = 0.88 + 0.16 * Math.sin(0.28 * X);
      member(
        b,
        point(i, top / 2 - 0.055),
        point(i + 1, top / 2 - 0.055),
        0.26,
        top + 0.11,
        [0xbdb6a6, 0xcac1b2, 0xc4bcaf][(j + i) % 3],
      );
      member(
        b,
        point(i - 0.01, top),
        point(i + 1.01, top),
        0.334,
        0.096,
        0xe6dfcb,
      );
      if (quality > 0) {
        member(b, point(i, 0.16), point(i + 1, 0.16), 0.29, 0.19, 0x94897a);
        if (i === 0 || i % 4 === 0)
          member(
            b,
            point(i, -0.04),
            point(i, top + 0.09),
            0.34,
            0.34,
            0xd4cbb9,
          );
      }
      posts.push({ x: X, z: Z, radius: 0.29 });
    }
  }
}
