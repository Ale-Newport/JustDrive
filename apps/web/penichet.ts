import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import { doblePoint, dobleAxis } from "../../core/doble-axis.ts";
import {
  penichetFrame,
  penichetSlab,
  eastLip,
  apronBounds,
  rampEdge,
  boundary,
  rims,
  rimHeight,
  penichetMarks,
  type Pair,
} from "../../core/penichet.ts";
import survey from "../../core/penichet.json";
import { paintStrokes } from "./diego.ts";
import { streetPole } from "./street-pole.ts";
import type { Batch, V } from "./world.ts";

const c = Math.cos(dobleAxis.yaw),
  s = Math.sin(dobleAxis.yaw);
export const penichetFinish = `
 if(gcPosition.x>46260.&&gcPosition.x<46390.&&gcPosition.z>10160.&&gcPosition.z<10298.){
   vec2 v=gcPosition.xz-vec2(${dobleAxis.x},${dobleAxis.z});
   vec2 r=vec2(dot(v,vec2(${c},${s})),dot(v,vec2(${-s},${c})));
   bool asphalt=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
   bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
   bool gravel=distance(vColor.rgb,vec3(.29177,.23455,.17789))<.004;
   bool yard=distance(vColor.rgb,vec3(.1746,.1559,.12744))<.004;
   if(gravel||yard){
    vec2 k=vec2(dot(r,vec2(.79,.613)),dot(r,vec2(-.613,.79)));
    float dust=gcNoise(r*.24)*.36+gcNoise(r*2.7)*.21+grain*.43;
    float scuff=gcNoise(k*vec2(.16,2.7))*.55+gcNoise(r*.39)*.45;
    float gravelSize=smoothstep(.72,.87,gcNoise(r*11.)+.16*grain);
    diffuseColor.rgb*=.49+.59*dust+.38*scuff+.32*gravelSize;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.107,.102,.097),smoothstep(.41,.78,scuff)*.53);
   }
   if(asphalt||paint){
    float axis=6.49+.025*(r.x-414.)+.00284*pow(clamp(r.x-420.,0.,48.),2.);
    axis=mix(axis,14.84+.302*(r.x-464.),smoothstep(439.,456.,r.x));
    float off=abs(r.y-axis);
    float amount=smoothstep(408.,418.,r.x)*(1.-smoothstep(494.,508.,r.x))*(1.-smoothstep(16.,21.,off));
    float traffic=abs(off-1.82);
    float side=abs(dot(r-vec2(430.45,16.34),vec2(.742,.671)));
    traffic=mix(traffic,side,smoothstep(10.,16.,r.y)*(1.-smoothstep(437.,445.,r.x)));
    float jitter=gcNoise(r*.65)*.3+grain*.36+gcNoise(r*vec2(.135,1.98))*.34;
    float tracks=1.-smoothstep(.043,.49,abs(traffic-.77+.16*(jitter-.5)));
    if(paint){
      float chip=.35*gcNoise(r*18.)+.31*grain+.34*jitter;
      float worn=.078+.155*tracks+.61*smoothstep(.57,.84,chip+.092*tracks);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.073,.073,.068),amount*worn);
    }else{
      float margin=1.-smoothstep(.08,.47,abs(off-4.74));
      diffuseColor.rgb*=1.+amount*(.29*(jitter-.51)-.15*tracks-.24*margin);
    }
   }
 }
`;

