import { albahacaFrame } from "../../core/albahaca-norte.ts";
import type { Network } from "../../core/network.ts";
import { rng } from "../../core/network.ts";
import { profesorRing as centre } from "../../core/profesor-ring.ts";
import {
  profesorSlab,
  profesorIsland,
  profesorSegments,
  profesorOutline,
  profesorPaint,
  profesorRims,
} from "../../core/profesor-road.ts";
import type { Batch, V } from "./world.ts";
import type { Trunk } from "../../core/contact.ts";
import { penichetDeck } from "./penichet.ts";
import { paintStrokes } from "./diego.ts";
import { member } from "./matias.ts";
import { streetLens } from "./street-lighting.ts";

// Rock, gravel and compacted earth either side of the southern road.
// Limit the influence of the low-resolution ortho on the near field.
export const profesorSlope = `
       if(abs(gcPosition.x-45937.)<72. && abs(gcPosition.z-10504.)<72.){
          vec2 bankUV=gcPosition.xz-vec2(45937.,10454.);
          float east=smoothstep(9.,29.,bankUV.x);
          float extent=(1.-smoothstep(48.,71.,abs(bankUV.x)))*smoothstep(-21.,3.,bankUV.y)*(1.-smoothstep(91.,121.,bankUV.y));
          float bed=gcNoise(vec2(.13*bankUV.y,.27*bankUV.x+gcPosition.y*1.7+blocks));
          float chips=gcNoise(surface*2.35+bed*.7);
          float shale=smoothstep(.22,.74,.38*blocks+.32*chips+.3*bed);
          float dust=gcNoise(surface*vec2(.34,.21))*.5+.5*cover;
          float grains=smoothstep(.56,.78,.34*grain+.66*gcNoise(surface*12.7));
          vec3 mineral=mix(vec3(.042,.032,.029),vec3(.202,.156,.118),shale);
          mineral=mix(mineral,vec3(.185,.146,.11),.67*smoothstep(.49,.74,dust));
          mineral*=.58+.31*grain+.43*chips+.61*grains;
          mineral*=1.-east*(.17+.28*(1.-bed));
          ground=mix(ground,mineral,.94*extent);
          local=max(local,extent);
       }
`;
export const profesorFinish = `
 if (abs(gcPosition.x-${centre.x})<38.&&abs(gcPosition.z-${centre.z})<96.){
   vec2 bed=gcPosition.xz-vec2(${centre.x},${centre.z});
   float radius=length(bed);
   float mote=gcNoise(bed*5.7)*.34+grain*.36+gcNoise(bed*.69)*.3;
   if(radius<17.16&&distance(vColor.rgb,vec3(.07619,.14126,.04231))<.003){
     float lush=.5*gcNoise(bed*.14)+.27*gcNoise(bed*1.63)+.23*mote;
     float dry=max(smoothstep(15.7,17.4,radius+1.5*(mote-.5)),1.-smoothstep(.2,1.58,length(bed)));
     vec3 grass=mix(vec3(.018,.056,.021),vec3(.079,.135,.043),smoothstep(.21,.76,lush));
     diffuseColor.rgb=mix(grass,vec3(.22,.164,.081),.54*dry)*(.57+.87*mote);
   }
   bool asphalt=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
   bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
   if((asphalt||paint)&&bed.y>24.&&bed.y<94.){
     float q=dot(bed-vec2(13.721,45.835),vec2(.9494,-.3141))+.0064*pow(max(0.,bed.y-68.),2.)-.35;
     float tire=abs(abs(abs(q)-1.75)-.81+.16*(mote-.5));
     float worn=1.-smoothstep(.07,.49,tire);
     float stain=gcNoise(vec2(1.43*q,bed.y*.26));
     float factor=smoothstep(24.,34.,bed.y)*(1.-smoothstep(84.,94.,bed.y));
     if(asphalt)diffuseColor.rgb*=1.+factor*(.29*(stain-.52)-.16*worn-.14*smoothstep(4.,6.,abs(q)));
     if(paint)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.078,.084),factor*(.08+.17*worn+.71*smoothstep(.51,.83,.62*gcNoise(bed*12.)+.38*mote)));
   }
   if((asphalt||paint)&&radius<31.){
     float seal=gcNoise(bed*.23)*.55+.45*mote;
     float lane=min(abs(radius-23.45),abs(radius-19.43));
     float tread=1.-smoothstep(.09,.47,abs(lane-.78+.17*(seal-.5)));
     float gutter=1.-smoothstep(.04,.57,radius-17.35);
     float roadFade=1.-smoothstep(24.,30.6,radius);
     if(asphalt){
       float scar=smoothstep(.72,.79,seal);
       diffuseColor.rgb*=1.+roadFade*(.37*(seal-.5)-.146*tread-.243*gutter-.185*scar);
     }else{
       float lost=smoothstep(.55,.82,.46*gcNoise(bed*11.)+.54*mote+.1*tread);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.069,.07,.07),roadFade*(.13+.11*tread+.68*lost));
     }
   }
 }
`;

