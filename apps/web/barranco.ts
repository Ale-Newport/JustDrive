import * as T from "three";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";
import type { Trunk } from "../../core/contact.ts";
import { reinaSlab } from "../../core/reina.ts";
import { plazaWalks } from "../../core/barranco.ts";
import survey from "../../core/reina-oeste.json";
import type { Pair } from "../../core/pilar.ts";

// The two island landings lie on the negative side of the respective
// lane axes. Keep the infill just under the ruled surface of each ramp.
export function platformLevel(x: number, z: number) {
  let h = 0.129;
  for (const walk of plazaWalks) {
    const { axis } = walk,
      u = x + 46365.48 - axis.x,
      v = z + 10128.6 - axis.z;
    const d = Math.abs(u * Math.cos(axis.yaw) + v * Math.sin(axis.yaw));
    const depth = u * Math.sin(axis.yaw) - v * Math.cos(axis.yaw) - walk.half;
    if (depth > -0.12 && depth < 1.68)
      h = Math.min(h, reinaSlab(d, Math.max(0, depth)) - 0.012);
  }
  return h;
}
export const planting = survey.gardens as Pair[][];
export const plazaFinish = `
 if(abs(gcPosition.x-46096.)<38.&&abs(gcPosition.z-10165.)<86.){
  vec2 p=gcPosition.xz-vec2(46365.48,10128.6);
  bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012||distance(vColor.rgb,vec3(.034,.044,.051))<.009;
  bool stripe=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
  float aggregate=.44*gcNoise(p*.26)+.27*gcNoise(p*1.17)+.29*grain;
  if(road||stripe){
    float edge=dot(p-vec2(-268.44,-1.28),vec2(.8167,.5771));
    float u=dot(p-vec2(-268.44,-1.28),vec2(-.5771,.8167));
    float bay=smoothstep(-1.,1.,u)*(1.-smoothstep(20.,24.,u))*(1.-smoothstep(4.,5.4,abs(edge-2.7)));
    float left=abs(p.x+292.2-.0018*pow(abs(p.y-47.),2.));
    float right=abs(dot(p-vec2(-275.16,42.57),vec2(.905,.425)));
    float loop=abs(length(p-vec2(-286.5,53.42))-6.22);
    float track=mix(min(left,right),loop,smoothstep(52.,57.,p.y));
    float sweep=(1.-smoothstep(.07,.55,abs(track-.8)))*smoothstep(0.,18.,p.y)*(1.-smoothstep(60.,67.,p.y));
    float lane=abs(length(p-vec2(-243.,-33.8))-23.6);
    float arc=1.-smoothstep(.085,.51,abs(abs(lane-1.6)-.76));
    sweep+=arc*smoothstep(-39.,-32.,p.y)*(1.-smoothstep(-10.,-7.,p.y));
    float k=smoothstep(-306.,-297.,p.x)*(1.-smoothstep(-246.,-238.,p.x))*smoothstep(-39.,-30.,p.y)*(1.-smoothstep(111.,122.,p.y));
    if(road){
      diffuseColor.rgb*=1.+k*(.68*(aggregate-.5)-.155*sweep-.09*bay);
      float stain=smoothstep(.57,.74,aggregate*.49+gcNoise(p*vec2(.54,1.31))*.51);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.033,.029,.026),k*stain*(.29+.48*bay));
      float joint=1.-smoothstep(.012,.065,abs(fract((u+1.265)/2.53)-.5)*2.53);
      diffuseColor.rgb+=vec3(.116,.104,.083)*k*bay*joint*smoothstep(.37,.73,aggregate);
    }else{
      diffuseColor.rgb*=1.-k*(.17+.54*smoothstep(.54,.77,aggregate*.59+.41*gcNoise(p*9.)));
    }
  }
  if(distance(vColor.rgb,vec3(.1845,.1248,.0482))<.009){
    float mulch=gcNoise(p*10.4);
    diffuseColor.rgb=mix(vec3(.086,.062,.032),vec3(.203,.149,.079),smoothstep(.24,.76,.58*aggregate+.42*mulch));
    diffuseColor.rgb*=.78+.49*grain;
  }
  if(distance(vColor.rgb,vec3(.571,.492,.386))<.019){
    vec2 grid=abs(fract(mat2(.86,-.51,.51,.86)*p/.68)-.5);
    float seam=smoothstep(.453,.5,max(grid.x,grid.y));
    diffuseColor.rgb*=1.+.27*(aggregate-.55)-.26*seam;
  }
 }`;

