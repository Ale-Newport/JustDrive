import spur from "../../core/hoya-spur.json";
import type { Batch, V } from "./world.ts";
import { rng, type Network } from "../../core/network.ts";
import { buried } from "../../core/bumps.ts";
import { at } from "../../core/light-frame.ts";
import { rosette } from "./tamaraceite.ts";
import { member } from "./matias.ts";

// Paths digitised on the 20 cm PNOA tile, in metres along the straight
// and to its east. Only the plan is observed. No construction dates,
// plant species, mast heights or underground works are inferred.
const paths = [
  [
    [1, 8.5],
    [16, 34],
    [50, 43],
    [81, 48],
  ],
  [
    [92, 8],
    [82, 25],
    [81, 48],
    [86, 64],
    [130, 68],
    [165, 65],
    ...[...spur.paths[0]].reverse(),
  ],
  ...spur.paths.slice(1),
];
const sections = paths.flatMap((row) =>
  row.slice(1).map(([v, t], i) => {
    const [u, q] = row[i],
      du = v - u,
      dq = t - q;
    return { u, q, du, dq, inverse: 1 / (du * du + dq * dq) };
  }),
);
export function clearTrack(u: number, q: number, margin: number) {
  return sections.every((s) => {
    const a = u - s.u,
      b = q - s.q;
    const t = Math.max(0, Math.min(1, (a * s.du + b * s.dq) * s.inverse));
    return (a - t * s.du) ** 2 + (b - t * s.dq) ** 2 > margin * margin;
  });
}

// Ground detail shares the existing local-terrain material. Use the same
// polylines as the ground cover to keep both wheel tracks clear.
const pathDistance = (part: typeof sections) =>
  part
    .map(
      ({ u, q, du, dq, inverse }) => `
    {
      vec2 p=lot-vec2(${u.toFixed(2)},${q.toFixed(2)}), v=vec2(${du.toFixed(2)},${dq.toFixed(2)});
      vec2 d=p-v*clamp(dot(p,v)*${inverse.toFixed(9)},0.,1.);
      path2=min(path2,dot(d,d));
    }`,
    )
    .join("");
// Approximate diffuse occlusion under the surveyed clumps using their
// ground footprints. Evaluate only the rows within reach of this pixel.
const coverShade = [195, 235, 275]
  .map((start) => {
    const end = start + 40;
    const plants = spur.cover.filter(([x]) => start <= x && x < end);
    return `if(lot.x>${start - 10}. && lot.x<${end + 10}.) {
    ${plants
      .map(
        ([x, y, r]) => `{vec2 d=lot-vec2(${x.toFixed(2)},${y.toFixed(2)});
       shade2=min(shade2,dot(d,d)*${(1 / (r * r)).toFixed(6)});}`,
      )
      .join("\n")}
  }`;
  })
  .join("\n");
