import { plazaModule } from "../../core/ramblas.ts";
import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import { at, frame } from "../../core/light-frame.ts";
import { albahacaSlab } from "../../core/albahaca-norte.ts";
import { ease } from "../../core/profile.ts";
import {
  juanBand,
  juanPoint,
  juanRoads,
  juanOpening,
} from "../../core/juan-carlos.ts";
import survey from "../../core/juan-carlos.json";
import type { Batch, V } from "./world.ts";
import { paintStrokes } from "./diego.ts";
import { streetPole } from "./street-pole.ts";
import { treeWell } from "./hoya.ts";

export const juanFinish = `
if(gcPosition.x>45740. && gcPosition.x<45992. && gcPosition.z>10030. && gcPosition.z<10254.){
 vec2 dp=gcPosition.xz-vec2(45812.6,10155.4);
 vec2 p=vec2(dot(dp,vec2(-.56225,.82697)),dot(dp,vec2(-.82697,-.56225)));
 bool east=p.y< -9.45;
 if(east) {
   dp=gcPosition.xz-vec2(45844.,10143.);
   p=vec2(dot(dp,vec2(.56748,-.82339)),dot(dp,vec2(.82339,.56748)));
 }
 float along=p.x;
 float z=p.y-(east?.09-.00174*along:-.512+.00457*along);
 float detail=1.-smoothstep(.012,.115,length(fwidth(p)));
 float dust=.34*grain+.36*gcNoise(p*6.4)+.3*gcNoise(p*.93);
 if(distance(vColor.rgb,vec3(.16513,.21586,.06663))<.006){
    vec2 sod=gcPosition.xz;
    float tips=gcNoise(sod*38.);
    float light=gcNoise(sod*.63)*.38+.4*dust+.22*tips;
    float dry=smoothstep(.55,.79,.64*gcNoise(sod*.34)+.36*dust);
    diffuseColor.rgb*=mix(vec3(.64,.77,.57),vec3(1.37,1.04,.74),dry)*(.55+.69*light-.17*detail*(1.-tips));
 }
 if(east && distance(vColor.rgb,vec3(.3467,.34191,.31399))<.004){
    vec2 tiled=mat2(.95385,.30029,-.30029,.95385)*(p-vec2(60.7,16.3))/${plazaModule.toFixed(5)};
    vec2 bay=floor(tiled);
    float module=mod(bay.x+bay.y,2.);
    vec2 grid=tiled*9.;
    vec2 rim=abs(fract(grid)-.5);
    float joint=smoothstep(.467,.5,max(rim.x,rim.y))*detail;
    float light=.82+.17*dust+.09*hash2(floor(grid));
    diffuseColor.rgb*=light*(1.-joint*.45)*mix(vec3(.58,.62,.65),vec3(1.13,1.11,1.07),module);
 }
 if(distance(vColor.rgb,vec3(.53948,.46208,.3467))<.006){
    vec2 uv=vec2(along,p.y)*2.65;
    vec2 tile=floor(uv);
    float stagger=mod(tile.y,2.);
    float edge=max(abs(fract(uv.x+.5*stagger)-.5),abs(fract(uv.y)-.5));
    float joints=smoothstep(.467,.5,edge)*detail;
    float band=step(3.9,mod(tile.y+tile.x,8.))*step(mod(tile.y+tile.x,8.),4.9);
    diffuseColor.rgb*= (.72+.21*hash2(tile)+.27*dust)*(1.-.4*joints-.19*band);
 }
 if(distance(vColor.rgb,vec3(.59062,.20864,.08866))<.006){
    vec2 bumps=fract(p*15.)-.5;
    float button=length(bumps);
    diffuseColor.rgb*=.92+detail*(.19*(1.-smoothstep(.22,.27,button))-.22*smoothstep(.25,.33,button));
 }
 if(distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009){
   float width=east?3.58:3.60;
   float rut=abs(abs(mod(z+width*.5,width)-width*.5)-.79);
   float stop=1.-smoothstep(6.,17.,abs(along-(east?38.:24.)));
   float oil=smoothstep(.45,.82,gcNoise(p*vec2(.59,1.67))*.63+.37*dust);
   float stain=stop*oil*(1.-smoothstep(.3,1.43,abs(z-width)));
   float drain=smoothstep(4.78,5.51,abs(z)+.25*dust);
   float tread=1.-smoothstep(.04,.31,rut+.08*(dust-.5));
   float repairEdge=1.-smoothstep(.06,.19,abs(max(abs(along-(east?16.:56.))-3.2,abs(z-2.7)-1.12)+.07*(dust-.5)));
   diffuseColor.rgb*=1.08+.16*(dust-.5)-.29*stain-.31*drain-.11*tread-.28*repairEdge;
 }
 if(distance(vColor.rgb,vec3(.84687,.80695,.66539))<.01){
    float loss=1.-smoothstep(.2,.48,dust);
    diffuseColor.rgb*=1.-.44*loss-.13*(1.-grain);
 }
}
`;
const forecourtCuts = [11.4, 13.8, 16, 18.5];
const ends = [-70, -45, -11, 19, 53, 78];
const lights = [
  [-58, -14, 22, 55, 82],
  [-105, -72, -40, -12, 19, 53, 82],
];
export function juanScene(
  b: Batch,
  props: Batch,
  posts: Trunk[],
  net: Network,
  inside: (x: number, z: number) => boolean,
  asphalt: number,
  quality: number,
) {
  for (const [index, road] of juanRoads.entries()) {
    const pos = (u: number, q: number, h = 0): V => {
      const { x, z } = juanPoint(road, u, q);
      return [x, net.height(x, z) + h, z];
    };
    const owns = (u: number, q: number) => {
      const { x, z } = juanPoint(road, u, q);
      return inside(x, z);
    };
    const cuts = [
      road.from,
      road.to,
      ...[-57.05, -51.95, -2.5, 2.5].filter(() => !index),
      ...[-3.4, -3.12, -2.62, -2.1, 0, 2.1, 2.62, 3.12, 3.4].map(
        (t) => road.mid + t,
      ),
    ];
    for (let u = Math.ceil(road.from); u < road.to; u++) cuts.push(u);
    cuts.sort((a, b) => a - b);
    for (let k = 1; k < cuts.length; k++) {
      const u = cuts[k - 1],
        v = cuts[k],
        m = (u + v) * 0.5;
      if (v - u < 1e-5 || !owns(m, 0)) continue;
      const a = juanBand(road, u),
        c = juanBand(road, v);
      const lane = (d: number, q: number) => {
        const s = d === u ? a : c;
        return pos(d, s.mid + s.half * q);
      };
      for (let j = -3; j < 3; j++)
        b.quad(
          lane(u, j / 3),
          lane(v, j / 3),
          lane(v, (j + 1) / 3),
          lane(u, (j + 1) / 3),
          asphalt,
        );
      for (const side of [-1, 1]) {
        if (juanOpening(road, m, side)) {
          const outlet = (d: number, q: number) => {
            const s = d === u ? a : c;
            return pos(d, s.mid + s.half + q);
          };
          for (let j = 0; j < 4; j++)
            b.quad(
              outlet(u, j),
              outlet(v, j),
              outlet(v, j + 1),
              outlet(u, j + 1),
              asphalt,
            );
          continue;
        }
        const span = (d: number) => {
          if (side === 1)
            return index
              ? 3.05 + 2.25 * ease(d, 18, 31) * ease(d, 68, 55)
              : 4.72;
          // Both verges meet at the bisector of the skew road axes.
          const axis = at(d, 0, road.axis);
          const centre = -frame(axis, juanRoads[1 - index].axis).q * 0.5;
          const s = d === u ? a : c;
          return centre + s.mid - s.half + 0.012;
        };
        const lip = (d: number, t: number, dy = 0) => {
          const s = d === u ? a : c;
          return pos(
            d,
            s.mid + side * (s.half + t),
            albahacaSlab(d - road.mid, t) + dy,
          );
        };
        b.quad(lane(u, side), lane(v, side), lip(v, 0), lip(u, 0), 0x897e70);
        const tile = (l: number, r: number, color: number) =>
          b.quad(lip(u, l), lip(v, l), lip(v, r), lip(u, r), color);
        tile(0, 0.19, k % 3 === 0 ? 0xc1b49c : 0xcdc0a9);
        const ramp = Math.abs(m - road.mid) < 2.1;
        tile(0.19, 0.62, ramp ? 0xca7e54 : 0xc2b59f);
        tile(0.62, 1.67, 0xc2b59f);
        const strip = side < 0 && Math.abs(m - road.mid) > 3.4;
        b.quad(
          lip(u, 1.67),
          lip(v, 1.67),
          lip(v, span(v)),
          lip(u, span(u)),
          strip ? 0x718049 : 0xc2b59f,
        );
        if (side > 0 && index === 1 && m >= -86) {
          // Reuse the two actual rear kerb vertices, including the flare
          // behind stop 404. Subdivide across the steepest part of the MDT.
          const extend = (d: number, q: number): V => pos(d, q, 0.166);
          const edge = (d: number) => lip(d, span(d));
          let e = edge(u),
            g = edge(v);
          for (const q of forecourtCuts) {
            const next = extend(u, q),
              last = extend(v, q);
            b.quad(e, g, last, next, m < 60 ? 0xc2b59f : 0x9f9e98);
            e = next;
            g = last;
          }
        } else if (side > 0)
          b.quad(
            lip(u, span(u)),
            lip(v, span(v)),
            lip(v, span(v), -0.44),
            lip(u, span(u), -0.44),
            0x867665,
          );
      }
    }
    if (index) {
      // Continue through the open court to the long, oblique rear gallery.
      // Keep all common boundaries on the same station grid across sectors.
      for (let u = -5; u < 114; u++) {
        const lines = (s: number) => {
          const rim = 57 - 0.31 * Math.max(24, Math.min(60, s));
          const end = 88.3 - 0.313 * s;
          // Match the exact last cross-section including its back edge.
          // Otherwise two different subdivisions form a T junction after
          // conversion to Float32 at this easting.
          const levels = [
            juanBand(road, road.to).half + 3.05,
            ...forecourtCuts,
          ];
          for (let q = 20.5; q <= 32.5; q += 2) levels.push(q);
          for (let j = 1; j <= 9; j++)
            levels.push(32.5 + ((rim - 32.5) * j) / 9);
          for (let j = 1; j <= 17; j++)
            levels.push(rim + ((end - rim) * j) / 17);
          return levels;
        };
        const left = lines(u),
          right = lines(u + 1);
        for (let j = u < 60 ? 7 : u < 94 ? 4 : 0; j + 1 < left.length; j++) {
          if (!owns(u + 0.5, (left[j] + right[j + 1]) * 0.5)) continue;
          if ((u < 15 && left[j] > 51) || (u >= 110 && left[j] > 27)) break;
          if (u === 113 || (u === 109 && j >= 9)) {
            b.quad(
              pos(u + 1, right[j], 0.166),
              pos(u + 1, right[j + 1], 0.166),
              pos(u + 1, right[j + 1], -1.1),
              pos(u + 1, right[j], -1.1),
              0x897e70,
            );
          }
          if (u >= 94 && j === 0)
            b.quad(
              pos(u, left[j], 0.166),
              pos(u + 1, right[j], 0.166),
              pos(u + 1, right[j], -0.9),
              pos(u, left[j], -0.9),
              0x897e70,
            );
          const garden = u >= 24 && u < 60 && j >= 11 && j < 20;
          b.quad(
            pos(
              u,
              left[j],
              u === road.to && j === 0
                ? albahacaSlab(u - road.mid, 3.05)
                : 0.166,
            ),
            pos(u + 1, right[j], 0.166),
            pos(u + 1, right[j + 1], 0.166),
            pos(u, left[j + 1], 0.166),
            garden ? 0x718049 : 0x9f9e98,
          );
        }
      }
    }
    paintStrokes(b, pos, owns, road.marks);
    for (const u of lights[index]) {
      const { mid, half } = juanBand(road, u);
      const q = mid - half - 0.76;
      if (!owns(u, q)) continue;
      const [x, y, z] = pos(u, q, 0.146);
      const a = Math.cos(road.axis.yaw),
        c = Math.sin(road.axis.yaw);
      posts.push({ x, z, radius: 0.105, fixture: "lamp" });
      streetPole(
        props,
        (d, h, t = 0) => [x - c * d + a * t, y + h, z + a * d + c * t],
        3.72,
        9.1,
        0.105,
      );
    }
    if (quality > 0) {
      for (const u of ends) {
        if (!owns(u, 0) || u < road.from + 2 || u > road.to - 1) continue;
        const { mid, half } = juanBand(road, u);
        const q = mid + half - 0.27;
        const f = (d: number, dq: number, h = 0.007) => pos(u + d, q + dq, h);
        b.quad(
          f(-0.41, -0.16),
          f(0.41, -0.16),
          f(0.41, 0.16),
          f(-0.41, 0.16),
          0x282926,
        );
        for (let j = -4; j <= 4; j++)
          props.beam(
            f(j * 0.087, -0.15, 0.011),
            f(j * 0.087, 0.15, 0.011),
            0.013,
            0x64625c,
          );
      }
    }
  }
  for (const [id, x, z] of survey.points) {
    if (!inside(x, z) || id < 4546692966) continue;
    const road = juanRoads.find(
      (r) => Math.abs(frame({ x, z }, r.axis).q) < 11,
    );
    if (!road) continue;
    const { u, q } = frame({ x, z }, road.axis);
    const a = road.axis.yaw,
      c = Math.cos(a),
      s = Math.sin(a);
    const h = net.height(x, z) + 0.15;
    const f = (d: number, r: number, y: number): V => [
      x + c * d - s * r,
      h + y,
      z + s * d + c * r,
    ];
    if (id === 4546692966) {
      for (const d of [-0.68, 0.68]) {
        props.beam(f(d, 0, -0.17), f(d, 0, 0.44), 0.049, 0x353e3e);
        props.beam(f(d, -0.23, 0.4), f(d, 0.23, 0.4), 0.038, 0x41494b);
        props.beam(f(d, 0.2, 0.39), f(d, 0.32, 0.94), 0.038, 0x41494b);
      }
      for (let j = 0; j < 5; j++)
        props.beam(
          f(-1, -0.18 + j * 0.09, 0.46),
          f(1, -0.18 + j * 0.09, 0.46),
          0.038,
          0x926448,
        );
      for (let j = 0; j < 3; j++)
        props.beam(
          f(-1, 0.245 + 0.024 * j, 0.65 + j * 0.1),
          f(1, 0.245 + 0.024 * j, 0.65 + j * 0.1),
          0.044,
          0x885738,
        );
    } else if (id === 13116623418) {
      props.beam(f(0, 0, -0.2), f(0, 0, 0.74), 0.124, 0xa5382e);
      props.beam(f(0, 0, 0.73), f(0, 0, 0.8), 0.142, 0xce5542);
      props.beam(f(-0.225, 0, 0.47), f(0.225, 0, 0.47), 0.064, 0x722e23);
      props.beam(f(0, 0, 0.82), f(0, 0, 0.9), 0.041, 0xaaa391);
      posts.push({ x, z, radius: 0.134, fixture: "bollard" });
    } else if (quality > 0) {
      const band = juanBand(road, u);
      const gap = Math.abs(q - band.mid) - band.half;
      if (gap > 0.28 && gap < 1.78 && Math.abs(u - road.mid) > 3.2)
        treeWell(b, net, x, z, false, -s, c, gap);
    }
  }
}