// Small clusters within garden 1300774478. These are illustrative
// details under the canopy. No trunks or new collision geometry.
export const plazaPlants = [
  [-249.18, 7.44],
  [-249.6, 8.48],
  [-249.2, 9.36],
  [-248.08, 10.19],
  [-248.37, 11.43],
  [-247.84, 5.62],
  [-247.1, 4.92],
  [-245.2, 3.98],
  [-242.72, 2.24],
  [-241.76, 2.06],
  [-240.97, 1.42],
  [-239.12, 1.57],
  [-237.72, 0.69],
  [-237.03, 1.29],
  [-236.02, 1.68],
  [-235.91, 2.7],
];
function undergrowth(
  b: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h?: number) => V,
  quality: number,
) {
  for (const [i, [x, z]] of plazaPlants.entries()) {
    if (!own(x, z)) continue;
    const [X, Y, Z] = pos(x, z, 0.12);
    const count = quality ? 19 : 8;
    for (let j = 0; j < count; j++) {
      const a = i * 8.46 + j * 2.39996;
      const t = (j + 0.5) / count;
      const size = 0.68 + 0.25 * Math.sin(a * 7.12) + 0.12 * Math.cos(x * 7);
      const c = Math.cos(a),
        s = Math.sin(a);
      const w = (0.027 + 0.024 * t) * size;
      const reach = (0.46 - 0.31 * t) * size;
      const high = (0.18 + 0.41 * t) * size;
      const point = (d: number, q: number, h: number): V => [
        X + c * d * reach - s * q * w,
        Y + h * high,
        Z + s * d * reach + c * q * w,
      ];
      const root = point(0.03, 0, -0.11);
      const tip = point(1, 0.1, 0.54 + 0.66 * t);
      const mid = point(0.57, 0, 0.81);
      for (const dir of [-1, 1]) {
        const edge = point(0.56, dir, 0.69);
        const outer = j % 6 === 0 && t < 0.41;
        b.tri(
          root,
          edge,
          mid,
          outer ? 0x796842 : dir === 1 ? 0x414f33 : 0x53673e,
        );
        b.tri(
          mid,
          edge,
          tip,
          outer ? 0xa38a54 : dir === 1 ? 0x758749 : 0x85995a,
        );
      }
    }
  }
}