// One scan conversion with the green island as a hole prevents
// interpenetration of two differently tessellated asphalt surfaces.
const deck = penichetDeck(profesorOutline, -35, 134, [profesorIsland]);
type Pair = [number, number];
const grass = 0x4e693a;

// OSM node 11170775649. Mast, lantern count and mounting heights
// interpret the radial crown and its shadow in the latest flight.
export function profesorMast(
  props: Batch,
  net: Network,
  posts: Trunk[],
  x: number,
  z: number,
) {
  const base = net.height(x, z) + 0.133;
  posts.push({ x, z, radius: 0.24, fixture: "lamp" });
  const pole = (h: number, r: number, i: number): V => [
    x + r * Math.cos((i * Math.PI) / 6),
    base + h,
    z + r * Math.sin((i * Math.PI) / 6),
  ];
  for (const [a, b, r, s, color] of [
    [-0.08, 0.37, 0.45, 0.45, 0xa69e8c],
    [0.37, 0.48, 0.36, 0.25, 0x535f63],
    [0.48, 2.1, 0.22, 0.21, 0x667277],
    [2.1, 14.4, 0.21, 0.115, 0x879293],
    [14.4, 14.63, 0.18, 0.18, 0x525e66],
    [14.63, 15.4, 0.1, 0.064, 0x778389],
  ]) {
    for (let i = 0; i < 12; i++)
      props.quad(
        pole(a, r, i),
        pole(a, r, i + 1),
        pole(b, s, i + 1),
        pole(b, s, i),
        color,
      );
  }
  for (let i = 0; i < 12; i += 2) {
    const at = (d: number, h: number) => pole(h, d, i);
    member(props, at(0.12, 14.5), at(1.09, 14.5), 0.09, 0.088, 0x929e9f);
    member(props, at(0.15, 14.04), at(0.98, 14.49), 0.054, 0.05, 0x758289);
    member(props, at(0.98, 14.54), at(1.56, 14.66), 0.34, 0.14, 0x49565b);
    member(
      props,
      at(1.03, 14.46),
      at(1.51, 14.56),
      0.27,
      0.048,
      streetLens(0xffefd6),
    );
    // One light per pair keeps the optical centres in the same grid
    // as the neighbouring wall lights without saturating the grass.
    if (i % 4 === 0) props.lamps.push(pole(14.36, 1.16, i + 1));
  }
}