// Slice the entire junction once, including both one-way arms. Each
// station pairs consecutive boundary intersections from west to east.
// This leaves the gap open between the service aisle and the zebra.
export function penichetDeck(
  outline = boundary,
  from = 415.5,
  count = 185,
  holes: Pair[][] = [],
) {
  const loops = [outline, ...holes];
  const cuts = Array.from(
    new Set([
      ...loops.flatMap((loop) => loop.map((p) => p[0])),
      ...Array.from({ length: count }, (_, j) => from + j * 0.5),
    ]),
  ).sort((a, b) => a - b);
  const strips: {
    a: number;
    b: number;
    l: number;
    L: number;
    r: number;
    R: number;
  }[] = [];
  for (let j = 1; j < cuts.length; j++) {
    const a = cuts[j - 1],
      b = cuts[j],
      m = (a + b) * 0.5;
    const span: Pair[] = [];
    for (const loop of loops)
      for (let i = 0; i < loop.length; i++) {
        const [u, q] = loop[i],
          [x, y] = loop[(i + 1) % loop.length];
        if (u > m === x > m) continue;
        const at = (d: number) => q + ((y - q) * (d - u)) / (x - u);
        span.push([at(a), at(b)]);
      }
    span.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    for (let k = 0; k < span.length; k += 2) {
      const [l, L] = span[k],
        [r, R] = span[k + 1];
      strips.push({ a, b, l, L, r, R });
    }
  }
  return strips;
}
const deck = penichetDeck();
export function penichetScene(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  road: number,
) {
  const own = (u: number, q: number) => {
    const p = doblePoint(u, q);
    return inside(p.x, p.z);
  };
  const pos = (u: number, q: number, h = 0): V => {
    const p = doblePoint(u, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  for (const { a, b: end, l, L, r, R } of deck) {
    if (!own((a + end) * 0.5, (l + L + r + R) * 0.25)) continue;
    let x = pos(a, l),
      y = pos(end, L);
    for (
      let j = Math.floor(Math.min(l, L)) + 1;
      j <= Math.ceil(Math.max(r, R));
      j++
    ) {
      const X = pos(a, Math.max(l, Math.min(j, r))),
        Y = pos(end, Math.max(L, Math.min(j, R)));
      b.quad(x, y, Y, X, road);
      x = X;
      y = Y;
    }
  }
  // Subdivide both parking surfaces to follow the same terrain as the
  // suspension. Long triangles across the hillside cut through wheels.
  function lot(
    start: number,
    end: number,
    span: (u: number) => Pair,
    color: number,
  ) {
    const n = Math.ceil((end - start) / 0.78);
    const point = (u: number, t: number) => {
      const [l, r] = span(u);
      return pos(u, l + (r - l) * t, 0.004);
    };
    for (let i = 0; i < n; i++) {
      const a = start + ((end - start) * i) / n,
        x = start + ((end - start) * (i + 1)) / n;
      const [l, r] = span((a + x) / 2);
      if (!own((a + x) / 2, (l + r) / 2)) continue;
      let A = point(a, 0),
        B = point(x, 0);
      for (let j = 1; j <= 36; j++) {
        const C = point(x, j / 36),
          D = point(a, j / 36);
        b.quad(A, B, C, D, color);
        A = D;
        B = C;
      }
    }
  }
  lot(421, 483, apronBounds, 0x938575);
  lot(
    455,
    495,
    (u) => {
      const t = Math.max(0, Math.min(1, (u - 455) / 6, (495 - u) / 5));
      const lim = rampEdge(u) - 2.64;
      return [lim - t * (3.2 + (u - 455) * 0.587), lim];
    },
    0x746e64,
  );
  for (const [section, line] of rims.entries()) {
    const edge = line.map(([u, q], i) => {
      const normal = (a: Pair, B: Pair) => {
        const x = B[0] - a[0],
          y = B[1] - a[1],
          l = Math.hypot(x, y);
        return [y / l, -x / l];
      };
      const [x, y] = normal(line[Math.max(i - 1, 0)], line[Math.max(1, i)]),
        [X, Y] = normal(
          line[Math.min(line.length - 2, i)],
          line[Math.min(line.length - 1, i + 1)],
        );
      const div = Math.max(0.82, 1 + x * X + y * Y);
      // At the nose the two kerbs are closer together than a slab is wide.
      const local = penichetFrame(doblePoint(u, q));
      const across = local.q - eastLip;
      const onRamp = section === 2 && local.u < 6;
      // Give most of the triangular island to the crossing. Taper the
      // service-road slab behind it while keeping both kerbs continuous.
      const tip = onRamp
        ? Math.max(
            0.31,
            across < 0.1
              ? 1.54 + 0.7 * (local.u + 2.9)
              : 0.31 + 0.25 * (local.u + 3.59),
          )
        : 2.45;
      const depth =
        section === 1 && u > 447
          ? 3.48
          : section === 2
            ? Math.min(tip, u > 476 ? 2.45 : 1.86)
            : 1.86;
      const p = (d: number, h = 0) => {
        const U = u + (d * (x + X)) / div,
          Q = q + (d * (y + Y)) / div;
        if (onRamp) {
          const r = penichetFrame(doblePoint(U, Q));
          return pos(U, Q, penichetSlab(r.u, Math.max(0, r.q - eastLip)) + h);
        }
        return pos(U, Q, rimHeight(u, q, d) + h);
      };
      return { p, depth };
    });
    let station = 0;
    for (let j = 1; j < line.length; j++) {
      const [u, q] = line[j - 1],
        [x, y] = line[j],
        start = station;
      station += Math.hypot(x - u, y - q);
      if (!own((u + x) / 2, (q + y) / 2)) continue;
      const { p, depth: d } = edge[j - 1],
        { p: P, depth: D } = edge[j];
      b.quad(p(0, -0.55), P(0, -0.55), P(0, -0.018), p(0, -0.018), 0x726657);
      b.quad(p(0, -0.018), P(0, -0.018), P(0.025), p(0.025), 0xd6cbb7);
      b.quad(
        p(0.025),
        P(0.025),
        P(0.19),
        p(0.19),
        Math.floor(start * 1.41) % 2 ? 0xb5ab9d : 0xc2b7a3,
      );
      b.quad(p(0.19), P(0.19), P(0.224), p(0.224), 0x7d786b);
      const cuts =
        u > 470 && u < 487
          ? [0.224, 0.54, 0.91, 1.31, 1.68, 3.48]
          : [0.224, 3.48];
      for (let k = 1; k < cuts.length; k++) {
        const l = Math.min(d, cuts[k - 1]),
          L = Math.min(D, cuts[k - 1]),
          r = Math.min(d, cuts[k]),
          R = Math.min(D, cuts[k]);
        if (l === r && L === R) continue;
        b.quad(p(l), P(L), P(R), p(r), 0xc9c0ab);
        b.pavement.panel(b.xyz.length, -2, start, station, l, L, r, R);
      }
      b.quad(p(d), P(D), P(D, -0.94), p(d, -0.94), 0x827561);
      if (j === 1 || j === line.length - 1) {
        const f = j === 1 ? p : P,
          a = j === 1 ? d : D;
        b.quad(f(0), f(a), f(a, -0.88), f(0, -0.88), 0x8e816e);
      }
    }
  }
  paintStrokes(b, pos, own, penichetMarks);
  for (const { u, q } of survey.trees.slice(0, 4)) {
    if (!own(u, q)) continue;
    const [x, y, z] = pos(u, q, 0.16);
    b.circle(x, y, z, 0.91, 0x927c62, undefined, 16);
    b.circle(x, y + 0.008, z, 0.74, 0x5b4836, undefined, 16);
    posts.push({ x, z, radius: 0.24 });
  }
  for (const [u, q, a] of [
    [418.4, 0.74, 0.1],
    [447.4, 1.94, 0.298],
    [469.85, 9.08, 0.295],
    [493.5, 17.34, 0.29],
    [441, 14.6, 3.52],
    [478.42, 25.44, 3.43],
  ]) {
    if (!own(u, q)) continue;
    const [x, y, z] = pos(u, q, 0.126);
    posts.push({ x, z, radius: 0.097, fixture: "lamp" });
    streetPole(
      props,
      (d, h, t = 0) => {
        const p = doblePoint(
          u - d * Math.sin(a) + t * Math.cos(a),
          q + d * Math.cos(a) + t * Math.sin(a),
        );
        return [p.x, y + h, p.z];
      },
      3.4,
      8.35,
      0.098,
    );
  }
}

// Preserve the tile outlines and roof levels. Openings, colours and
// shutters are an architectural interpretation, not surveyed elevations.
const blocks = new Map([
  [463369, 102583],
  [463431, 102463],
  [463421, 102647],
  [463453, 102446],
]);
export function penichetFront(
  b: Batch,
  raw: number[],
  w: number,
  top: number,
  ground: number,
  sign: number,
  f: (a: number, h: number, d?: number) => V,
  near: boolean,
) {
  if (blocks.get(raw[1]) !== raw[2]) return false;
  const at = (a: number, h: number, d: number) => f(a, h, d * sign);
  const panel = (
    l: number,
    r: number,
    y: number,
    Y: number,
    d: number,
    c: number,
  ) => b.quad(at(l, y, d), at(r, y, d), at(r, Y, d), at(l, Y, d), c);
  const ledge = (
    l: number,
    r: number,
    y: number,
    d: number,
    D: number,
    c: number,
  ) => b.quad(at(l, y, d), at(r, y, d), at(r, y, D), at(l, y, D), c);
  const cheek = (
    x: number,
    y: number,
    Y: number,
    d: number,
    D: number,
    c: number,
  ) => b.quad(at(x, y, d), at(x, y, D), at(x, Y, D), at(x, Y, d), c);
  const storeys = Math.round(raw[0] / 31),
    base = top - 3.1 * storeys;
  const sand = 0xe6cfb0,
    stone = 0x897c70,
    coral = 0xb8614b,
    trim = 0xf9eedc,
    metal = 0x495053;
  const narrow = w < 2.1;
  panel(0, w, ground, top, 0.019, narrow || storeys === 6 ? coral : sand);
  panel(0, w, ground, base + 2.9, 0.038, stone);
  panel(0, w, top - 0.24, top, 0.088, trim);
  if (narrow) return true;
  const count = Math.max(1, Math.round(w / 3.08)),
    span = w / count;
  const p = f(0, top),
    P = f(w, top);
  const dx = (P[0] - p[0]) / w,
    dz = (P[2] - p[2]) / w;
  for (let j = 0; j < count; j++) {
    const mid = (j + 0.5) * span;
    const balcony = count >= 3 && j % 3 === 1;
    if (balcony)
      panel(
        mid - 0.45 * span,
        mid + 0.45 * span,
        base + 2.9,
        top - 0.25,
        0.052,
        0xb35e49,
      );
    for (let i = 0; i < storeys; i++) {
      const k = (i * 17 + j * 31 + raw[1] + Math.floor(10 * w)) % 47;
      const y = base + i * 3.1;
      const entry = !i && j === Math.floor(count * 0.5);
      const full = entry || (balcony && i > 0);
      const a = mid - Math.min(0.94, span * 0.316),
        z = 2 * mid - a;
      const floor = entry ? ground : full ? y + 0.19 : y + 0.93;
      const lintel = y + 2.51;
      panel(
        a - 0.115,
        z + 0.115,
        floor - 0.092,
        lintel + 0.111,
        0.108,
        0x554843,
      );
      const off = b.xyz.length;
      panel(
        a,
        z,
        floor,
        lintel,
        0.119,
        [0x364750, 0x54676e, 0x34424b, 0x47535d][k % 4],
      );
      if (b.xyz.length - off === 18) b.glazing.pane(off, dx, dz);
      if (!near) continue;
      panel(mid - 0.032, mid + 0.032, floor, lintel, 0.144, trim);
      for (const x of [a, z]) {
        cheek(x, floor, lintel, 0.125, 0.211, 0xb1a190);
        panel(x - 0.035, x + 0.035, floor, lintel, 0.215, trim);
      }
      if (!entry) {
        const shutter = k % 5 === 0 ? 1.26 : k % 4 === 0 ? 0.73 : 0.18;
        panel(
          a,
          z,
          lintel - shutter,
          lintel,
          0.165,
          k % 2 ? 0xc2b39f : 0xd9ccb8,
        );
        for (let d = 0.12; d < shutter; d += 0.129)
          panel(a, z, lintel - d, lintel - d + 0.014, 0.167, 0x978c7d);
      }
      const depth = entry ? 0.67 : full ? 0.56 : 0.29;
      const shelf = entry ? lintel + 0.11 : floor;
      panel(a - 0.15, z + 0.15, shelf - 0.113, shelf, depth, trim);
      for (const h of [shelf - 0.113, shelf])
        ledge(
          a - 0.15,
          z + 0.15,
          h,
          0.069,
          depth,
          h === shelf ? trim : 0x887563,
        );
      for (const x of [a - 0.15, z + 0.15])
        cheek(x, shelf - 0.113, shelf, 0.076, depth, stone);
      if (entry) {
        panel(a, z, y + 2.11, y + 2.19, 0.146, trim);
        panel(mid + 0.12, mid + 0.17, y + 0.77, y + 1.23, 0.172, 0xa88b5d);
        panel(a - 0.32, a - 0.17, y + 1.12, y + 1.39, 0.082, metal);
      } else if (full) {
        panel(a - 0.08, z + 0.08, floor + 0.07, floor + 0.67, 0.476, 0x566a72);
        for (const x of [a - 0.08, mid, z + 0.08])
          panel(x - 0.025, x + 0.025, floor, floor + 0.98, 0.501, metal);
        panel(a - 0.12, z + 0.12, floor + 0.95, floor + 1, 0.51, metal);
        for (const x of [a - 0.09, z + 0.09])
          cheek(x, floor + 0.95, floor + 1, 0.21, 0.51, metal);
      }
    }
  }
  return true;
}
