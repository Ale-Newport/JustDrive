import type { V } from "./world.ts";
import { lots } from "../../core/ojeda.json";
import { lotHeight } from "./barry.ts";
import {
  ojeda as centre,
  ojedaIsland,
  ojedaOutline,
  ojedaRims,
  ojedaPaint,
  ojedaSlab,
  ojedaWalks,
  ojedaLights,
  ojedaBeds,
} from "../../core/ojeda.ts";
import { rng } from "../../core/network.ts";
import { roundDeck } from "./round-deck.ts";

export const ojedaFinish = `
if(abs(gcPosition.x-${centre.x})<61.&&abs(gcPosition.z-${centre.z})<78.){
 vec2 p=gcPosition.xz-vec2(${centre.x},${centre.z});
 float r=length(p);
 float rough=.43*grain+.32*gcNoise(p*6.7)+.25*gcNoise(p*.57);
 float macro=gcNoise(p*.154);
 if(r<22.&&distance(vColor.rgb,vec3(.07619,.14126,.04231))<.003){
   float wetGrass=.54*macro+.46*rough;
   float cut=sin(r*5.96+.44*rough);
   float path=abs(dot(p,vec2(.65,-.76)))-.75;
   float soil=(1.-smoothstep(-.5,.9,path+1.5*(rough-.45)))*(1.-smoothstep(4.,8.,abs(dot(p,vec2(.76,.65)))));
   vec3 grass=mix(vec3(.021,.068,.025),vec3(.086,.192,.044),smoothstep(.2,.8,wetGrass));
   diffuseColor.rgb=mix(grass,vec3(.137,.082,.046),soil)*(.57+.82*rough+.079*cut);
 }
 if(distance(vColor.rgb,vec3(.6105,.521,.4233))<.005){
   vec2 axis=p.y<0.?vec2(.7,-.714):vec2(.566,-.824);
   vec2 uv=vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x)));
   vec2 seam=abs(fract(uv*2.15)-.5);
   float line=smoothstep(.462,.499,max(seam.x,seam.y))*(1.-smoothstep(.03,.14,fwidth(uv.x)));
   float bands=smoothstep(.43,.48,abs(fract(uv.y/3.09)-.5));
   float roots=min(length(p-vec2(-29.35,40.58)),length(p-vec2(33.43,-33.05)));
   diffuseColor.rgb=mix(vec3(.489,.433,.34)*(1.-.24*line-.16*bands),vec3(.091,.059,.03),1.-smoothstep(1.33,1.53,roots))*(.71+.53*rough);
 }
 if(distance(vColor.rgb,vec3(.5647,.3231,.1356))<.005){
   float dotTile=length(fract(p*14.)-.5);
   diffuseColor.rgb*=.79+.41*rough+(1.-smoothstep(.02,.083,fwidth(p.y)))*(.36-.55*smoothstep(.16,.28,dotTile));
 }
 bool pavement=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
 bool stripe=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
 if(pavement||stripe){
   float lane=min(min(abs(r-23.9),abs(r-27.8)),abs(r-31.86));
   float tread=1.-smoothstep(.076,.55,abs(lane-.78+.23*(macro-.5)));
   float drain=1.-smoothstep(.1,.56,r-22.03);
   float scar=smoothstep(.6,.81,rough*.63+macro*.37);
   if(pavement) diffuseColor.rgb*=1.+.32*(rough-.49)-.21*tread-.24*drain-.18*scar;
   else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.066,.074),.06+.19*tread+.53*smoothstep(.46,.79,rough+.1*macro));
 }
}`;
const render = roundDeck({
  centre,
  island: ojedaIsland,
  outline: ojedaOutline,
  rims: ojedaRims,
  paint: ojedaPaint,
  slab: ojedaSlab,
  walks: ojedaWalks,
  medians: [0, 3],
  widths: [0, 3.54, 3.6, 0, 2.77, 2.91, 3.05, 0],
  posts: ojedaLights,
  tactile: ojedaWalks.map((w) => w.tactile),
});

