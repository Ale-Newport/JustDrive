import type { Trunk } from "../../core/contact.ts";
import { streetPole } from "./street-pole.ts";
import type { Network } from "../../core/network.ts";
import { rng } from "../../core/network.ts";
import { at, frame } from "../../core/light-frame.ts";
import { albahacaSlab } from "../../core/albahaca-norte.ts";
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
import type { Batch, V } from "./world.ts";
import { paintStrokes } from "./diego.ts";
import { penichetDeck } from "./penichet.ts";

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

type Pair = [number, number];
const deck = penichetDeck(gregorioOutline, -63, 260, [gregorioIsland]);
const medians = [0, 4, 7];
const refuges = medians.map((k) => penichetDeck(gregorioRims[k], -60, 230));
const normals = gregorioRims.map((row, k) =>
  row.map((p, i): Pair => {
    const last = row.length - 1,
      loop = k === gregorioRims.length - 1;
    const normal = ([x, z]: Pair, [u, v]: Pair) => {
      const l = Math.hypot(u - x, v - z);
      return [(v - z) / l, (x - u) / l];
    };
    const [a, c] = normal(
      row[i ? i - 1 : loop ? last - 1 : 0],
      row[i || loop ? i : 1],
    );
    const [d, e] = normal(
      row[i === last && !loop ? i - 1 : i],
      row[i < last ? i + 1 : loop ? 1 : last],
    );
    const w = Math.max(0.94, 1 + a * d + c * e);
    return [(a + d) / w, (c + e) / w];
  }),
);

function refugeHeight(x: number, z: number) {
  const p = { x: x + centre.x, z: z + centre.z };
  for (const w of gregorioWalks) {
    const { u, q } = frame(p, w.axis),
      d = Math.abs(q) - w.half;
    if (Math.abs(u) < 3.13 && d >= -0.001 && d < 1.7)
      return albahacaSlab(u, Math.max(0, d)) - 0.004;
  }
  return 0.128;
}

