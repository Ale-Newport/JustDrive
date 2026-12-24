import upper from "../../core/archivero-alto.json";
import archSurvey from "../../core/archivero.json";
import { ease, blend } from "../../core/profile.ts";
import {
  archAxis,
  highWalks,
  upperU,
  archLevel,
  archTrees,
  archVerge,
  archFrame,
} from "../../core/archivero.ts";
import { treeWell } from "./hoya.ts";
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
// The directions and phases come from separate fits of the diagonal
// joints. Use analytic distances so the pattern survives tile boundaries.
function joint([phi, pitch, phase]: number[]) {
  return `abs(fract((dot(uv,vec2(${Math.cos(phi)},${Math.sin(phi)}))-${phase})/${pitch}+.5)-.5)*${pitch}`;
}
const [first, second] = archSurvey.flights[0].grid.map(joint);
const paired = upper.flights[0].grid.flatMap(([phi, pitch, a, b]) => [
  joint([phi, pitch, a]),
  joint([phi, pitch, b]),
]);
const ac = Math.cos(archAxis.yaw),
  as = Math.sin(archAxis.yaw);
const archFinish = `
 if (gcPosition.x>45735.&&gcPosition.x<45938.&&gcPosition.z>10277.&&gcPosition.z<10456.){
   vec2 local=gcPosition.xz-vec2(${archAxis.x}.,${archAxis.z});
   vec2 uv=vec2(dot(local,vec2(${ac},${as})),dot(local,vec2(${-as},${ac})));
   if(distance(vColor.rgb,vec3(.610496,.520996,.423268))<.003){
     float joint=min(${first},${second});
     float diamond=min(min(${paired[0]},${paired[1]}),min(${paired[2]},${paired[3]}));
     joint=mix(diamond,joint,smoothstep(-43.,-35.,uv.x));
     float aa=clamp(fwidth(joint)*.6,.01,.24);
     float cut=smoothstep(.153-aa,.153+aa,joint);
     float aisle=smoothstep(1.37,1.52,min(abs(uv.x+.14),abs(uv.x+${-upperU})));
     vec2 grid=uv*2.5;
     vec2 edge=abs(fract(grid)-.5);
     float seam=max(edge.x,edge.y);
     float grout=(1.-smoothstep(.451,.49,seam))*.32+.68;
     grout=mix(grout,.98,smoothstep(.12,.62,fwidth(grid.x)+fwidth(grid.y)));
     float hue=hash2(floor(grid));
     float grit=gcNoise(uv*8.)*.47+grain*.53;
     float speck=gcNoise(uv*.72);
     vec3 tile=mix(vec3(.215,.201,.18),vec3(.61,.55,.461),cut*aisle);
     diffuseColor.rgb=tile*grout*(.64+.16*hue+.28*grit+.18*speck);
   } else if(uv.x<12. && uv.x> -191. && uv.y<6.4 && uv.y> -27.6){
     bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
     bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
     if(road||paint){
       float q=uv.y< -10.?uv.y+21.7-.0027*abs(uv.x):uv.y-mix(1.59,.89,smoothstep(-69.,-11.,uv.x));
       float noise=gcNoise(uv*vec2(.24,1.28));
       float track=abs(abs(mod(q+1.68,3.36)-1.68)-.81+.12*(noise-.5));
       float wear=1.-smoothstep(.073,.41,track);
       float drain=smoothstep(4.76,5.24,abs(q));
       float mask=smoothstep(-191.,-182.,uv.x)*(1.-smoothstep(6.,12.,uv.x));
       if(road) diffuseColor.rgb*=1.+mask*(.28*(noise-.5)-.14*wear-.28*drain);
       if(paint){
          float fleck=.47*gcNoise(uv*12.)+.29*grain+.24*gcNoise(.87*uv);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.073,.075,.077),mask*(.075+.125*wear+.68*smoothstep(.52,.84,fleck+.06*wear)));
       }
     }
   }
   // Tactile paving is tagged at both upper crossings. Render only
   // the landing, preserving the underlying ramp and any lane paint.
   if(abs(uv.x+${-upperU})<1.88 && uv.y> -28. && uv.y<8.) {
      float apron=abs(uv.y-(uv.y< -10.?${highWalks[1].mid}:${highWalks[0].mid}))-${highWalks[0].half};
      if(apron>.25&&apron<.94){
        vec2 st=vec2(uv.x,apron)*14.;
        vec2 boss=fract(st)-.5;
        float coverage=1.-smoothstep(.085,.56,fwidth(st.x)+fwidth(st.y));
        float press=(1.-smoothstep(.19,.254,length(boss)))*coverage;
        float seam=1.-.24*step(.479,max(abs(fract(.2*st).x-.5),abs(fract(.2*st).y-.5)));
        diffuseColor.rgb=vec3(.445,.331,.202)*(.91+.14*grain+press*(.08+1.6*boss.y))*seam;
      }
   }
 }
`;