export const lotFinish = `
 if(gcPosition.x>45448.&&gcPosition.x<45620.&&gcPosition.z>11830.&&gcPosition.z<12162.) {
   vec2 deltaLot=gcPosition.xz-vec2(45449.9,12130.9);
   vec2 lot=vec2(dot(deltaLot,vec2(.30869,-.95117)),dot(deltaLot,vec2(.95117,.30869)));
   float insideLot=smoothstep(7.,10.,lot.y)*(1.-smoothstep(68.,73.,lot.y))*smoothstep(-2.,5.,lot.x)*(1.-smoothstep(211.,225.,lot.x));
   float bend=max(0.,lot.x-225.);
   float outside=lot.y-.098*bend-.002*bend*bend;
   float northLot=smoothstep(195.,209.,lot.x)*(1.-smoothstep(306.,322.,lot.x))*smoothstep(6.45,8.3,outside)*(1.-smoothstep(73.,91.,lot.y));
   northLot*=smoothstep(11830.,11840.,gcPosition.z)*(1.-smoothstep(45609.,45620.,gcPosition.x));
   insideLot=max(insideLot,northLot);
   if(insideLot>0.) {
    float path2=2048.;
    if(lot.x<212.){ ${pathDistance(sections.filter((s) => s.u < 210))} }
    if(lot.x>214.){ ${pathDistance(sections.filter((s) => s.u >= 210))} }
    float grit=gcNoise(lot*vec2(.46,.79))*.44+blocks*.56;
    float debris=smoothstep(.57,.68,grit*.6+.4*layer);
    float pathLot=sqrt(path2)+.43*(cover-.5)+.28*(grit-.5);
    float track=1.-smoothstep(1.34,2.24,pathLot);
    float ruts=1.-smoothstep(.06,.39,abs(pathLot-.77));
    vec3 scree=mix(vec3(.055,.041,.035),vec3(.236,.187,.144),grit);
    scree=mix(scree,vec3(.32,.288,.253),debris*smoothstep(80.,101.,lot.x));
    scree=mix(scree,vec3(.067,.079,.025),smoothstep(.52,.76,cover)*.85);
    if(northLot>0.){
      float clod=gcNoise(lot*vec2(1.7,2.1)+blocks*.12);
      float chips=smoothstep(.68,.82,.39*grain+.21*clod+.4*gcNoise(lot*15.));
      float bed=gcNoise(vec2(.11*lot.x+.08*lot.y,lot.y*.33+grit));
      float fleck=smoothstep(.31,.76,.38*bed+.42*clod+.20*grit);
      vec3 ash=mix(vec3(.041,.033,.029),vec3(.137,.103,.081),fleck);
      ash=mix(ash,vec3(.056,.074,.023),.72*smoothstep(.49,.74,.62*cover+.38*bed));
      ash*=.42+.72*grain+.56*blocks;
      if(texel<.57){
        vec2 crust=vec2(.81*lot.x+.58*lot.y,.81*lot.y-.58*lot.x);
        float coarse=gcNoise(crust*vec2(4.,7.4)+clod*.29);
        float scaleLot=1.-smoothstep(.07,.57,texel);
        float speckleLot=gcNoise(crust*vec2(10.,17.)+vec2(.1*clod,.26*coarse));
        ash*=1.+scaleLot*(1.27*(coarse-.5)+.77*(speckleLot-.5));
        ash+=vec3(.068,.061,.045)*chips*scaleLot;
      }
      float shade2=3.;
      ${coverShade}
      ash*=.16+.84*smoothstep(.07,1.96,shade2);
      scree=mix(scree,ash,northLot);
      track*=1.-.56*smoothstep(41.,61.,lot.y);
      track*=1.-.37*northLot*(1.-smoothstep(225.,252.,lot.x));
    }
    vec3 dust=mix(vec3(.185,.14,.099),vec3(.322,.239,.159),blocks)*(.86+.14*ruts);
    ground=mix(ground,mix(scree,dust,track)*(.64+.54*grain+.36*blocks),insideLot);
    local=max(local,.92*insideLot);
   }
 }`;

const rubble = [
  0x9e8e7c, 0x897562, 0xac9f8c, 0x70685c, 0xb1a899, 0xd3c7b1, 0x706d6b,
];
function stone(
  b: Batch,
  x: number,
  y: number,
  z: number,
  r: number,
  random: () => number,
  palette = rubble,
) {
  const color = palette[Math.floor(random() * palette.length)];
  const dir = random() * 6.28,
    height = r * (0.25 + random() * 0.46);
  const corners: V[] = [],
    top: V[] = [];
  for (let i = 0; i < 5; i++) {
    const a = dir + 1.256637 * i,
      w = r * (0.68 + random() * 0.45);
    const dx = w * Math.cos(a),
      dz = 0.78 * w * Math.sin(a);
    corners.push([x + dx, y - w * 0.39, z + dz]);
    const taper = 0.34 + random() * 0.43;
    top.push([
      x + dx * taper,
      y + height * (0.45 + random() * 0.57),
      z + dz * taper,
    ]);
  }
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    if (palette === basalt)
      b.reveal(corners[i], corners[j], top[j], top[i], color, 0.12, 0.83);
    else b.quad(corners[i], corners[j], top[j], top[i], color);
    if (i > 1) b.tri(top[0], top[i - 1], top[i], color);
  }
}

