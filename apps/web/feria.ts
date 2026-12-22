import type { Mark } from "../../core/markings.ts";
import { parkingArea } from "./feria-grounds.ts";
import {
  approaches,
  corner,
  feria,
  feriaMarks,
  kerb,
  lip,
  panels,
  mixPoint,
  radial,
  ramp,
} from "../../core/feria.ts";
import { rng, type Network, type Point } from "../../core/network.ts";
import { datePalm } from "./streets.ts";
import type { Batch, V } from "./world.ts";

export function buildFeria(
  b: Batch,
  props: Batch,
  net: Network,
  asphalt: number,
  detail: boolean,
) {
  parkingArea(b, net);

  const f = (p: Point, h = 0.008): V => [p.x, net.height(p.x, p.z) + h, p.z];
  const strip = (p: Point, q: Point, u: Point, v: Point, n = 12) => {
    for (let j = 0; j < n; j++) {
      const t = j / n,
        r = (j + 1) / n;
      b.quad(
        f(mixPoint(p, q, t)),
        f(mixPoint(p, q, r)),
        f(mixPoint(u, v, r)),
        f(mixPoint(u, v, t)),
        asphalt,
      );
    }
  };
  // Each pair of rays terminates at the same vertices as the next two
  // pavement panels. Keep the centre out of the triangulation of the lane.
  const sector = (p: Point, q: Point) => {
    const inner = (p: Point) =>
      mixPoint(
        feria,
        p,
        (feria.kerb - 0.08) / Math.hypot(p.x - feria.x, p.z - feria.z),
      );
    strip(inner(p), p, inner(q), q, 10);
  };
  const walk = (
    a: (d: number, h: number) => V,
    c: (d: number, h: number) => V,
    lo: number,
    hi: number,
    tactile: boolean,
  ) => {
    const panel = (
      d: number,
      e: number,
      u: number,
      v: number,
      h: number,
      k: number,
      col: number,
    ) => b.quad(a(d, u), a(e, v), c(e, k), c(d, h), col);
    panel(0, 0, -0.17, lo, -0.17, hi, 0x817b72);
    panel(0, 0.17, lo, lo, hi, hi, 0xcac5b9);
    panel(0.17, 0.21, lo, lo - 0.012, hi, hi - 0.012, 0x716d64);
    panel(
      0.21,
      0.82,
      lo - 0.012,
      lo - 0.012,
      hi - 0.012,
      hi - 0.012,
      tactile ? 0xa45238 : 0xaaa79f,
    );
    panel(0.82, 2.52, lo - 0.012, 0.135, hi - 0.012, 0.135, 0xaaa79f);
    panel(2.52, 2.52, 0.135, -0.61, 0.135, -0.61, 0x897863);
    if (tactile && detail)
      for (let i = 0; i < 5; i++) {
        const d = 0.27 + i * 0.114;
        panel(
          d,
          d + 0.028,
          lo - 0.002,
          lo - 0.002,
          hi - 0.002,
          hi - 0.002,
          0xc4724f,
        );
      }
  };
  for (const a of approaches) {
    const base = (t: number) => radial(a, lip, a.left + (a.right - a.left) * t);
    const n = panels(a);
    const at = (u: number, s: number, d = 0) =>
      radial(a, u, kerb(a, u, s) + s * d);
    const h = (u: number, sign: number) => (d: number, y: number) =>
      f(at(u, sign, d), y);
    for (let j = 0; j < 16; j++) {
      const t = j / 16,
        k = (j + 1) / 16;
      sector(base(t), base(k));
      sector(corner(a.i, t), corner(a.i, k));
      walk(
        (d, y) => f(corner(a.i, t, d), y),
        (d, y) => f(corner(a.i, k, d), y),
        0.145,
        0.145,
        false,
      );
    }
    for (let j = 0; j < n; j++) {
      const u = lip + (a.end - lip) * (j / n),
        v = lip + (a.end - lip) * ((j + 1) / n);
      strip(at(u, -1), at(u, 1), at(v, -1), at(v, 1), 16);
      for (const sign of [-1, 1])
        walk(
          h(u, sign),
          h(v, sign),
          ramp(a, u),
          ramp(a, v),
          Math.abs((u + v) / 2 - a.station) < 1.9,
        );
    }
    for (const u of lightStations(a.i)) {
      const s = a.i === 3 ? 1 : -1;
      const top = (q: number, y: number) => f(at(u, s, q), y);
      props.beam(top(0.94, 0.06), top(0.94, 6.69), 0.065, 0x424947);
      props.beam(top(0.94, 0.09), top(0.94, 0.77), 0.112, 0x535955);
      props.beam(top(0.94, 6.69), top(-0.42, 7.01), 0.059, 0x667070);
      props.beam(top(-0.42, 7.01), top(-1.28, 7.01), 0.128, 0x555a59);
      props.beam(top(-0.44, 6.91), top(-1.25, 6.91), 0.082, 0xffefd1);
    }
  }
  roadPaint(b, net, feria, feriaMarks);
  // Low stone kerb, dark apron, white aggregate and a four-point inlay.
  const rand = rng(32005955);
  const polar = (a: number, r: number, h: number) =>
    f({ x: feria.x + r * Math.cos(a), z: feria.z + r * Math.sin(a) }, h);
  for (let j = 0; j < 128; j++) {
    const a = (j * Math.PI) / 64,
      c = ((j + 1) * Math.PI) / 64;
    const band = (r: number, s: number, y: number, t: number, col: number) =>
      b.quad(
        polar(a, r, y),
        polar(a, s, t),
        polar(c, s, t),
        polar(c, r, y),
        col,
      );
    const k = feria.kerb,
      g = feria.gravel;
    band(k, k, -0.09, 0.135, 0x81766b);
    band(k, k - 0.09, 0.135, 0.18, 0xc8beac);
    band(k - 0.09, k - 0.42, 0.18, 0.18, j % 4 ? 0xb5ab9b : 0xa69d91);
    band(k - 0.42, g, 0.18, 0.235, 0x4e4540);
    band(g, g - 0.14, 0.235, 0.25, 0xf0e3c9);
    for (let t = 0; t < 5; t++)
      band(
        0.84 + (t * (g - 0.98)) / 5,
        0.84 + ((t + 1) * (g - 0.98)) / 5,
        0.25,
        0.25,
        rand() > 0.42 ? 0xe0d4b8 : 0xd9cfb8,
      );
    b.tri(
      polar(a, 0.84, 0.259),
      polar(c, 0.84, 0.259),
      f(feria, 0.26),
      0x554331,
    );
  }
  for (let j = 0; j < 4; j++) {
    const a = 0.225 + (j * Math.PI) / 2;
    for (let k = 0; k < 8; k++) {
      const p = (i: number, s: number) =>
        polar(a + s * 0.78 * (1 - i / 8), 1.25 + 3.26 * (i / 8) ** 1.85, 0.29);
      for (const sign of [-1, 1])
        b.quad(
          p(k, sign),
          p(k, 0),
          p(k + 1, 0),
          p(k + 1, sign),
          sign > 0 ? 0x483a30 : 0x655044,
        );
      b.tri(
        f(feria, 0.285),
        polar(a - 0.79 + k * 0.197, 1.26, 0.29),
        polar(a - 0.79 + (k + 1) * 0.197, 1.26, 0.29),
        0x574034,
      );
    }
  }
  if (detail)
    for (let i = 0; i < 560; i++) {
      const a = rand() * Math.PI * 2,
        r = 1.27 + rand() * 3.32;
      const p = polar(a, r, 0.267);
      b.tri(
        p,
        [p[0] + 0.064, p[1] + rand() * 0.051, p[2] + 0.025],
        [p[0] - 0.025, p[1], p[2] + 0.058],
        rand() < 0.46 ? 0xbcb096 : 0xfff1d2,
      );
    }
  datePalm(
    props,
    feria.x,
    net.height(feria.x, feria.z) + 0.23,
    feria.z,
    6.38,
    32005955,
    detail,
  );
}