export const profesorFinish = `
 ${archFinish}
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
const deck = penichetDeck(profesorOutline, -193, 450, [profesorIsland]);
type Pair = [number, number];
const normals = profesorRims.map((line, k) =>
  line.map((_, i): Pair => {
    const bed = k === 4;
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
    return [(a + d) / w, (c + e) / w];
  }),
);
const median = penichetDeck(
  profesorRims[2].map(([x, z], i): Pair => {
    const [dx, dz] = normals[2][i];
    return [x + 0.24 * dx, z + 0.24 * dz];
  }),
  -193,
  367,
);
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

// The continuous pale strip sits over the drop on one side and
// against the cut bank on the other. The kerb and dark beds keep the
// axes of the two bands measured in the latest flight.
function garden(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  quality: number,
) {
  for (const { start, end, side, q } of archVerge) {
    const count = Math.ceil(end - start);
    const p = (u: number, d: number, h: number): V => {
      const x = archAxis.x + ac * u - as * (q + side * d);
      const z = archAxis.z + as * u + ac * (q + side * d);
      return [x, net.height(x, z) + h, z];
    };
    for (let j = 0; j < count; j++) {
      const a = start + ((end - start) * j) / count,
        e = start + ((end - start) * (j + 1)) / count;
      const [x, , z] = p((a + e) / 2, 0, 0);
      if (!inside(x, z)) continue;
      b.quad(
        p(a, -0.52, 0.194),
        p(e, -0.52, 0.194),
        p(e, 0.52, 0.194),
        p(a, 0.52, 0.194),
        0x554634,
      );
      for (const sign of [-1, 1]) {
        const d = sign * 0.57;
        b.quad(
          p(a, d, 0.119),
          p(e, d, 0.119),
          p(e, d, 0.283),
          p(a, d, 0.283),
          0x94897c,
        );
        b.quad(
          p(a, d, 0.283),
          p(e, d, 0.283),
          p(e, d * 0.81, 0.283),
          p(a, d * 0.81, 0.283),
          0xd6cbb6,
        );
        if (sign === 1 ? j + 1 === count : j === 0) {
          const u = sign === 1 ? e : a;
          b.quad(
            p(u, -0.57, 0.108),
            p(u, 0.57, 0.108),
            p(u, 0.57, 0.283),
            p(u, -0.57, 0.283),
            0xa69787,
          );
          b.quad(
            p(u, -0.57, 0.283),
            p(u, 0.57, 0.283),
            p(u - 0.09 * sign, 0.57, 0.283),
            p(u - 0.09 * sign, -0.57, 0.283),
            0xd6cbb6,
          );
        }
      }
      const random = rng(4843 + j + side * 220 + Math.round(start * 100));
      const n = quality ? 14 : 7;
      const color = [0x49552b, 0x596633, 0x656937, 0x788142, 0x424a29];
      for (let i = 0; i < n; i++) {
        const u = a + (e - a) * random(),
          v = 0.62 * (random() - 0.5),
          size = 0.28 + random() * 0.38;
        for (let k = 0; k < (quality ? 13 : 7); k++) {
          const theta = 2.4 * k + random() * 0.5;
          const du = Math.cos(theta),
            dv = Math.sin(theta);
          const r = 0.1 + 0.29 * random(),
            w = 0.032 + 0.067 * random();
          const top = 0.21 + size * (1 - r * 0.82);
          const low = p(u, v, 0.17),
            tip = p(u + r * du, v + r * dv, top);
          const edge = (sign: number) =>
            p(
              u + 0.67 * r * du + sign * dv * w,
              v + 0.67 * r * dv - sign * du * w,
              top - 0.084,
            );
          const left = edge(-1),
            right = edge(1);
          props.tri(low, left, right, 0x3c4926);
          props.tri(
            left,
            right,
            tip,
            color[Math.floor(random() * color.length)],
          );
        }
      }
    }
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
  type Position = (x: number, z: number) => V;
  function draw(
    strips: typeof deck,
    sample: Position,
    color: number,
    grid: number,
  ) {
    for (const { a, b: end, l, L, r, R } of strips) {
      if (end - a < 1e-8 || !own((a + end) * 0.5, (l + L + r + R) * 0.25))
        continue;
      // Follow each steep edge down to the actual section end. Both sides
      // of a strip use the same cuts on the metre grid.
      const lo = Math.min(l, L),
        hi = Math.max(r, R);
      let p = sample(a, l),
        q = sample(end, L);
      for (let j = Math.floor(lo / grid) + 1; j <= Math.ceil(hi / grid); j++) {
        const x = sample(a, Math.max(l, Math.min(j * grid, r))),
          y = sample(end, Math.max(L, Math.min(j * grid, R)));
        b.quad(p, q, y, x, color);
        p = x;
        q = y;
      }
    }
  }
  draw(deck, pos, road, 1);
  draw(
    median,
    (x, z) => pos(x, z, archLevel({ x: centre.x + x, z: centre.z + z })),
    0xcdbfae,
    0.32,
  );
  for (const { x, z } of archTrees)
    if (inside(x, z)) treeWell(b, net, x, z, false, -as, ac, 0.78, () => 0.009);
  garden(b, props, net, inside, quality);
  paintStrokes(b, pos, own, profesorPaint);
  for (const [k, line] of profesorRims.entries()) {
    const bed = k === 4;
    const joints = line.map(([x, z], i) => {
      const [dx, dz] = normals[k][i];
      return (offset: number, h: number) => {
        const base = offset <= 0.193 ? 0.148 : 0.132 + 0.006 * offset;
        const level = !bed && h > 0 ? profesorSlab(x, z, offset) + h - base : h;
        return pos(x + offset * dx, z + offset * dz, level);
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
      if (bed || k === 2) continue;
      const width = [2.6, 2.12, 2.42, 2.57, 0, 2.1][k];
      const outer = (a: number, b: number) => {
        if (k !== 1 && k !== 3 && k !== 5) return width;
        const { u, q } = archFrame(a, b);
        if (k === 5)
          return blend(
            width,
            10.46 - q,
            ease(u, -42, -51) * ease(u, -190, -178),
          );
        if (k === 3 && u < -24 && q < -23)
          return blend(width, q + 31.14, ease(u, -192, -179));
        const verge = archVerge[k === 1 ? 0 : 1];
        const weight = ease(u, -31, -23) * ease(u, 13, 6);
        return blend(width, Math.abs(verge.outer - q), weight);
      };
      const startWidth = outer(x, z),
        endWidth = outer(u, v);
      const frame = albahacaFrame((x + u) / 2, (z + v) / 2);
      const tiles = k <= 1 && z > 29 && Math.abs(frame.u) > 3.1;
      const count = tiles
        ? 2
        : Math.ceil((Math.max(startWidth, endWidth) - 0.24) / 0.54);
      const slab = (point: typeof A, d: number) => point(d, 0.132 + 0.006 * d);
      const extent = Math.max(startWidth, endWidth);
      for (let i = 0; i < count; i++) {
        const depth = (w: number, t: number) => 0.24 + ((w - 0.24) * t) / count;
        const l = depth(startWidth, i),
          r = depth(startWidth, i + 1),
          L = depth(endWidth, i),
          R = depth(endWidth, i + 1);
        const white = (Math.floor((station - length * 0.5) / 1.94) + i) % 2;
        b.quad(
          slab(A, l),
          slab(B, L),
          slab(B, R),
          slab(A, r),
          tiles
            ? white
              ? 0xd4d0bf
              : 0x89857e
            : extent > 3.44 && i >= count - 3
              ? 0xd4cfc5
              : 0xaaa79f,
        );
        b.pavement.panel(
          b.xyz.length,
          -2,
          station - length,
          station,
          l,
          L,
          r,
          R,
        );
      }
      b.quad(
        slab(A, startWidth),
        slab(B, endWidth),
        B(endWidth, -0.84),
        A(startWidth, -0.84),
        0x887d70,
      );
      if (extent > 3.5) {
        const h = k === 1 || k === 5 ? 0.42 : 0.31;
        b.quad(
          A(startWidth - 0.12, 0.13),
          B(endWidth - 0.12, 0.13),
          B(endWidth - 0.12, h),
          A(startWidth - 0.12, h),
          0x958877,
        );
        b.quad(
          A(startWidth - 0.12, h),
          B(endWidth - 0.12, h),
          B(endWidth, h),
          A(startWidth, h),
          0xe2dbcd,
        );
        b.quad(
          A(startWidth, h),
          B(endWidth, h),
          B(endWidth, 0.14),
          A(startWidth, 0.14),
          0x807367,
        );
      }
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
