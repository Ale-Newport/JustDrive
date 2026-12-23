import { streetLens } from "./street-lighting.ts";
import * as T from "three";
import {
  forecourt,
  pad,
  apron,
  padMarks,
  boundary,
  fixtures,
  islands,
} from "../../core/forecourt.ts";
import type { Network, Point } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { roadPaint } from "./feria.ts";
import { member } from "./matias.ts";
import { shell, lettering } from "./mall.ts";

const amber = 0xe58226,
  red = 0xad3630,
  tile = 0xe6e1d7,
  charcoal = 0x323d43,
  zinc = 0x828d8c,
  lum = streetLens(0xffefd1);
const outline = apron.map(([u, v]) => pad(u, v));
const faces = T.ShapeUtils.triangulateShape(
  outline.map((p) => new T.Vector2(p.x, p.z)),
  [],
);
const shapes = forecourt.buildings.map(({ ring }) =>
  Array.from({ length: (ring.length - 1) / 2 }, (_, i) => [
    ring[2 * i + 1] / 10,
    ring[2 * i + 2] / 10,
  ]),
);

export function buildForecourt(
  b: Batch,
  props: Batch,
  group: T.Group,
  net: Network,
  wet: boolean,
  detail: boolean,
  shop: Batch,
) {
  const surface = (p: Point, h = 0): V => [p.x, net.height(p.x, p.z) + h, p.z];
  const on = (u: number, v: number, h = 0) => surface(pad(u, v), h);
  const ground = wet ? 0x505456 : 0x858483;
  // Share subdivided edges, so a change of slope cannot open a gap in
  // the paving. Sample the same heightfield as the vehicle.
  const draw = (a: Point, c: Point, d: Point): void => {
    const dist = (x: Point, y: Point) => (x.x - y.x) ** 2 + (x.z - y.z) ** 2;
    const ab = dist(a, c),
      bc = dist(c, d),
      ca = dist(d, a);
    if (Math.max(ab, bc, ca) < 2.1)
      return b.tri(surface(a), surface(c), surface(d), ground);
    if (bc > ab && bc >= ca) return draw(c, d, a);
    if (ca > ab) return draw(d, a, c);
    const mid = { x: (a.x + c.x) / 2, z: (a.z + c.z) / 2 };
    draw(a, mid, d);
    draw(mid, c, d);
  };
  for (const [a, c, d] of faces) draw(outline[a], outline[c], outline[d]);
  roadPaint(b, net, { x: 0, z: 0 }, padMarks);
  for (const [i, s] of boundary.entries()) {
    const at = (d: number, q: number, h: number) =>
      surface(
        { x: s.x + s.tx * d - s.nx * q, z: s.z + s.tz * d - s.nz * q },
        h,
      );
    const slab = (a: number, c: number, h: number, k: number, tint: number) =>
      b.quad(
        at(0, a, h),
        at(s.length, a, h),
        at(s.length, c, k),
        at(0, c, k),
        tint,
      );
    slab(0, 0, -0.52, s.height, 0x94897a);
    slab(0, 0.27, s.height, s.height + 0.02, i % 3 ? 0xc6bfb2 : 0xbeb9ad);
    slab(0.27, 0.34, 0.176, 0.153, 0x736f6a);
    const width = s.nz > 0.9 ? 4.08 : 2.4;
    slab(0.34, width, 0.153, 0.143, 0xaaa79f);
    slab(width, width + 0.25, 0.143, -0.52, 0x827d75);
    if (i % 4 === 0) {
      member(
        props,
        at(0, 0.46, 0.14),
        at(0, 0.46, 1.02),
        0.094,
        0.088,
        charcoal,
      );
      for (const h of [0.41, 0.72, 1.03]) {
        const reach = Math.min(i + 4, boundary.length - 1),
          f = boundary[reach];
        member(
          props,
          at(0, 0.46, h),
          surface({ x: f.x - f.nx * 0.46, z: f.z - f.nz * 0.46 }, h),
          h > 1 ? 0.074 : 0.039,
          h > 1 ? 0.082 : 0.045,
          0x646e6e,
        );
      }
    }
  }
  // The private perimeter meets the public pavement at different levels.
  // A low continuous wall closes the arc of the plaza, leaving the western
  // service entrance open.
  for (const s of boundary) {
    if (s.x < 45201) continue;
    const a = surface({ x: s.x - s.nx * 0.51, z: s.z - s.nz * 0.51 }, 0.074);
    const d = surface(
      { x: a[0] + s.tx * s.length, z: a[2] + s.tz * s.length },
      0.074,
    );
    member(props, a, d, 0.49, 0.5, 0xa59884);
  }
  const shopBase = on(-29, 4)[1],
    roof = shopBase + 5.68;
  const line = (u: number, v: number, h: number): V => {
    const p = pad(u, v);
    return [p.x, shopBase + h, p.z];
  };
  const bar = (
    a: number,
    c: number,
    v: number,
    h: number,
    w: number,
    d: number,
    tint: number,
  ) => member(props, line(a, v, h), line(c, v, h), w, d, tint);
  // Actual support outlines are unavailable. Keep each simulated column
  // and hose inside a collision island off the mapped lane centrelines.
  const canopy = shell(props, shapes[0], roof - 0.84, roof, amber, 0xd4d4cb);
  for (const { f, w, i } of canopy) {
    member(
      props,
      f(0, roof - 0.75, 0.036),
      f(w, roof - 0.75, 0.036),
      0.09,
      0.18,
      red,
    );
    member(
      props,
      f(0, roof - 0.89, 0.015),
      f(w, roof - 0.89, 0.015),
      0.095,
      0.079,
      lum,
    );
    if (i === 2 && typeof document !== "undefined") {
      lettering(
        group,
        f,
        w * 0.32,
        roof - 0.4,
        4.14,
        "SIETE PALMAS",
        "E S T A C I Ó N",
        "#9f332b",
        0.072,
      );
    }
  }
  const underside = shapes[0].map(([x, z]) => [x, roof - 0.842, z] as V);
  props.quad(underside[0], underside[1], underside[2], underside[3], tile);
  for (let i = 0; i < 3; i++) {
    const v = 4.38 + i * 2.97;
    bar(-54.51, -34.97, v, 5.87, 1.58, 0.18, 0x263344);
    for (let j = 0; j <= 16; j++) {
      const u = -54.49 + j * 1.217;
      member(
        props,
        line(u, v - 0.795, 5.966),
        line(u, v + 0.795, 5.966),
        0.069,
        0.043,
        0xa8adb1,
      );
    }
    for (const u of [-59.36, -50.12, -38.53]) {
      bar(u - 0.76, u + 0.76, v, 4.79, 0.36, 0.065, lum);
      if (i === 1) props.lamps.push(line(u, v, 4.64));
    }
  }
  for (const u of islands) {
    const level = on(u, 7.73)[1] - shopBase;
    const at = (x: number, v: number, h: number) => line(u + x, v, h + level);
    member(props, at(0, 4.88, 0.05), at(0, 10.58, 0.05), 1.04, 0.23, 0xa69f94);
    member(props, at(0, 4.89, 0.18), at(0, 10.57, 0.18), 1, 0.043, 0xe5ca75);
    member(props, at(0, 7.73, 0.14), line(u, 7.73, 4.92), 0.51, 0.59, 0x69767b);
    for (const s of [-1, 1]) {
      const v = 7.73 + s * 2.56;
      member(props, at(0, v, 0.14), at(0, v, 0.98), 0.14, 0.14, 0xe6bb37);
      member(props, at(0, v, 0.74), at(0, v, 0.89), 0.149, 0.149, charcoal);
    }
    for (const v of [6.23, 9.23]) {
      member(
        props,
        at(0, v - 0.56, 0.61),
        at(0, v + 0.56, 0.61),
        0.65,
        0.85,
        0xb9c2c0,
      );
      member(
        props,
        at(0, v - 0.56, 1.35),
        at(0, v + 0.56, 1.35),
        0.67,
        0.67,
        charcoal,
      );
      member(
        props,
        at(0, v - 0.64, 1.79),
        at(0, v + 0.64, 1.79),
        0.74,
        0.22,
        amber,
      );
      if (!detail) continue;
      for (const sign of [-1, 1]) {
        const start = sign * 0.347;
        member(
          props,
          at(start, v - 0.34, 1.38),
          at(start, v + 0.13, 1.38),
          0.044,
          0.25,
          0x8cc1ae,
        );
        for (const y of [1.32, 1.4, 1.46])
          member(
            props,
            at(1.074 * start, v - 0.25, y),
            at(1.074 * start, v + 0.045, y),
            0.01,
            0.026,
            charcoal,
          );
        let last = at(start, v + 0.27, 1.4);
        for (let i = 1; i <= 12; i++) {
          const t = i / 12;
          const next = at(
            sign * (0.37 + 0.089 * Math.sin(t * Math.PI)),
            v + 0.27 - 0.73 * t,
            1.4 + 0.22 * t - 0.98 * Math.sin(t * Math.PI),
          );
          member(props, last, next, 0.041, 0.045, 0x1a2327);
          last = next;
        }
        member(
          props,
          at(start, v + 0.27, 1.48),
          at(sign * 0.432, v + 0.19, 1.16),
          0.09,
          0.094,
          0x41955d,
        );
      }
    }
  }
  // The shop and the wash building remain opaque for vehicle contacts.
  const store = shell(
    props,
    shapes[1],
    shopBase - 1.6,
    roof - 0.15,
    0xc0c4c0,
    0xe8e5de,
  );
  for (const wall of store) {
    const { f, w, i } = wall;

    const n = Math.ceil(w / 1.76);
    for (let j = 0; j < n; j++) {
      const a = (j * w) / n,
        d = ((j + 1) * w) / n;
      const index = shop.xyz.length;
      shop.quad(
        f(a, shopBase - 0.39, 0.04),
        f(d, shopBase - 0.39, 0.04),
        f(d, shopBase + 3.46, 0.04),
        f(a, shopBase + 3.46, 0.04),
        0x355264,
      );
      shop.glazing.pane(index, wall.dx, wall.dz);
      if ((i === 0 || i === 2) && j === Math.floor(n / 2)) {
        member(
          props,
          f(a, shopBase + 2.55, 0.14),
          f(d, shopBase + 2.55, 0.14),
          0.21,
          0.19,
          charcoal,
        );
        for (const s of [-1, 1]) {
          const mid = (a + d) * 0.5;
          member(
            props,
            f(mid + s * 0.03, shopBase - 0.42, 0.09),
            f(mid + s * 0.03, shopBase + 2.52, 0.09),
            0.047,
            0.048,
            zinc,
          );
          member(
            props,
            f(mid + s * 0.12, shopBase + 0.82, 0.153),
            f(mid + s * 0.12, shopBase + 1.5, 0.153),
            0.054,
            0.05,
            tile,
          );
        }
      }
      member(
        props,
        f(a, shopBase - 0.42, 0.08),
        f(a, shopBase + 3.47, 0.08),
        0.09,
        0.09,
        charcoal,
      );
      member(
        props,
        f(a, shopBase + 1.24, 0.088),
        f(d, shopBase + 1.24, 0.088),
        0.05,
        0.092,
        0x9caeaa,
      );
    }
    member(
      props,
      f(0, shopBase + 3.94, 0.26),
      f(w, shopBase + 3.94, 0.26),
      0.65,
      0.83,
      charcoal,
    );
    member(
      props,
      f(0, shopBase + 3.47, 0.43),
      f(w, shopBase + 3.47, 0.43),
      0.34,
      0.08,
      lum,
    );
    if ((i === 0 || i === 2) && typeof document !== "undefined")
      lettering(
        group,
        f,
        w * 0.57,
        shopBase + 3.94,
        4.13,
        "TIENDA",
        "S I E T E   P A L M A S",
        "#303b40",
        0.612,
      );
  }
  for (let i = 0; i < 10; i++) {
    const v = -1.38 + 1.41 * i;
    for (const u of [-31.13, -28.87])
      bar(u - 0.99, u + 0.99, v, 5.85, 1.27, 0.24, 0x304155);
  }
  for (const v of [-1.4, 2.2, 5.8, 9.4]) {
    bar(-27.42, -26.01, v, 5.86, 1.46, 0.75, zinc);
    for (let j = 0; j < 6; j++)
      bar(-27.36, -26.08, v + 0.203 * j - 0.54, 6.248, 0.095, 0.044, charcoal);
  }
  shell(props, shapes[2], shopBase - 0.74, shopBase + 3.33, 0x958877, 0x605e58);
  const awning = Math.max(
    ...fixtures.slice(islands.length).map((p) => surface(p, 3.54)[1]),
  );
  shell(props, shapes[3], awning, awning + 0.48, zinc, tile);
  for (const p of fixtures.slice(islands.length)) {
    member(
      props,
      surface(p, -0.08),
      [p.x, awning + 0.12, p.z],
      0.29,
      0.29,
      zinc,
    );
  }
  const wash = shell(
    props,
    shapes[4],
    shopBase - 1.3,
    shopBase + 4.3,
    0xa7aaa4,
    0xc5c8bf,
  );
  for (const { f, w, nz } of wash) {
    if (nz > -0.5 || w < 5) continue;
    const n = Math.round(w / 5);
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.06) * w) / n,
        d = ((j + 0.94) * w) / n;
      props.quad(
        f(a, shopBase, 0.04),
        f(a, shopBase + 3.43, 0.04),
        f(d, shopBase + 3.43, 0.04),
        f(d, shopBase, 0.04),
        0x456071,
      );
      for (let k = 0; k < 12; k++)
        member(
          props,
          f(a, shopBase + 3.43 - k * 0.245, 0.075),
          f(d, shopBase + 3.43 - k * 0.245, 0.075),
          0.053,
          0.045,
          zinc,
        );
      member(
        props,
        f(a, shopBase + 3.84, 0.12),
        f(d, shopBase + 3.84, 0.12),
        0.34,
        0.38,
        amber,
      );
    }
  }
  for (const [u, v] of [
    [-11.78, -1.47],
    [-11.67, 12.7],
    [23.36, 11.86],
  ]) {
    member(props, on(u, v, 0), on(u, v, 5.67), 0.11, 0.11, zinc);
    member(props, on(u - 1, v, 5.69), on(u + 1, v, 5.69), 0.55, 0.18, charcoal);
    member(
      props,
      on(u - 0.91, v, 5.58),
      on(u + 0.91, v, 5.58),
      0.48,
      0.064,
      lum,
    );
    props.lamps.push(on(u, v, 5.44));
  }
}