function lightStations(i: number) {
  return i === 3 ? [18, 44, 71] : [19.8];
}
const lampPools = approaches.flatMap((a) =>
  lightStations(a.i).map((u) => {
    const sign = a.i === 3 ? 1 : -1;
    const { x, z } = radial(a, u, kerb(a, u, sign) - sign * 0.85);
    return `vec2(${(x - feria.x).toFixed(3)},${(z - feria.z).toFixed(3)})`;
  }),
);
// Lighting calculations use the same local origin as road paint. Restrict
// the added work to the approaches and avoid large world-space noise inputs.
export const feriaLights = `
 if (abs(hoyaNorth.x)<48. && hoyaNorth.y> -91. && hoyaNorth.y<48.) {
  float nightRing=0.;
  #if NUM_HEMI_LIGHTS > 0
   nightRing=1.-smoothstep(.26,.76,hemisphereLights[0].skyColor.b);
  #endif
  if(nightRing>.004) {
    float pools=0.;
    ${lampPools.map((p) => `{vec2 d=hoyaNorth-${p};pools+=exp(-dot(d,d)*.012);}`).join("\n")}
    outgoingLight+=nightRing*pools*diffuseColor.rgb*vec3(.69,.545,.37);
    if(distance(vColor.rgb,vec3(1.,.863,.638))<.007)
      outgoingLight+=nightRing*vec3(1.,.86,.61);
  }
 }`;