export function profesorScene(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  road: number,
  quality: number,
) {
  const own = (u: number, v: number) => inside(centre.x + u, centre.z + v);
  const pos = (u: number, v: number, h = 0): V => [
    centre.x + u,
    net.height(centre.x + u, centre.z + v) + h,
    centre.z + v,
  ];
  for (const { a, b: end, l, L, r, R } of deck) {
    if (end - a < 1e-8 || !own((a + end) * 0.5, (l + L + r + R) * 0.25))
      continue;
    // Follow each steep edge down to the actual section end. Both sides
    // of a strip use the same cuts on the metre grid.
    const lo = Math.min(l, L),
      hi = Math.max(r, R);
    let p = pos(a, l),
      q = pos(end, L);
    for (let j = Math.floor(lo) + 1; j <= Math.ceil(hi); j++) {
      const x = pos(a, Math.max(l, Math.min(j, r))),
        y = pos(end, Math.max(L, Math.min(j, R)));
      b.quad(p, q, y, x, road);
      p = x;
      q = y;
    }
  }
  paintStrokes(b, pos, own, profesorPaint);
  for (const [k, line] of profesorRims.entries()) {
    const bed = k === 4;
    const joints = line.map(([x, z], i) => {
      const normal = ([x, z]: Pair, [u, v]: Pair) => {
        const l = Math.hypot(u - x, v - z);
        return [(v - z) / l, (x - u) / l];
      };
      const end = line.length - 1;
      const [a, c] = normal(
        line[i ? i - 1 : bed ? end - 1 : 0],
        line[i || bed ? i : 1],
      );
      const [d, e] = normal(
        line[i === end && !bed ? i - 1 : i],
        line[i === end ? (bed ? 1 : end) : i + 1],
      );
      const w = Math.max(0.94, 1 + a * d + c * e);
      return (offset: number, h: number) => {
        const base = offset <= 0.193 ? 0.148 : 0.132 + 0.006 * offset;
        const level = !bed && h > 0 ? profesorSlab(x, z, offset) + h - base : h;
        return pos(
          x + (offset * (a + d)) / w,
          z + (offset * (c + e)) / w,
          level,
        );
      };
    });
    let station = 0;
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j],
        length = Math.hypot(x - u, z - v);
      station += length;
      if (!own((x + u) / 2, (z + v) / 2)) continue;
      const A = joints[j - 1],
        B = joints[j];
      const band = (
        l: number,
        r: number,
        h: number,
        s: number,
        color: number,
      ) => b.quad(A(l, h), B(l, h), B(r, s), A(r, s), color);
      band(0, 0, -0.31, 0.127, 0x8c867e);
      band(0, 0.026, 0.127, 0.148, 0xe3dece);
      band(0.026, 0.193, 0.148, 0.148, j % 3 ? 0xbdb7ac : 0xc9c5b8);
      band(0.193, 0.24, 0.148, 0.132, 0x8e887e);
      if (bed) continue;
      const width = [2.6, 2.12, 2.42, 2.57][k];
      const frame = albahacaFrame((x + u) / 2, (z + v) / 2);
      const tiles = k <= 1 && z > 29 && Math.abs(frame.u) > 3.1;
      const count = tiles ? 2 : Math.ceil((width - 0.24) / 0.54);
      for (let i = 0; i < count; i++) {
        const l = 0.24 + ((width - 0.24) * i) / count,
          r = 0.24 + ((width - 0.24) * (i + 1)) / count;
        const white = (Math.floor((station - length * 0.5) / 1.94) + i) % 2;
        band(
          l,
          r,
          0.132 + 0.006 * l,
          0.132 + 0.006 * r,
          tiles ? (white ? 0xd4d0bf : 0x89857e) : 0xaaa79f,
        );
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
      band(width, width, 0.132 + 0.006 * width, -0.75, 0x887d70);
    }
  }
  const radius = centre.radius - 0.235;
  const lawn = (j: number, r: number) => {
    const a = (j * 2 * Math.PI) / profesorSegments;
    return pos(
      r * Math.cos(a),
      r * Math.sin(a),
      0.13 + 0.065 * (1 - (r * r) / (radius * radius)),
    );
  };
  const n = quality ? 17 : 10;
  for (let j = 0; j < profesorSegments; j++) {
    const angle = ((j + 0.5) * 2 * Math.PI) / profesorSegments;
    for (let i = 0; i < n; i++) {
      const inner = (i * radius) / n,
        outer = ((i + 1) * radius) / n,
        mid = (inner + outer) / 2;
      if (!own(Math.cos(angle) * mid, Math.sin(angle) * mid)) continue;
      b.quad(
        lawn(j, inner),
        lawn(j, outer),
        lawn(j + 1, outer),
        lawn(j + 1, inner),
        grass,
      );
    }
    if (!quality) continue;
    // Seed per sector of the bed, independent of world tile order.
    const random = rng(257073 + 117 * j);
    for (let i = 0; i < 11; i++) {
      const r = radius * (0.07 + 0.91 * Math.sqrt(random()));
      const a = angle + ((random() - 0.5) * 2 * Math.PI) / profesorSegments;
      const u = r * Math.cos(a),
        v = r * Math.sin(a);
      if (!own(u, v)) continue;
      const [x, y, z] = pos(
        u,
        v,
        0.112 + 0.065 * (1 - (r * r) / (radius * radius)),
      );
      for (let k = 0; k < 4; k++) {
        const t = 2 * Math.PI * random(),
          c = Math.cos(t),
          s = Math.sin(t),
          d = 0.035 + 0.092 * random();
        props.tri(
          [x - 0.02 * s, y, z + 0.02 * c],
          [x + 0.02 * s, y, z - 0.02 * c],
          [x + c * d, y + 0.065 + 0.041 * random(), z + s * d],
          k % 2 ? 0x687841 : 0x566936,
        );
      }
    }
  }
}