export const padMaterial = `
 vec2 localPad=gcPosition.xz-vec2(${forecourt.x},${forecourt.z});
 if(abs(localPad.x)<82.&&abs(localPad.y)<48.){
  vec2 p=vec2(dot(localPad,vec2(.921734,.387822)),dot(localPad,vec2(-.387822,.921734)));
  if(distance(vColor.rgb,vec3(.23455,.23074,.22697))<.003||distance(vColor.rgb,vec3(.08022,.08866,.09306))<.003){
   vec2 s=p/vec2(4.88,4.42);
   vec2 edge=abs(fract(s+.5)-.5);
   float seam=1.-smoothstep(.002,min(.014,.004+length(fwidth(s))),min(edge.x,edge.y));
   float slabTone=hash2(floor(s+.5));
   float joint=1.-smoothstep(.02,.07+length(fwidth(s)),min(edge.x,edge.y));
   float spot=gcNoise(p*.79)*.56+gcNoise(p*2.66)*.44;
   diffuseColor.rgb*=(.92+.19*slabTone-.23*seam-.036*joint)*(.94+.096*grain-.20*smoothstep(.55,.79,spot));
   float line=min(abs(abs(abs(p.x+44.3)-5.9)-.77), abs(abs(p.x+15.74)-.75));
   float track=p.x<-12.?line:abs(abs(abs(p.y)-8.06)-.73);
   diffuseColor.rgb*=1.-.21*(1.-smoothstep(.035,.38,track))*(.53+.47*spot);
   float island=max(abs(p.y-7.73)-2.84,min(abs(p.x+56.2),min(abs(p.x+44.12),abs(p.x+35.28)))-.52);
   float shop=max(abs(p.x+29.55)-4.45,abs(p.y-5.45)-9.17);
   diffuseColor.rgb*=mix(.53,1.,smoothstep(-.32,.81,min(island,shop)));
   float cover=max(abs(p.x+47.8)-13.61,abs(p.y-7.75)-5.2);
   diffuseColor.rgb*=mix(.67,1.,smoothstep(-2.,1.3,cover));
  }
 }`;
export const padLight = `
 #if NUM_HEMI_LIGHTS > 0
 if(abs(localPad.x)<79.&&abs(localPad.y)<49.){
   vec2 p=vec2(dot(localPad,vec2(.921734,.387822)),dot(localPad,vec2(-.387822,.921734)));
   float night=1.-smoothstep(.22,.7,hemisphereLights[0].skyColor.b);
   float roof=max(abs(p.x+47.8)-13.8,abs(p.y-7.75)-5.2);
   float apron=max(abs(p.x+29.7)-4.5,abs(p.y-5.8)-9.25);
   float light=(1.-smoothstep(-.8,4.9,min(roof,apron)))*night;
   float lamp=min(distance(p,vec2(-11.78,-1.47)),min(distance(p,vec2(-11.67,12.7)),distance(p,vec2(23.36,11.86))));
   float ceiling=1.-smoothstep(223.95,224.7,gcPosition.y);
   outgoingLight+=diffuseColor.rgb*ceiling*(light+.59*night*(1.-smoothstep(.2,8.5,lamp)))*vec3(.91,.855,.71);

 }
 #endif`;