export const feriaShader = `
 vec2 hoyaNorth=gcPosition.xz-vec2(${feria.x},${feria.z});
 float rFeria=length(hoyaNorth);
 if(rFeria<104.){
   if(distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009){
      float trackDist=abs(abs(rFeria-9.78)-.77)+.12*smoothstep(11.,14.,rFeria);
      ${approaches
        .map(
          (a) => `{
       vec2 axisF=vec2(${a.cos.toFixed(7)},${a.sin.toFixed(7)});
       float uF=dot(hoyaNorth,axisF);
       float qF=dot(hoyaNorth,vec2(-axisF.y,axisF.x))-(${a.axis});
       if(uF>9.&&uF<${a.end.toFixed(2)}&&abs(qF)<9.){
         float widen=1.-smoothstep(10.,${a.station.toFixed(2)},uF);
         float lineF=abs(qF)-1.56-widen*(3.46+.71*sign(qF));
         trackDist=min(trackDist,abs(abs(lineF)-.77)+.24*(1.-smoothstep(9.,14.,uF)));
       }
      }`,
        )
        .join("")}
      float varied=gcNoise(hoyaNorth*vec2(.72,1.81))*.65+grain*.35;
      float wear=1.-smoothstep(.05,.46,trackDist+.18*(varied-.5));
      float drain=1.-smoothstep(6.31,7.36,rFeria);
      diffuseColor.rgb*=1.08-(.14+.16*varied)*wear-drain*.45;
      vec2 block=fract(hoyaNorth*vec2(.108,.258))-.5;
      float seam=abs(max(abs(block.x),abs(block.y))-.46);
      float repair=step(.73,hash2(floor(hoyaNorth*vec2(.108,.258))));
      diffuseColor.rgb*=1.-repair*(.22-.12*smoothstep(.02,.07,seam))*(1.-smoothstep(.003,.027+fwidth(seam),seam));
   }
   if(distance(vColor.rgb,vec3(.584,.332,.181))<.012||distance(vColor.rgb,vec3(.584,.423,.328))<.012){
     vec2 w=vec2(dot(hoyaNorth,vec2(.927,.374)),gcPosition.y)*vec2(2.6,4.7);
     w.x+=mod(floor(w.y),2.)*.5;
     vec2 joint=abs(fract(w)-.5);
     float mortar=smoothstep(.437,.487,max(joint.x,joint.y))*(1.-smoothstep(.08,.51,length(fwidth(w))));
     float streak=gcNoise(w*vec2(.83,.043))*.26;
     diffuseColor.rgb*=.71+.14*grain+.14*hash2(floor(w))+streak-.22*mortar;
   }
   if(rFeria<6.4){
     float pebble=hash2(floor(hoyaNorth*24.));
     diffuseColor.rgb*=.84+.24*pebble+.12*grain;
     diffuseColor.rgb*=.59+.41*smoothstep(.18,1.44,rFeria);
   }
 }`;

export function roadPaint(
  b: Batch,
  net: Network,
  origin: Point,
  markings: Mark[],
  inside: (x: number, z: number) => boolean = () => true,
) {
  const paint = 0xe8e5d8;
  const f = (p: Point, h: number): V => [p.x, net.height(p.x, p.z) + h, p.z];
  for (const {
    a: [x, z],
    b: [X, Z],
    width,
  } of markings) {
    if (!inside(origin.x + x, origin.z + z)) continue;
    const dx = X - x,
      dz = Z - z,
      length = Math.hypot(dx, dz),
      n = Math.ceil(length / 0.78);
    const p = (j: number, s: number) =>
      f(
        {
          x: origin.x + x + (j * dx) / n - (s * 0.5 * width * dz) / length,
          z: origin.z + z + (j * dz) / n + (s * 0.5 * width * dx) / length,
        },
        0.046,
      );
    for (let j = 0; j < n; j++)
      b.quad(p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1), paint);
  }
}