export function hoyaLot(
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  quality: number,
) {
  const axis = net.point(26556, 0);
  northLot(props, net, inside, quality);
  for (const [x, z] of [
    [45488, 12121.2],
    [45588.6, 11887.6],
  ]) {
    if (!inside(x, z)) continue;
    const base = net.height(x, z);
    const p = (u: number, v: number, h: number): V => [x + u, base + h, z + v];
    props.post(p(0, 0, -1.2), p(0, 0, 0.34), 0.75, 0.71, 0x998e7f);
    props.post(p(0, 0, 0.33), p(0, 0, 15.2), 0.255, 0.122, 0x777977, 10);
    for (const y of [12.1, 13.7, 15.1]) {
      member(props, p(-1.48, 0, y), p(1.48, 0, y), 0.081, 0.072, 0x55595a);
      for (const side of [-1, 1]) {
        member(
          props,
          p(0, 0, y - 0.68),
          p(side * 1.14, 0, y),
          0.042,
          0.042,
          0x515453,
        );
        props.post(
          p(side * 1.33, 0, y),
          p(side * 1.33, 0, y + 0.34),
          0.09,
          0.075,
          0x493d34,
        );
      }
    }
  }
  // Sample groups independently of sector order and quality. Bound each
  // group to the plot and reject the track before generating geometry.
  for (let j = 0; j < 390; j++) {
    const random = rng(311941 + Math.imul(j, 41869));
    const u = 7 + random() * 207,
      q = 9 + random() * (u < 83 ? 32 : 54);
    const waste = u > 90 && u < 196 && q > 15 && q < 60;
    const size = 0.32 + random() * 0.78;
    if (!clearTrack(u, q, 3.8)) continue;
    const centre = at(u, q, axis);
    if (!inside(centre.x, centre.z)) continue;
    const count = quality === 0 ? 2 : waste ? 9 : 5;
    for (let k = 0; k < count; k++) {
      const s = u + (random() - 0.5) * 6,
        d = q + (random() - 0.5) * 5;
      if (d < 8.4 || !clearTrack(s, d, 2.49)) continue;
      const { x, z } = at(s, d, axis);
      const h = net.height(x, z) - buried(net, x, z);
      const r = size * (0.35 + random() * 0.66);
      if (waste && random() < 0.86) stone(props, x, h, z, r, random);
      else if (k === 0)
        rosette(props, x, h - 0.18, z, r + 0.27, random, quality < 2);
      else {
        const color = [0x9b8b51, 0x827747, 0x626337, 0x746d42][k % 4];
        for (let l = 0; l < 18; l++) {
          const a = random() * 6.28,
            c = Math.cos(a),
            s = Math.sin(a);
          const base: V = [x + c * r * 0.17, h - 0.18, z + s * r * 0.17];
          props.tri(
            base,
            [
              x + 0.32 * r * c - 0.036 * s,
              h + 0.12 * r,
              z + 0.32 * r * s + 0.036 * c,
            ],
            [
              x + c * r * 0.54,
              h + r * (0.18 + random() * 0.52),
              z + s * r * 0.54,
            ],
            color,
          );
        }
      }
    }
  }
}

// The road turns to the right after the crossing. Keep the dry margin
// outside the parking strip, both pedestrian routes and all the vados.
function offStreet(u: number, q: number, r: number) {
  const bend = Math.max(0, u - 225);
  return (
    q > 8.35 + 0.13 * bend + 0.002 * bend * bend + r &&
    clearTrack(u, q, r + 1.45)
  );
}