export function ojedaScene(...args: Parameters<typeof render>) {
  const { vertex, own } = render(...args);
  const [b, props, , net, , , quality] = args;
  const terrain = (x: number, z: number): V => [x, net.height(x, z) - 0.48, z];
  // Render the observed density changes as groups of stones and dry
  // stems. Use the same triangle diagonal as the 5 m terrain mesh.
  for (const [index, [u, v, shade]] of lots.entries()) {
    if (!own(u + 1, v + 1)) continue;
    const random = rng(81923 + index * 89);
    const count = quality ? 4 : 1;
    for (let i = 0; i < count; i++) {
      const x = centre.x + u + random() * 2,
        z = centre.z + v + random() * 2;
      const y = lotHeight(x, z, terrain);
      const stone = i === 0 || shade > 4 || random() < 0.54;
      const size = 0.072 + random() * (shade < 4 ? 0.27 : 0.14);
      const h = stone
        ? size * (0.34 + 0.47 * random())
        : 0.17 + 0.42 * random();
      const rot = 2 * Math.PI * random();
      const border = (t: number, d: number, rise: number): V => [
        x + Math.cos(t + rot) * d,
        y + rise,
        z + Math.sin(t + rot) * d,
      ];
      const palette =
        shade < 4
          ? [0x60534b, 0x514b44, 0x76665b]
          : shade > 6
            ? [0xc3b7a4, 0xa7a092, 0x857a72]
            : [0x998776, 0x846e60, 0x6b5b54];
      const n = quality ? 6 : 4;
      const shoulder = (a: number) =>
        border(
          a,
          size * (0.58 + 0.21 * Math.cos(2 * a + rot)),
          h * (0.62 + 0.23 * Math.sin(a + rot)),
        );
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * Math.PI) / n,
          c = ((j + 1) * 2 * Math.PI) / n;
        if (stone) {
          const l = shoulder(a),
            r = shoulder(c);
          props.quad(
            border(a, size, -0.045),
            border(c, size, -0.045),
            r,
            l,
            palette[j % 3],
          );
          props.tri(l, r, border(0, size * 0.21, h), palette[2]);
        } else
          props.tri(
            border(a, 0.044, -0.035),
            border(c, 0.044, -0.035),
            border(a, size, h * (0.45 + 0.73 * random())),
            [0x726233, 0x616334, 0x8c7d4a][j % 3],
          );
      }
    }
  }
  // Two stone paths split the outer planting strip. Preserve the same
  // dimensions and joint positions at both detail levels.
  for (let k = 1; k < ojedaBeds.length; k++) {
    const start = ojedaBeds[k - 1],
      len = ojedaBeds[k] - start;
    const count = Math.ceil(len / (quality ? 1 : 2)),
      path = k === 4 || k === 10;
    const purple = k === 2 || k === 7;
    for (let i = 0; i < count; i++) {
      const angle = (s: number) =>
        ((start + (len * (i + s)) / count) * Math.PI) / 180;
      const a = angle(0),
        d = angle(1),
        mid = angle(0.5);
      if (!own(19.8 * Math.cos(mid), 19.8 * Math.sin(mid))) continue;
      const strip = (
        r: number,
        R: number,
        h: number,
        H: number,
        color: number,
      ) =>
        b.quad(
          vertex(a, r, h),
          vertex(a, R, H),
          vertex(d, R, H),
          vertex(d, r, h),
          color,
        );
      strip(17.92, 18.14, 0.005, 0.066, 0xa69879);
      strip(18.14, 18.28, 0.066, 0.066, 0xd7c9a9);
      strip(21.28, 21.46, 0.064, 0.064, 0xc3b89f);
      strip(21.46, 21.65, 0.064, 0.006, 0x948672);
      if (path || !i) {
        for (let j = 0; j < 6; j++)
          strip(
            18.28 + 0.5 * j,
            18.78 + 0.5 * j,
            0.064,
            0.064,
            path ? (j % 2 ? 0xb5aa94 : 0xafa38c) : 0x8e8477,
          );
        continue;
      }
      strip(18.28, 18.51, 0.062, 0.105, 0x403128);
      strip(18.51, 21.04, 0.105, 0.105, purple ? 0x4e2326 : 0x403a2e);
      strip(21.04, 21.28, 0.105, 0.062, 0x3e382e);
      const random = rng(6169 + 187 * k + i);
      for (let j = 0; j < (quality ? 13 : 5); j++) {
        const t = angle(random()),
          r = 18.45 + 2.67 * random();
        const colors = purple
          ? [0x652638, 0x7d3148, 0x451c2d, 0x401c2c]
          : [0x5d6231, 0x4d5426, 0x2d441f, 0x4d5125];
        const color = colors[Math.floor(random() * 4)];
        const h = 0.14 + random() * (purple ? 0.32 : 0.21),
          top = vertex(t + 0.003, r + 0.07, h);
        b.tri(
          vertex(t - 0.006, r, 0.085),
          top,
          vertex(t + 0.006, r, 0.085),
          color,
        );
        b.tri(
          vertex(t, r - 0.12, 0.085),
          top,
          vertex(t, r + 0.12, 0.085),
          color,
        );
      }
    }
  }
}