export function gregorioScene(
  b: Batch,
  props: Batch,
  posts: Trunk[],
  net: Network,
  inside: (x: number, z: number) => boolean,
  road: number,
  quality: number,
) {
  const own = (x: number, z: number) => inside(centre.x + x, centre.z + z);
  const pos = (x: number, z: number, h = 0): V => [
    centre.x + x,
    net.height(centre.x + x, centre.z + z) + h,
    centre.z + z,
  ];
  function surface(strips: typeof deck, color: number, refuge = false) {
    const step = refuge ? 0.33 : 1;
    const sample = (x: number, z: number) =>
      pos(x, z, refuge ? refugeHeight(x, z) : 0);
    for (const { a, b: end, l, L, r, R } of strips) {
      if (end - a < 1e-8 || !own((a + end) * 0.5, (l + L + r + R) * 0.25))
        continue;
      let p = sample(a, l),
        q = sample(end, L);
      for (
        let j = Math.floor(Math.min(l, L) / step) + 1;
        j <= Math.ceil(Math.max(r, R) / step);
        j++
      ) {
        const u = sample(a, Math.max(l, Math.min(j * step, r))),
          v = sample(end, Math.max(L, Math.min(j * step, R)));
        b.quad(p, q, v, u, color);
        p = u;
        q = v;
      }
    }
  }
  surface(deck, road);
  for (const refuge of refuges) surface(refuge, 0xcdbfae, true);
  paintStrokes(b, pos, own, gregorioPaint);
  // Only the six tagged crossings have tactile paving. Follow the
  // changing slope of each ramp and stop before its chamfer.
  for (const [i, w] of gregorioWalks.entries()) {
    if (!survey.walks[i].tactile) continue;
    for (const side of [-1, 1]) {
      const vertex = (u: number, d: number) => {
        const p = at(u, side * (w.half + d), w.axis);
        return pos(p.x - centre.x, p.z - centre.z, albahacaSlab(u, d) + 0.009);
      };
      const mid = vertex(0, 0.62);
      if (!inside(mid[0], mid[2])) continue;
      for (let j = 0; j < 12; j++)
        for (let k = 0; k < 2; k++) {
          const u = (j - 6) * 0.336,
            d = 0.29 + k * 0.34;
          b.quad(
            vertex(u, d),
            vertex(u + 0.333, d),
            vertex(u + 0.333, d + 0.337),
            vertex(u, d + 0.337),
            0xc69a67,
          );
        }
    }
  }
  // Pole locations and reach are estimates. Keep the foot on the
  // pavement while the light source projects over the outside lane.
  for (const [u, v] of [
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
  ]) {
    if (!own(u, v)) continue;
    const r = Math.hypot(u, v),
      cx = u / r,
      cz = v / r;
    const [x, y, z] = pos(u, v, 0.134);
    posts.push({ x, z, radius: 0.11, fixture: "lamp" });
    streetPole(
      props,
      (d, h, t = 0) => [x - d * cx - t * cz, y + h, z - d * cz + t * cx],
      3.54,
      9.36,
      0.11,
    );
  }
  for (const [k, row] of gregorioRims.entries()) {
    const w = [0, 2.52, 0, 2.34, 0, 2.06, 2.42, 0, 2.72, 0][k];
    const joints = row.map(([x, z], i) => {
      const [dx, dz] = normals[k][i];
      return (d: number, offset = 0) =>
        pos(x + dx * d, z + dz * d, gregorioSlab(x, z, d) + offset);
    });
    let station = 0;
    for (let i = 1; i < row.length; i++) {
      const [x, z] = row[i - 1],
        [u, v] = row[i],
        length = Math.hypot(x - u, z - v);
      station += length;
      if (!own((x + u) / 2, (z + v) / 2)) continue;
      const A = joints[i - 1],
        B = joints[i];
      b.quad(A(0, -0.51), B(0, -0.51), B(0, -0.018), A(0, -0.018), 0x837d75);
      b.quad(A(0, -0.018), B(0, -0.018), B(0.026), A(0.026), 0xe5e0d1);
      b.quad(A(0.026), B(0.026), B(0.19), A(0.19), i % 4 ? 0xbcb7a9 : 0xcac5bb);
      b.quad(A(0.19), B(0.19), B(0.244), A(0.244), 0x958f83);
      if (!w) continue;
      const n = Math.ceil((w - 0.24) / 0.54);
      for (let j = 0; j < n; j++) {
        const l = 0.24 + ((w - 0.24) * j) / n,
          r = 0.24 + ((w - 0.24) * (j + 1)) / n;
        const accent =
          j === 1 ||
          (Math.floor((station - length * 0.5) / 2.16) % 3 === 0 &&
            j === n - 1);
        b.quad(A(l), B(l), B(r), A(r), accent ? 0x918b82 : 0xc6bfb1);
        b.pavement.panel(
          b.xyz.length,
          -2,
          station - length,
          station,
          l,
          l,
          r,
          r,
        );
      }
      b.quad(A(w), B(w), B(w, -0.91), A(w, -0.91), 0x89857e);
    }
  }
  // Model the low crown of the lawn independently of the surveyed rim.
  const radius = centre.radius - 0.235;
  const lawn = (r: number) => 0.13 + 0.075 * (1 - (r / radius) ** 2);
  const vertex = (a: number, r: number, h = 0) =>
    pos(r * Math.cos(a), r * Math.sin(a), lawn(r) + h);
  const n = quality ? 22 : 14;
  for (let j = 0; j < 216; j++) {
    const a = (j * Math.PI) / 108,
      d = ((j + 1) * Math.PI) / 108;
    for (let i = 0; i < n; i++) {
      const r = (radius * i) / n,
        R = (radius * (i + 1)) / n,
        mid = (r + R) * 0.5,
        t = (a + d) * 0.5;
      if (own(mid * Math.cos(t), mid * Math.sin(t)))
        b.quad(
          vertex(a, r),
          vertex(a, R),
          vertex(d, R),
          vertex(d, r),
          0x4e693a,
        );
    }
  }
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