// Align the bases to the actual triangles of this open lot. A height
// sample between the five-metre grid points can leave a small rock
// hanging in the air or bury the entire tuft on the other side.
export function lotHeight(net: Network, x: number, z: number) {
  const u = Math.floor(x / 5) * 5,
    v = Math.floor(z / 5) * 5;
  const h = (a: number, b: number) => net.height(a, b) - buried(net, a, b);
  if (net.levels?.touches(u + 2.5, v + 2.5)) return h(x, z);
  const s = (x - u) / 5,
    t = (z - v) / 5;
  return (
    h(u, v) * (1 - Math.max(s, t)) +
    h(u + 5, v + 5) * Math.min(s, t) +
    (s > t ? h(u + 5, v) * (s - t) : h(u, v + 5) * (t - s))
  );
}

// Keep the vegetation in the existing instanced, wind-animated leaf
// batches. Only visit the sectors touched by the surveyed arm.
export function northScrub(net: Network, key: number, quality: number) {
  const x = Math.floor(key / 512),
    z = key % 512;
  if (!net.palmas || x < 284 || x > 285 || z < 73 || z > 75) return;
  const axis = net.point(26556, 0);
  const clumps: {
    x: number;
    y: number;
    z: number;
    scale: number;
    hue: number;
    seed: number;
  }[] = [];
  for (const [index, [u, q, r, light]] of spur.cover.entries()) {
    const centre = at(u, q, axis);
    if (Math.floor(centre.x / 160) !== x || Math.floor(centre.z / 160) !== z)
      continue;
    const random = rng(index * 4133 + 99771);
    const dark = light < 60;
    const pieces = quality === 0 ? 3 : dark ? 9 : 6;
    for (let i = 0; i < pieces; i++) {
      const angle = i * 2.39996 + 0.43 * random(),
        d = i === 0 ? 0 : r * (0.4 + 0.41 * random());
      const s = u + Math.cos(angle) * d,
        t = q + Math.sin(angle) * d;
      const scale =
        (i === 0 ? 0.69 : 0.26 + 0.32 * random()) * r * (dark ? 1 : 0.74);
      if (!offStreet(s, t, scale * 1.35)) continue;
      const p = at(s, t, axis);
      const shade = dark
        ? [0x697b4a, 0x799455, 0x869764]
        : [0xa9a668, 0x96874e, 0xaba568];
      clumps.push({
        x: p.x,
        z: p.z,
        y: lotHeight(net, p.x, p.z),
        scale,
        hue: shade[(index + i) % 3],
        seed: index * 7141 + i + 182,
      });
    }
  }
  return clumps.length ? clumps : undefined;
}

const basalt = [0x63514a, 0x817369, 0x656568, 0x5e5955, 0x51453e];
export function northLot(
  b: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  quality: number,
) {
  const axis = net.point(26556, 0);
  // Low verge cover is illustrative. Sample the same ground point at
  // every quality and sector boundary, avoiding the main tracks.
  const count = quality === 0 ? 125 : quality === 1 ? 240 : 410;
  for (let i = 0; i < count; i++) {
    const random = rng(98771 + i * 17371);
    const u = 213 + random() * 98;
    const bend = Math.max(0, u - 225);
    const q = 8.55 + 0.13 * bend + 0.002 * bend * bend + random() ** 1.7 * 49;
    const r = 0.21 + random() ** 2 * 0.79;
    if (q > 78 || !offStreet(u, q, r * 1.22)) continue;
    const p = at(u, q, axis);
    if (p.x > 45618 || p.z < 11832 || !inside(p.x, p.z)) continue;
    const { x, z } = p,
      h = lotHeight(net, x, z);
    if (i % 5 === 0) rosette(b, x, h - 0.1, z, r, random, true);
    else if (i % 5 < 3) stone(b, x, h + 0.045, z, r, random, basalt);
    else
      for (let j = 0; j < 12; j++) {
        const a = random() * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a);
        const length = r * (0.31 + 0.56 * random());
        b.tri(
          [x, h - 0.13, z],
          [
            x + 0.21 * r * c - 0.059 * s,
            h + 0.14 * r,
            z + 0.21 * r * s + 0.059 * c,
          ],
          [
            x + length * c,
            h + length * (0.62 + random() * 0.72),
            z + length * s,
          ],
          [0x8b7746, 0x62592f, 0xa8935b, 0x776738][j % 4],
        );
      }
  }
}