export function plazaFurniture(
  b: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h?: number) => V,
  posts: Trunk[],
  quality: number,
) {
  undergrowth(b, own, pos, quality);
  const pole = (p: V, radius: number) =>
    posts.push({ x: p[0], z: p[2], radius });
  const frame = (u: number, v: number, dir: number, h: number) => {
    const [x, y, z] = pos(u, v, h);
    return (s: number, q: number, t: number): V => [
      x + s * Math.cos(dir) - q * Math.sin(dir),
      y + t,
      z + s * Math.sin(dir) + q * Math.cos(dir),
    ];
  };
  const [a, d] = survey.stop;
  // Face the approaching eastbound lane. Set the canopy level once,
  // leaving the platform and tactile paving on the surveyed street grade.
  if (own(a, d)) {
    const p = frame(a - 1.04, d + 0.47, 0.46, 0.135);
    const beam = (
      s: number,
      e: number,
      q: number,
      h: number,
      w: number,
      r: number,
      col: number,
    ) => member(b, p(s, q, h), p(e, q, h), w, r, col);
    const upright = (s: number, q: number, h: number, w: number, c: number) => {
      member(b, p(s, q, -0.085), p(s, q, h), w, w, c);
      pole(p(s, q, 0), w * 0.69);
    };
    for (const s of [-1.76, -0.62, 0.62, 1.76]) {
      upright(s, 0.6, 2.4, 0.079, 0x3f5558);
      beam(s - 0.116, s + 0.116, 0.6, 0.07, 0.19, 0.14, 0x657376);
      member(b, p(s, 0.59, 1.93), p(s, -0.45, 2.36), 0.061, 0.075, 0x596562);
    }
    const glass = (s: number, e: number, q: number, Q: number) => {
      const index = b.xyz.length;
      b.quad(
        p(s, q, 0.2),
        p(e, Q, 0.2),
        p(e, Q, 2.23),
        p(s, q, 2.23),
        0x6a8b8d,
      );
      if (b.xyz.length - index === 18)
        b.glazing.pane(
          index,
          Math.cos(0.46 + Math.atan2(Q - q, e - s)),
          Math.sin(0.46 + Math.atan2(Q - q, e - s)),
        );
      for (const h of [0.22, 1.04, 1.13, 2.22])
        member(
          b,
          p(s, q, h),
          p(e, Q, h),
          0.034,
          0.036,
          h === 1.04 ? 0xf9bd29 : 0xc2cdbe,
        );
    };
    glass(-1.76, -0.62, 0.6, 0.6);
    glass(0.62, 1.76, 0.6, 0.6);
    glass(1.76, 1.76, 0.6, -0.46);
    upright(1.76, -0.46, 2.33, 0.06, 0x47555b);
    beam(-1.96, 1.96, -0.065, 2.35, 1.81, 0.12, 0x96a8a7);
    for (let j = 0; j < 7; j++) {
      const q = -0.96 + j * 0.286;
      beam(-1.94, 1.94, q, 2.435 - 0.056 * q * q, 0.29, 0.052, 0xb6c4be);
    }
    beam(-1.99, 1.99, -1.01, 2.36, 0.097, 0.192, 0x17778e);
    beam(-1.97, 1.97, -1.018, 2.295, 0.105, 0.043, 0xf5c442);
    for (const s of [-1.23, 0.76]) {
      member(b, p(s, 0.24, 0.05), p(s, 0.24, 0.49), 0.079, 0.12, 0x34434a);
      member(b, p(s, -0.055, 0.45), p(s, 0.57, 0.45), 0.09, 0.076, 0x34434a);
    }
    for (let i = 0; i < 5; i++) {
      beam(-1.58, 1.13, 0.061 + 0.103 * i, 0.516, 0.093, 0.052, 0xac7350);
      if (i < 3)
        beam(-1.58, 1.13, 0.53, 0.73 + 0.101 * i, 0.042, 0.087, 0x996547);
    }
    const s = -2.56;
    upright(s, -0.49, 3.04, 0.086, 0x1d526a);
    const sign = (t: number, u: number, h: number): V => p(s + t, -0.49 + u, h);
    for (const [h, w, r, c] of [
      [2.78, 0.74, 0.62, 0x185684],
      [3.128, 0.74, 0.074, 0xf2bd29],
      [1.56, 0.36, 0.78, 0x24465f],
      [1.56, 0.315, 0.706, 0xece9d9],
    ]) {
      member(
        b,
        sign(0, -w / 2, h),
        sign(0, w / 2, h),
        h === 1.56 && w < 0.34 ? 0.135 : 0.107,
        r,
        c,
      );
    }
    // Local stop number. The small strokes below suggest the timetable,
    // without assigning a line or an operating schedule.
    for (let j = 0; j < 3; j++) {
      const pt = (i: number, k: number) =>
        sign(-0.066, -0.324 + j * 0.234 + 0.168 * i, 2.974 - 0.184 * k);
      for (const [i, k, I, K] of [
        [0, 0, 1, 0],
        [0, 1, 1, 1],
        [0, 2, 1, 2],
        [0, 0, 0, 1],
        [1, 1, 1, 2],
        ...(j === 2
          ? [
              [1, 0, 1, 1],
              [0, 1, 0, 2],
            ]
          : []),
      ])
        member(b, pt(i, k), pt(I, K), 0.031, 0.034, 0xfffcde);
    }
    for (let j = 0; j < 9; j++)
      member(
        b,
        sign(-0.075, -0.13, 1.846 - 0.068 * j),
        sign(-0.075, j % 3 === 0 ? 0.092 : 0.119, 1.846 - 0.068 * j),
        0.015,
        j === 0 ? 0.044 : 0.017,
        0x325c71,
      );
  }
  // Boarding strip on the platform. Kerb ramps carry their own studs.
  if (own(a, d)) {
    const pad = (s: number, q: number, h: number) =>
      pos(
        a - 1.04 + s * Math.cos(0.46) - q * Math.sin(0.46),
        d + 0.47 + s * Math.sin(0.46) + q * Math.cos(0.46),
        h,
      );
    for (let j = 0; j < 7; j++) {
      const s = -1.85 + j * 0.52;
      member(
        b,
        pad(s - 0.25, -0.951, 0.15),
        pad(s + 0.25, -0.951, 0.15),
        0.412,
        0.027,
        0xc99465,
      );
      if (quality)
        for (let k = 0; k < 4; k++)
          member(
            b,
            pad(s - 0.212, -1.1 + k * 0.1, 0.169),
            pad(s + 0.212, -1.1 + k * 0.1, 0.169),
            0.031,
            0.014,
            0xdbae78,
          );
    }
  }
  const [x, z] = survey.post;
  if (own(x, z)) {
    const f = frame(x, z, 1.17, 0.143);
    pole(f(0, 0, 0), 0.245);
    for (const [h, H, w, color] of [
      [-0.16, 0.061, 0.543, 0x444846],
      [0.061, 0.19, 0.507, 0x363c3d],
      [0.19, 0.237, 0.505, 0xb48422],
      [0.237, 1.31, 0.48, 0xe4aa22],
      [1.31, 1.352, 0.492, 0xb27b17],
      [1.352, 1.392, 0.527, 0xf6b826],
      [1.392, 1.427, 0.492, 0xd19315],
      [1.427, 1.46, 0.44, 0xf7ba27],
      [1.46, 1.481, 0.336, 0xf1ba34],
    ]) {
      const count = quality ? 32 : 12;
      for (let j = 0; j < count; j++) {
        const side = (k: number, t: number) =>
          f(
            Math.cos((k * 2 * Math.PI) / count) * w * 0.5,
            Math.sin((k * 2 * Math.PI) / count) * w * 0.5,
            t,
          );
        b.quad(side(j, h), side(j + 1, h), side(j + 1, H), side(j, H), color);
        b.tri(f(0, 0, H), side(j + 1, H), side(j, H), color);
      }
    }
    member(
      b,
      f(-0.15, -0.244, 1.2),
      f(0.15, -0.244, 1.2),
      0.046,
      0.072,
      0x1f292f,
    );
    member(
      b,
      f(-0.173, -0.227, 1.27),
      f(0.173, -0.227, 1.27),
      0.083,
      0.04,
      0x335875,
    );
    if (quality) {
      const strip = (
        a: number,
        h: number,
        c: number,
        H: number,
        q: number,
        w: number,
        color: number,
      ) => member(b, f(a, q, h), f(c, q, H), w, w, color);
      // Recessed collection panel, hinge, lock, post slot and envelope.
      for (const [w, h, q, col] of [
        [0.28, 0.39, -0.224, 0x8e611b],
        [0.254, 0.362, -0.233, 0xdda223],
        [0.17, 0.145, -0.243, 0x294257],
        [0.149, 0.128, -0.253, 0xf0e3c9],
      ])
        member(b, f(-w / 2, q, 0.733), f(w / 2, q, 0.733), 0.023, h, col);
      strip(-0.11, 0.6, -0.11, 0.84, -0.254, 0.012, 0xaa7118);
      strip(0.101, 0.684, 0.101, 0.72, -0.251, 0.024, 0x494e4e);
      for (const s of [-1, 1]) {
        strip(s * 0.091, 1.077, 0, 1.002, -0.239, 0.011, 0x253c53);
        strip(s * 0.091, 1.077, s * 0.091, 0.969, -0.23, 0.011, 0x253c53);
        strip(0, 0.969, s * 0.091, 0.969, -0.238, 0.012, 0x253c53);
      }
      for (let j = 0; j < 4; j++)
        strip(
          -0.052,
          0.776 - j * 0.025,
          0.053,
          0.776 - j * 0.025,
          -0.269,
          0.006,
          0x47535b,
        );
      strip(-0.166, 1.254, 0.166, 1.254, -0.273, 0.024, 0xfed065);
    }
  }
  // Low rims stay outside the carriageway and follow the ground at
  // metre intervals instead of spanning the full length of the garden.
  for (const [i, ring] of planting.entries())
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j],
        c = ring[(j + 1) % ring.length],
        n = Math.ceil(Math.hypot(a[0] - c[0], a[1] - c[1]));
      for (let k = 0; k < n; k++) {
        const pt = (t: number, h: number) =>
          pos(
            a[0] + ((c[0] - a[0]) * t) / n,
            a[1] + ((c[1] - a[1]) * t) / n,
            h,
          );
        const p = pt(k + 0.5, 0);
        if (!own(p[0] - 46365.48, p[2] - 10128.6)) continue;
        const h = i ? 0.16 : 0.11;
        member(
          b,
          pt(k, h),
          pt(k + 1, h),
          0.156,
          0.128,
          i ? 0x948b74 : 0xcebc9d,
        );
      }
    }
  for (const [x, z, dir] of [
    [-251.54, -30, 0.58],
    [-243.13, -25, 0.58],
    [-227.85, -24.91, -1.03],
    [-290.88, 101.27, 0.26],
  ]) {
    if (!own(x, z)) continue;
    const f = frame(x, z, dir, 0.132);
    for (const s of [-0.69, 0.69]) {
      member(b, f(s, -0.17, -0.1), f(s, -0.17, 0.49), 0.073, 0.086, 0x3d4743);
      member(b, f(s, -0.18, 0.39), f(s, 0.211, 0.93), 0.061, 0.055, 0x3d4743);
    }
    for (let j = 0; j < 5; j++) {
      member(
        b,
        f(-0.92, -0.27 + j * 0.105, 0.47),
        f(0.92, -0.27 + j * 0.105, 0.47),
        0.095,
        0.055,
        0xa26b47,
      );
      if (j < 3)
        member(
          b,
          f(-0.92, 0.17, 0.68 + j * 0.116),
          f(0.92, 0.17, 0.68 + j * 0.116),
          0.053,
          0.104,
          0xb48561,
        );
    }
  }
}

