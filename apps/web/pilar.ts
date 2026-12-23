import type * as T from "three";
import { buildPalms } from "./palms.ts";
import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import {
  pilarPoint,
  pilarBoundary,
  pilarRims,
  pilarMarks,
  type Pair,
} from "../../core/pilar.ts";
import { penichetDeck } from "./penichet.ts";
import { paintStrokes } from "./diego.ts";
import { streetPole } from "./street-pole.ts";
import type { Batch, V } from "./world.ts";

export const pilarFinish = `
 if(abs(gcPosition.x-46365.48)<46.&&abs(gcPosition.z-10150.)<46.){
  vec2 p=gcPosition.xz-vec2(46365.48,10128.6);
  bool roadSurface=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
  bool mark=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
  if(roadSurface||mark){
    float lane=p.y>8.&&p.x<4.?p.x+3.26+.269*(p.y-20.)+.0024*pow(max(p.y-44.,0.),2.):p.x<0.?p.y+9.87-.0125*pow(max(p.x+26.,0.),2.):.819*(p.y-.716*p.x+6.5);
    float jitter=.34*gcNoise(p*.59)+.47*gcNoise(p*.16)+.19*grain;
    float sweep=mix(abs(length(p)-6.19),abs(abs(lane)-1.81),smoothstep(7.5,12.,length(p)));
    float dark=1.-smoothstep(.064,.49,abs(sweep-.79+.14*(jitter-.5)));
    float stain=.25*gcNoise(p*.14)+.49*gcNoise(p*.72)+.26*grain;
    float fade=smoothstep(-36.,-26.,p.x)*(1.-smoothstep(21.,29.,p.x))*(1.-smoothstep(52.,62.,p.y));
    if(roadSurface){
      float seal=smoothstep(.71,.81,stain);
      float shoulder=smoothstep(3.,4.7,abs(lane))*smoothstep(10.,17.,length(p));
      diffuseColor.rgb*=1.+fade*(.38*(jitter-.51)-.15*dark-.16*seal+.22*(stain-.48));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.109,.092,.073),shoulder*fade*(.12+.32*grain));
    }else{
      float loss=smoothstep(.61,.86,.27*stain+.32*grain+.41*gcNoise(p*17.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.086,.08,.072),fade*(.07+.15*dark+.61*loss));
    }
  }
  if(distance(vColor.rgb,vec3(.52099,.27890,.19120))<.009 ||distance(vColor.rgb,vec3(.41788,.38133,.30947))<.008){
    vec2 g=mat2(.798,-.603,.603,.798)*p*vec2(2.49,3.98);
    float cut=min(abs(fract(g.x)-.5),abs(fract(g.y)-.5));
    float seam=(1.-smoothstep(.02,.068,cut))*(1.-smoothstep(.068,.6,length(fwidth(g))));
    diffuseColor.rgb*=.79+.25*hash2(floor(g+.5))+.17*gcNoise(p*2.)-.28*seam;
  }
 }
`;
const deck = penichetDeck(pilarBoundary, -35, 124);
function pave(points: Pair[]) {
  const start = Math.floor(Math.min(...points.map(([x]) => x)));
  const end = Math.ceil(Math.max(...points.map(([x]) => x)));
  return penichetDeck(points, start, (end - start) * 2 + 1);
}
const plaza = pave([
  [-13.3, -13.19],
  [-6.93, -19.14],
  [0.86, -23.82],
  [12.68, -17.29],
  [14.5, -13.6],
  [30.15, -3],
  [26, 1.3],
  [10.61, -8.22],
  [5.01, -11.22],
  [-4.67, -14.5],
]);
const patch = pave([
  [-43.51, 2.38],
  [-21.45, 1.75],
  [-13.52, 4.14],
  [-10.6, 10.43],
  [-11.53, 18.42],
  [-14.28, 30.23],
  [-22.54, 57.18],
  [-35, 44.4],
]);
const lots = pave([
  [10.15, 10.27],
  [27.58, 28.96],
  [33.68, 44.25],
  [16.29, 49.17],
  [1.35, 27.7],
  [0.7, 21.7],
  [3.58, 19.01],
]);
const bays: { a: Pair; b: Pair; width: number }[] = [];
for (let j = 0; j <= 9; j++) {
  const x = 14.1 + 1.481 * j,
    z = 12.13 + 1.873 * j;
  bays.push({ a: [x, z], b: [x - 3.57, z + 2.812], width: 0.108 });
  bays.push({ a: [x - 3.7, z + 2.67], b: [x - 3.43, z + 3.04], width: 0.151 });
}
for (const x of [-32.91, -27.86, -22.79]) {
  bays.push(
    { a: [x, -15.39], b: [x, -13.43], width: 0.143 },
    { a: [x - 0.27, -13.43], b: [x + 0.27, -13.43], width: 0.127 },
  );
}
export function pilarScene(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  road: number,
  group: T.Group,
  quality: number,
  sway: T.Uniform<T.Vector3>,
) {
  const own = (u: number, v: number) => inside(u + 46365.48, v + 10128.6);
  const pos = (u: number, v: number, h = 0): V => {
    const { x, z } = pilarPoint(u, v);
    return [x, net.height(x, z) + h, z];
  };
  // Limit interpolation error over the change in slope at the three throats.
  function surface(rows: typeof deck, color: number, h = 0) {
    for (const { a, b: end, l, L, r, R } of rows) {
      if (!own((a + end) * 0.5, (l + L + r + R) * 0.25)) continue;
      let x = pos(a, l, h),
        y = pos(end, L, h);
      for (
        let j = Math.floor(Math.min(l, L) * 2) + 1;
        j <= Math.ceil(Math.max(r, R) * 2);
        j++
      ) {
        const X = pos(a, Math.max(l, Math.min(j * 0.5, r)), h),
          Y = pos(end, Math.max(L, Math.min(j * 0.5, R)), h);
        b.quad(x, y, Y, X, color);
        x = X;
        y = Y;
      }
    }
  }
  surface(deck, road);
  surface(lots, 0x59595a, -0.012);
  surface(plaza, 0xbf9079, 0.116);
  surface(patch, 0x877761, 0.006);
  paintStrokes(b, pos, own, pilarMarks);
  paintStrokes(b, pos, own, bays);
  for (const [k, line] of pilarRims.entries()) {
    const normal = (a: Pair, b: Pair) => {
      const x = b[0] - a[0],
        z = b[1] - a[1],
        l = Math.hypot(x, z);
      return [z / l, -x / l];
    };
    const corners = line.map(([x, z], i) => {
      const [u, v] = normal(line[Math.max(0, i - 1)], line[Math.max(1, i)]),
        [U, V] = normal(
          line[Math.min(line.length - 2, i)],
          line[Math.min(line.length - 1, i + 1)],
        );
      const d = Math.max(1.09, 1 + u * U + v * V);
      let depth = k === 0 ? 2.79 : k === 1 ? 3.62 : k === 3 ? 1.86 : 1.75;
      if (k === 2 && x < 7.6 && z > 10.23) depth = 1.36;
      const corner = (s: number, h = 0) =>
        pos(
          x + ((u + U) * s) / d,
          z + ((v + V) * s) / d,
          0.134 + 0.018 * Math.min(s, 1) + h,
        );
      return { corner, depth };
    });
    let running = 0;
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j];
      running += Math.hypot(x - u, z - v);
      if (!own((x + u) / 2, (z + v) / 2)) continue;
      const { corner: a, depth: d } = corners[j - 1],
        { corner: c, depth: D } = corners[j];
      b.quad(a(0, -0.32), c(0, -0.32), c(0, -0.018), a(0, -0.018), 0x72685b);
      b.quad(a(0, -0.018), c(0, -0.018), c(0.033), a(0.033), 0xd6cdbd);
      b.quad(
        a(0.033),
        c(0.033),
        c(0.194),
        a(0.194),
        Math.floor(running / 0.81) % 2 ? 0xb7af9f : 0xc2b7a5,
      );
      b.quad(a(0.194), c(0.194), c(0.23), a(0.23), 0x756f60);
      for (let i = 0; i < 5; i++) {
        const l = 0.23 + ((d - 0.23) * i) / 5,
          L = 0.23 + ((D - 0.23) * i) / 5;
        b.quad(
          a(l),
          c(L),
          c(L + (D - 0.23) / 5),
          a(l + (d - 0.23) / 5),
          k === 1 && x > 12 ? 0xaaa79f : 0xada698,
        );
      }
      b.quad(a(d), c(D), c(D, -0.51), a(d, -0.51), 0x847966);
      // Asphalt-coloured drainage channel. Keep it within the kerb.
      if (k !== 2 || z < 9) {
        b.quad(
          a(-0.23, -0.12),
          c(-0.23, -0.12),
          c(-0.008, -0.124),
          a(-0.008, -0.124),
          0x555351,
        );
      }
    }
  }
  for (const [u, v, a] of [
    [-1.11, -10.04, 1.86],
    [-9.26, 23.44, -0.24],
    [4.63, 12.12, 3.14],
    [22.48, 13.71, -1.03],
    [-26.18, -15.91, 1.58],
    [-15.49, 49.84, 0.22],
  ]) {
    if (!own(u, v)) continue;
    const [x, y, z] = pos(u, v, 0.134);
    streetPole(
      props,
      (d, h, t = 0) => [
        x + d * Math.cos(a) - t * Math.sin(a),
        y + h,
        z + d * Math.sin(a) + t * Math.cos(a),
      ],
      3.3,
      8.48,
      0.105,
    );
    posts.push({ x, z, radius: 0.1, fixture: "lamp" });
  }
  const palms: Parameters<typeof buildPalms>[2] = [];
  for (const [i, [u, v, h, radius]] of [
    [11.76, -7.31, 5.69, 3.8],
    [15.91, -4.76, 6.11, 3.3],
    [7.54, 12.21, 4.36, 2.4],
    [1.34, 48.95, 4.52, 2.6],
    [5.06, -26.44, 6.36, 3.79],
    [-22.4, -24.83, 6.44, 3.34],
    [-3.4, -34.2, 5.67, 3.08],
    [19.43, -30.31, 6.13, 3.91],
    [-32, -32, 6.14, 3.28],
  ].entries()) {
    if (!own(u, v)) continue;
    const [x, y, z] = pos(u, v);
    palms.push({
      node: -7100 - i,
      x,
      y: y - 0.06,
      z,
      estimate: { height: h, radius },
    });
    posts.push({ x, z, radius: 0.14 + radius * 0.029 });
  }
  buildPalms(group, props, palms, quality, sway);
  // The north side follows the angled apron visible in the orthophoto.
  // Heights and planting on the bank are illustrative.
  const corners: Pair[] = [
    [-4.8, -15.21],
    [1.89, -21.49],
    [8.95, -23.9],
    [16.02, -17.88],
    [22.6, -14.13],
  ];
  for (let i = 1; i < corners.length; i++) {
    const [x, z] = corners[i - 1],
      [u, v] = corners[i],
      l = Math.hypot(u - x, v - z);
    const c = (u - x) / l,
      s = (v - z) / l;
    const n = Math.ceil(l / 0.65);
    for (let j = 0; j < n; j++) {
      const A = (j * l) / n,
        B = ((j + 1) * l) / n;
      if (!own(x + c * A, z + s * A)) continue;
      const g = (a: number, d: number, h: number) =>
        pos(x + a * c + d * s, z + a * s - d * c, h);
      for (let k = 0; k < 4; k++) {
        const d = k * 0.62,
          h = 0.14 + 0.174 * k;
        b.quad(
          g(A, d, h - 0.31),
          g(B, d, h - 0.31),
          g(B, d, h),
          g(A, d, h),
          0x897666,
        );
        b.quad(
          g(A, d, h),
          g(B, d, h),
          g(B, d + 0.075, h),
          g(A, d + 0.075, h),
          0xdec7ae,
        );
        b.quad(
          g(A, d + 0.075, h),
          g(B, d + 0.075, h),
          g(B, d + 0.62, h),
          g(A, d + 0.62, h),
          j % 3 ? 0xab9d8e : 0x9d8b7c,
        );
      }
      b.quad(
        g(A, 2.48, 0.662),
        g(B, 2.48, 0.662),
        g(B, 2.48, -0.41),
        g(A, 2.48, -0.41),
        0x726658,
      );
    }
  }
  // Small clumps leave clear sight lines over the descending park.
  let seed = 2179;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let j = 0; j < 147; j++) {
    const u = rand() * 82 - 43,
      v = -16.1 - rand() * 25;
    const h = 0.29 + rand() * 0.84;
    if (!own(u, v) || (u > -8 && u < 29 && v > -27) || (u < -17 && v > -19.5))
      continue;
    const [x, y, z] = pos(u, v);
    const count = quality > 0 ? 18 : 8;
    for (let i = 0; i < count; i++) {
      const a = 2.399 * i + u,
        c = Math.cos(a),
        s = Math.sin(a),
        l = h * (0.36 + (0.74 * i) / count);
      const tip = h * (1.12 - (0.69 * i) / count);
      const p = (t: number, d: number): V => [
        x + l * t * c + s * d,
        y - 0.13 + tip * t + 0.31 * h * Math.sin(Math.PI * t),
        z + l * t * s - c * d,
      ];
      const col = [0x747439, 0x84834a, 0x52654a, 0x697149, 0x374733][
        (j + i) % 5
      ];
      props.tri(p(0, 0), p(0.41, 0.1 * h), p(0.41, -0.1 * h), col);
      props.tri(
        p(0.41, 0.1 * h),
        p(1, 0),
        p(0.41, -0.1 * h),
        i % 4 ? col : 0x999451,
      );
    }
  }
  // Low dark stone border of the triangular footprint.
  for (const [x, z, u, v] of [
    [-42, 4, -18.48, 4],
    [-18.48, 4, -14.8, 11],
    [-14.8, 11, -22.11, 38.91],
    [-22.11, 38.91, -25, 46],
  ]) {
    const l = Math.hypot(u - x, v - z),
      c = (u - x) / l,
      s = (v - z) / l;
    const n = Math.ceil(l / 0.84);
    for (let j = 0; j < n; j++) {
      const left = (j * l) / n,
        right = ((j + 1) * l) / n;
      if (!own(x + left * c, z + left * s)) continue;
      const pt = (t: number, d: number, h: number) =>
        pos(x + t * c - d * s, z + t * s + d * c, h);
      for (const d of [0, 0.28])
        for (let k = 0; k < 3; k++) {
          const C = k * 0.232;
          props.quad(
            pt(left, d, C - 0.09),
            pt(right, d, C - 0.09),
            pt(right, d, C + 0.14),
            pt(left, d, C + 0.14),
            [0x675a4e, 0x766858, 0x726459, 0x5e5952][(j * 3 + k) % 4],
          );
        }
      props.quad(
        pt(left, -0.027, 0.61),
        pt(right, -0.027, 0.61),
        pt(right, 0.307, 0.61),
        pt(left, 0.307, 0.61),
        0xb6a38c,
      );
    }
  }

  // Three yield faces. Their setback, pole height and finish are estimates.
  for (const [u, v, a] of [
    [4.83, 10.42, -1.278],
    [-11.06, 1.25, 0.737],
    [10.73, -4.96, -2.548],
  ]) {
    if (!own(u, v)) continue;
    const [x, y, z] = pos(u, v, 0.136),
      c = Math.cos(a),
      s = Math.sin(a);
    const f = (t: number, d: number, h: number): V => [
      x + t * c - d * s,
      y + h,
      z + t * s + d * c,
    ];
    props.beam(f(0, 0, -0.18), f(0, 0, 2.79), 0.053, 0x686f74);
    const sign = (t: number, r: number, col: number) =>
      props.tri(
        f(t, -r, 2.56 + r * 0.576),
        f(t, r, 2.56 + r * 0.576),
        f(t, 0, 2.56 - r * 1.155),
        col,
      );
    sign(-0.048, 0.491, 0x8b908e);
    sign(-0.053, 0.466, 0xcd2e23);
    sign(-0.06, 0.332, 0xf5f2e7);
    posts.push({ x, z, radius: 0.061, fixture: "yield" });
  }
}
