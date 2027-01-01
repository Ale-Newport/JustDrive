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
    [196, 37],
    [205, 11],
  ],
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
const pathDistance = sections
  .map(
    ({ u, q, du, dq, inverse }) => `
    {
      vec2 p=lot-vec2(${u.toFixed(1)},${q.toFixed(1)}), v=vec2(${du.toFixed(1)},${dq.toFixed(1)});
      vec2 d=p-v*clamp(dot(p,v)*${inverse.toFixed(9)},0.,1.);
      path2=min(path2,dot(d,d));
    }`,
  )
  .join("");
export const lotFinish = `
 if(gcPosition.x>45448.&&gcPosition.x<45595.&&gcPosition.z>11904.&&gcPosition.z<12162.) {
   vec2 deltaLot=gcPosition.xz-vec2(45449.9,12130.9);
   vec2 lot=vec2(dot(deltaLot,vec2(.30869,-.95117)),dot(deltaLot,vec2(.95117,.30869)));
   float insideLot=smoothstep(7.,10.,lot.y)*(1.-smoothstep(68.,73.,lot.y))*smoothstep(-2.,5.,lot.x)*(1.-smoothstep(211.,225.,lot.x));
   if(insideLot>0.) {
    float path2=2048.;
    ${pathDistance}
    float grit=gcNoise(lot*vec2(.46,.79))*.44+blocks*.56;
    float debris=smoothstep(.57,.68,grit*.6+.4*layer);
    float pathLot=sqrt(path2)+.43*(cover-.5)+.28*(grit-.5);
    float track=1.-smoothstep(1.34,2.24,pathLot);
    float ruts=1.-smoothstep(.06,.39,abs(pathLot-.77));
    vec3 scree=mix(vec3(.055,.041,.035),vec3(.236,.187,.144),grit);
    scree=mix(scree,vec3(.32,.288,.253),debris*smoothstep(80.,101.,lot.x));
    scree=mix(scree,vec3(.067,.079,.025),smoothstep(.52,.76,cover)*.85);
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
) {
  const color = rubble[Math.floor(random() * rubble.length)];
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
    b.quad(corners[i], corners[j], top[j], top[i], color);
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