export function plazaRoof(b: Batch, raw: number[], top: number, near: boolean) {
  if (raw[1] !== 460777 || raw[2] !== 100944 || raw.length !== 21) return false;
  const ring: V[] = Array.from({ length: 10 }, (_, i) => [
    raw[2 * i + 1] / 10,
    top,
    raw[2 * i + 2] / 10,
  ]);
  const join: V = [
    ring[8][0] * 0.48 + ring[7][0] * 0.52,
    top,
    ring[8][2] * 0.48 + ring[7][2] * 0.52,
  ];
  const facets = [
    [0, 1, 2, 9],
    [9, 2, 3, 8],
    [8, 3, 4, 10],
    [10, 4, 5, 6, 7],
  ];
  const roof = (points: V[], color: number) => {
    const outline = points.map((p) => new T.Vector2(p[0], p[2]));
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(outline, []))
      b.tri(points[i], points[k], points[j], color);
  };
  for (const [i, f] of facets.entries()) {
    const [r, g, h] = survey.flights[0].rgb[i];
    roof(
      f.map((j) => ring[j] ?? join),
      (r << 16) + (g << 8) + h,
    );
  }
  if (near) {
    const raised = (a: V, h: number): V => [a[0], top + h, a[2]];
    for (const [i, a] of ring.entries()) {
      const c = ring[(i + 1) % ring.length];
      member(b, raised(a, 0.19), raised(c, 0.19), 0.19, 0.417, 0xe4dace);
      member(b, raised(a, 0.417), raised(c, 0.417), 0.24, 0.058, 0xf2e5ce);
    }
    for (const [i, j] of [
      [2, 9],
      [3, 8],
      [4, 10],
    ])
      member(
        b,
        raised(ring[i], 0.096),
        raised(ring[j] ?? join, 0.096),
        0.14,
        0.198,
        0xb6a69a,
      );
  }
  for (const [i, r] of survey.roofs.entries()) {
    const pts = r.map(([u, v]): V => [46365.48 + u, top + 3.1, 10128.6 + v]);
    roof(pts, i < 2 ? 0xa1644f : 0xb77158);
    for (const [j, a] of pts.entries()) {
      const c = pts[(j + 1) % pts.length],
        ground = (v: V): V => [v[0], top, v[2]];
      b.quad(a, c, ground(c), ground(a), j % 3 === 1 ? 0xbb8665 : 0xe3d9c6);
      if (!near) continue;
      member(b, a, c, 0.17, 0.19, 0xece2d2);
      const l = Math.hypot(c[0] - a[0], c[2] - a[2]);
      if (l < 2.1) continue;
      const p = (s: number, h: number): V => [
        a[0] + (s * (c[0] - a[0])) / l,
        top + h,
        a[2] + (s * (c[2] - a[2])) / l,
      ];
      if (j === 0)
        member(b, p(0.45, 1.06), p(1.46, 1.06), 0.124, 2.12, 0x566162);
      else
        for (let k = 0; k < 5; k++)
          member(
            b,
            p(0.43, 2.08 + k * 0.091),
            p(1.32, 2.08 + k * 0.091),
            0.142,
            0.069,
            0x555652,
          );
    }
  }
  return true;
}
