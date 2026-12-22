import * as T from "three";
import {
  at,
  frame,
  escaleritasEast,
  type Site,
} from "../../core/light-frame.ts";
import {
  avenues,
  avenuePlan,
  paint,
  symbols,
  splitEdge,
  interpolate,
  crossSection,
  type Avenue,
} from "../../core/avenue.ts";
import type { Network } from "../../core/network.ts";
import { member } from "./matias.ts";
import { platform } from "./albahaca.ts";
import type { Batch, V } from "./world.ts";

type Inside = (x: number, z: number) => boolean;
type PointAt = (u: number, q: number, h?: number) => V;
const stone = 0xaaa79f,
  white = 0xf0edde,
  steel = 0x535f64;

function surface(net: Network, s: Site): PointAt {
  return (u, q, h = 0) => {
    const { x, z } = at(u, q, s);
    return [x, net.height(x, z) + h, z];
  };
}
function lamp(b: Batch, f: PointAt, u: number, q: number) {
  member(b, f(u, q, -0.18), f(u, q, 0.78), 0.22, 0.22, 0x596062);
  member(b, f(u, q, 0.78), f(u, q, 7.37), 0.117, 0.117, steel);
  member(b, f(u, q, 7.32), f(u, q - 1.42, 7.83), 0.086, 0.092, steel);
  member(b, f(u, q, 6.99), f(u, q - 0.96, 7.65), 0.038, 0.052, steel);
  member(b, f(u, q - 1.38, 7.83), f(u, q - 2.42, 7.83), 0.398, 0.128, 0x707a7b);
  member(
    b,
    f(u, q - 1.52, 7.754),
    f(u, q - 2.37, 7.754),
    0.324,
    0.034,
    0xffedb5,
  );
}
function crossing(b: Batch, f: PointAt, a: Avenue, u: number, span: number) {
  const lane = crossSection(a, u);
  const x = lane.median;
  const tile = (
    lo: number,
    hi: number,
    q: number,
    r: number,
    h: number,
    color: number,
  ) => {
    b.quad(f(lo, q, h), f(hi, q, h), f(hi, r, h), f(lo, r, h), color);
  };
  for (const side of [-1, 1]) {
    const q = side < 0 ? lane.left : lane.right;
    tile(u - span, u + span, q + side * 0.24, q + side * 0.82, 0.039, 0xb36a4c);
    for (let i = -1; i <= 1; i++)
      for (let d = -span + 0.13; d < span; d += 0.153) {
        const [x, y, z] = f(u + d, q + side * (0.54 + i * 0.154), 0.046);
        b.circle(x, y, z, 0.034, 0xdd8a59, undefined, 6);
      }
    const end = side < 0 ? x + 1.43 : lane.line + a.front - 0.14;
    for (let i = -2; i <= 2; i++)
      member(
        b,
        f(u + i * 0.097, q + side * 0.84, 0.046),
        f(u + i * 0.097, end, 0.046),
        0.042,
        0.016,
        0xb96e50,
      );
  }
  for (const side of [-1, 1]) {
    const v = u + side * (span + 0.78);
    const q = lane.left - 0.47;
    member(b, f(v, q, 0.06), f(v, q, 0.98), 0.116, 0.116, 0x343e41);
    member(b, f(v, q, 0.83), f(v, q, 0.93), 0.123, 0.123, 0xe3e4cf);
  }
}
function carriageway(
  b: Batch,
  props: Batch,
  net: Network,
  group: T.Group,
  inside: Inside,
  a: Avenue,
  road: number,
) {
  const f = surface(net, a.site);
  const stop = a.route.stops[0];
  if (inside(stop.x, stop.z))
    platform(
      group,
      props,
      net,
      { ...stop, yaw: a.site.yaw },
      stop.ref,
      stop.shelter === "yes",
      "26",
    );
  const owner = (u: number, q = 0) => {
    const p = at(u, q, a.site);
    return inside(p.x, p.z);
  };
  const walk = (u: number) => crossSection(a, u);
  const height = (c: ReturnType<typeof walk>) =>
    0.021 + 0.124 * Math.max(0, Math.min(1, c.clear));
  const cuts = [
    a.lo,
    a.hi,
    -3.15,
    -2.15,
    2.15,
    3.15,
    ...a.crossings.flatMap((c) => [c.lo - 1, c.lo, c.hi, c.hi + 1]),
  ];
  for (let i = Math.ceil(a.lo); i < a.hi; i += 1.25) cuts.push(i);
  cuts.sort((x, y) => x - y);
  for (let j = 1; j < cuts.length; j++) {
    const u = cuts[j - 1],
      v = cuts[j],
      mid = (u + v) * 0.5;
    if (v - u < 0.0001 || !owner(mid)) continue;
    const a0 = walk(u),
      a1 = walk(v),
      m = walk(mid);
    const strip = (
      q: number,
      r: number,
      s: number,
      t: number,
      y: number,
      Y: number,
      color: number,
    ) => {
      b.quad(f(u, q, y), f(v, s, Y), f(v, t, Y), f(u, r, y), color);
    };
    // Small transverse panels follow both the MDT and its crossfall.
    for (let i = 0; i < 6; i++) {
      const left = a0.left + ((a0.right - a0.left) * i) / 6;
      const right = a1.left + ((a1.right - a1.left) * i) / 6;
      strip(
        left,
        left + (a0.right - a0.left) / 6,
        right,
        right + (a1.right - a1.left) / 6,
        0,
        0,
        road,
      );
    }
    const h = height(a0),
      H = height(a1);
    for (const side of [-1, 1]) {
      const l = side > 0 ? a0.right : a0.left,
        r = side > 0 ? a1.right : a1.left;
      strip(l - side * 0.211, l, r - side * 0.211, r, 0.012, 0.012, 0x666666);
      b.quad(f(u, l, -0.06), f(v, r, -0.06), f(v, r, H), f(u, l, h), 0xaba9a4);
      strip(
        l,
        l + 0.206 * side,
        r,
        r + 0.206 * side,
        h,
        H,
        j % 5 === 0 ? 0xc2bcb1 : 0xd0cbbf,
      );
      const q =
        side > 0
          ? Math.max(l + 1.84, a0.line + a.front + 0.58)
          : a0.median + 1.62;
      const k =
        side > 0
          ? Math.max(r + 1.84, a1.line + a.front + 0.58)
          : a1.median + 1.62;
      const garden = side < 0 && m.clear > 0;
      strip(
        l + 0.206 * side,
        q,
        r + 0.206 * side,
        k,
        h - 0.009,
        H - 0.009,
        garden ? 0x688446 : stone,
      );
      if (side < 0) {
        strip(q, q - 0.16, k, k - 0.16, 0.141, 0.141, 0x967964);
        strip(
          q - 0.16,
          a0.median - 0.009,
          k - 0.16,
          a1.median - 0.009,
          0.128,
          0.128,
          0xc3a482,
        );
      } else {
        strip(q, q + 0.156, k, k + 0.156, h, H, 0x92755f);
        strip(
          q + 0.156,
          q + 1.21,
          k + 0.156,
          k + 1.21,
          h - 0.013,
          H - 0.013,
          stone,
        );
      }
    }
  }
  for (const m of paint.get(a)!) {
    if (!owner((m.lo + m.hi) / 2, m.q)) continue;
    for (let u = m.lo; u < m.hi - 0.0001; u += 1.25) {
      const v = Math.min(m.hi, u + 1.25);
      const q = m.q + (u - m.lo) * m.slope,
        r = m.q + (v - m.lo) * m.slope;
      b.quad(
        f(u, q - m.half, 0.027),
        f(v, r - m.half, 0.027),
        f(v, r + m.half, 0.027),
        f(u, q + m.half, 0.027),
        white,
      );
    }
  }
  for (const [u, q, v, r, width] of symbols.get(a)!) {
    if (!owner(u, q)) continue;
    member(b, f(u, q, 0.032), f(v, r, 0.032), width, 0.004, white);
  }
  for (const c of [{ lo: -2.15, hi: 2.15 }, ...a.crossings]) {
    const mid = (c.lo + c.hi) / 2;
    if (owner(mid)) crossing(b, f, a, mid, (c.hi - c.lo) / 2 - 0.09);
  }
  for (let u = -194; u < 212; u += 26) {
    const l = walk(u);
    if (l.reach < 31 || !owner(u)) continue;
    lamp(props, f, u, l.right + 1.24);
    if (l.clear < 1) continue;
    const q = l.right - 0.206;
    member(
      b,
      f(u - 0.382, q, 0.021),
      f(u + 0.382, q, 0.021),
      0.34,
      0.011,
      0x292d2f,
    );
    for (let j = 0; j < 12; j++) {
      const d = u - 0.328 + j * 0.06;
      member(
        b,
        f(d, q - 0.155, 0.033),
        f(d, q + 0.155, 0.033),
        0.031,
        0.014,
        steel,
      );
    }
  }
  for (let u = -115; u < 126; u += 39) {
    const l = walk(u);
    if (l.clear < 7 || !owner(u)) continue;
    const q = l.median + 1.965;
    for (let j = 0; j < 5; j++)
      member(
        props,
        f(u - 0.92, q + j * 0.093, 0.586),
        f(u + 0.92, q + j * 0.093, 0.586),
        0.079,
        0.054,
        0x987458,
      );
    for (const d of [u - 0.68, u + 0.68]) {
      member(
        props,
        f(d, q + 0.23, 0.04),
        f(d, q + 0.23, 0.566),
        0.134,
        0.15,
        steel,
      );
      member(
        props,
        f(d, q - 0.02, 0.53),
        f(d, q + 0.46, 0.53),
        0.134,
        0.097,
        steel,
      );
    }
  }
  // Estimate the platform paint without placing a bus-bay recess.
  if (owner(a.stop)) {
    for (let i = 0; i < 9; i++) {
      const u = a.stop - 11 + i * 1.74,
        v = u + 0.87;
      const q = walk(u).line + 0.35,
        r = walk(v).right - 0.14;
      member(b, f(u, q, 0.034), f(v, r, 0.034), 0.115, 0.007, 0xf5c54c);
      member(b, f(v, r, 0.034), f(v + 0.87, q, 0.034), 0.115, 0.007, 0xf5c54c);
    }
  }
}

function divergence(b: Batch, net: Network, road: number) {
  const f = surface(net, escaleritasEast);
  for (let u = -69; u < 7; u++) {
    const edge = (u: number) =>
      u <= -8.22 ? interpolate(splitEdge, u) : u <= 0 ? 19.5 : 19.5 - u * 0.58;
    const r = edge(u),
      t = edge(u + 1);
    const steps = 9;
    for (let i = 0; i < steps; i++) {
      const k = (r - 2.72) / steps,
        j = (t - 2.72) / steps;
      b.quad(
        f(u, 2.72 + i * k, -0.007),
        f(u + 1, 2.72 + i * j, -0.007),
        f(u + 1, 2.72 + (i + 1) * j, -0.007),
        f(u, 2.72 + (i + 1) * k, -0.007),
        road,
      );
    }
    if (u < -9) {
      b.quad(
        f(u, r, -0.055),
        f(u + 1, t, -0.055),
        f(u + 1, t, 0.143),
        f(u, r, 0.143),
        0xccc6ba,
      );
      b.quad(
        f(u, r, 0.143),
        f(u + 1, t, 0.143),
        f(u + 1, t + 0.19, 0.143),
        f(u, r + 0.19, 0.143),
        0xcac6b9,
      );
      const end = (x: number, q: number) =>
        Math.max(q + 1.46, interpolate([...avenuePlan.corner].reverse(), x));
      b.quad(
        f(u, r + 0.19, 0.128),
        f(u + 1, t + 0.19, 0.128),
        f(u + 1, end(u + 1, t), 0.128),
        f(u, end(u, r), 0.128),
        stone,
      );
    }
  }
  for (const loop of avenuePlan.refuges) {
    const shape = loop.map(([u, q]) => new T.Vector2(u, q));
    const middle = (a: T.Vector2, c: T.Vector2) => a.clone().lerp(c, 0.5);
    function face(a: T.Vector2, c: T.Vector2, d: T.Vector2) {
      const x = a.distanceToSquared(c),
        y = c.distanceToSquared(d),
        z = d.distanceToSquared(a);
      if (Math.max(x, y, z) > 3.6) {
        const [l, r, t] =
          x >= y && x >= z ? [a, c, d] : y >= z ? [c, d, a] : [d, a, c];
        const mid = middle(l, r);
        face(l, mid, t);
        face(mid, r, t);
      } else {
        const vertex = (p: T.Vector2) => f(p.x, p.y, 0.132);
        b.tri(vertex(a), vertex(c), vertex(d), 0xc3a482);
      }
    }
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(shape.slice(), []))
      face(shape[i], shape[j], shape[k]);
    shape.forEach((v, j) => {
      const w = shape[(j + 1) % shape.length],
        n = Math.ceil(v.distanceTo(w) / 1.07);
      const edge = (i: number, h: number) => {
        const p = v.clone().lerp(w, i / n);
        return f(p.x, p.y, h);
      };
      for (let i = 0; i < n; i++)
        member(b, edge(i, 0.066), edge(i + 1, 0.066), 0.224, 0.184, 0xeee7d7);
    });
  }
  for (let u = -56; u < -26; u += 4.5) {
    member(
      b,
      f(u, 3.25 + 0.038 * (u + 56), 0.028),
      f(u + 2, 3.25 + 0.038 * (u + 58), 0.028),
      0.137,
      0.005,
      white,
    );
  }
}
export function avenuesScene(
  b: Batch,
  props: Batch,
  net: Network,
  group: T.Group,
  inside: Inside,
  x: number,
  z: number,
  road: number,
) {
  for (const a of avenues) {
    if (Math.abs(x - a.site.x) < 177 && Math.abs(z - a.site.z) < 334)
      carriageway(b, props, net, group, inside, a, road);
  }
  if (inside(escaleritasEast.x, escaleritasEast.z)) divergence(b, net, road);
}

// Both carriageways have a different survey frame. Generate the same local
// coordinates in the material, including the fitted slope of the bus line.
function coords(a: Avenue, name: string) {
  const c = Math.cos(a.site.yaw).toFixed(7),
    s = Math.sin(a.site.yaw).toFixed(7);
  return `
    vec2 ${name}=gcPosition.xz-vec2(${a.site.x},${a.site.z});
    ${name}=vec2(dot(${name},vec2(${c},${s})),dot(${name},vec2(${-Number(s)},${c})));
    ${name}.y-=${a.offset}+${name}.x*(${a.slope});
  `;
}
export const avenueShader = `
  ${coords(avenues[0], "feloW")}
  ${coords(avenues[1], "feloE")}
  bool feloSide=abs(feloW.y)<abs(feloE.y);
  vec2 felo=feloSide?feloW:feloE;
  float feloWidth=feloSide?${avenues[0].gap}:${avenues[1].gap};
  bool inFelo=abs(feloW.x+32.)<173.&&abs(felo.y)<13.;
  bool onIsland=distance(gcPosition.xz,vec2(46758.1,10874.1))<33.;
  if((inFelo||onIsland)&&distance(vColor.rgb,vec3(.546,.371,.223))<.013){
    vec2 tile=(inFelo?felo:gcPosition.xz)*vec2(2.42,4.84);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 m=abs(fract(tile)-.5);
    float mortar=smoothstep(.443,.493,max(m.x,m.y))*(1.-smoothstep(.15,.64,length(fwidth(tile))));
    diffuseColor.rgb*=.72+.21*hash2(floor(tile))+.17*grain-.24*mortar;
  }
  if(inFelo){
    if(distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009){
      float q=felo.y, g=feloWidth;
      float axle=q>0.?1.72:q< -g?-g*1.5:-g*.5;
      float offset=abs(q-axle+(.5-gcNoise(felo*.38))*.12);
      float tyre=abs(offset-(q>0.?1.015:.744));
      float sheen=1.-smoothstep(.07,.37,tyre);
      float dirty=gcNoise(felo*vec2(.21,3.8));
      float edge=min(3.43-q,q+2.*g+2.06);
      float channel=1.-smoothstep(.0,.63,edge);
      float strip=1.-smoothstep(.0,.125,abs(q-.245));
      float repair=gcNoise(felo*vec2(.063,.21));
      float fade=1.-smoothstep(122.,152.,abs(felo.x));
      diffuseColor.rgb*=1.+fade*(.085-.26*channel-.23*strip-.18*step(q,-2.*g)
        -(.117+.17*dirty)*sheen-.066*smoothstep(.612,.677,repair));
      if(q>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.096,.076),(.195+.104*dirty)*fade);
    }
    if(distance(vColor.rgb,vec3(.86,.847,.73))<.024){
      float tireWear=gcNoise(felo*vec2(2.7,10.))*.39+grain*.61;
      diffuseColor.rgb*=.98-.59*smoothstep(.61,.86,tireWear);
    }
  }`;
export const avenueLights = `
  if(inFelo){
    #if NUM_HEMI_LIGHTS > 0
      float dusk=1.-smoothstep(.28,.92,hemisphereLights[0].skyColor.b);
      vec2 lamp=vec2(mod(felo.x+207.,26.)-13.,felo.y-2.74);
      float falloff=exp(-dot(lamp,lamp)*.0145);
      outgoingLight+=diffuseColor.rgb*vec3(.53,.435,.291)*dusk*falloff;
    #endif
  }`;

// Street elevations on the existing stepped footprints. Depth and finishes
// are interpretive. The longer bays have four apertures, the returns keep
// their recess and accommodate the entrances.
const blocks = new Map([
  [454949, 111959],
  [454603, 113530],
  [454776, 112740],
  [455357, 113269],
  [455519, 112537],
  [455287, 113828],
  [455078, 114447],
]);
export function avenueFacade(
  b: Batch,
  raw: number[],
  net: Network,
  w: number,
  top: number,
  ground: number,
  f: (t: number, y: number, d?: number) => V,
  near: boolean,
) {
  if (raw[0] !== 186 || blocks.get(raw[1]) !== raw[2]) return false;
  const a = avenues[raw[1] < 455000 ? 0 : 1];
  const [x, , z] = f(0, 0),
    [y, , r] = f(w, 0);
  const p = frame({ x, z }, a.site),
    v = frame({ x: y, z: r }, a.site);
  if (Math.max(p.q, v.q) > 13.34 || Math.min(p.q, v.q) < 5.5) return false;
  const sign = v.u > p.u ? 1 : -1;
  const dx = (y - x) / w,
    dz = (r - z) / w;
  const panel = (
    l: number,
    r: number,
    h: number,
    H: number,
    d: number,
    c: number,
  ) => {
    b.quad(
      f(l, h, d * sign),
      f(r, h, d * sign),
      f(r, H, d * sign),
      f(l, H, d * sign),
      c,
    );
  };
  const beam = (
    l: number,
    r: number,
    h: number,
    d: number,
    width: number,
    depth: number,
    color: number,
  ) => member(b, f(l, h, d * sign), f(r, h, d * sign), width, depth, color);
  const sandstone = 0xc2a488,
    trim = 0xefe9dc,
    stone = 0x89796d,
    rail = 0x3e4845;
  const entrance = w < 7;
  panel(
    0,
    w,
    ground,
    top,
    0.009,
    entrance ? 0xb3836d : a === avenues[0] ? 0xe4cfae : 0xe6e1d6,
  );
  panel(0, w, ground, top - 15.31, 0.029, stone);
  if (!near || w < 2.5) return true;
  const rng = (i: number) =>
    Math.abs(Math.sin(raw[1] * 0.865 + i * 72.4 + Math.floor(p.u)) * 983.63) %
    1;
  const floor = (l: number) => {
    const [x, , z] = f(l, 0);
    return net.height(x, z);
  };
  const glass = (l: number, r: number, y: number, Y: number, d: number) => {
    const start = b.xyz.length;
    panel(l, r, y, Y, d, 0x344950);
    if (b.xyz.length - start === 18) b.glazing.pane(start, dx, dz);
  };
  beam(0, w, top - 0.12, 0.126, 0.31, 0.21, trim);
  beam(0, w, top - 15.27, 0.166, 0.36, 0.19, sandstone);
  for (const u of [0.128, w - 0.128])
    panel(u - 0.127, u + 0.127, ground, top, 0.063, trim);
  const n = entrance ? 1 : Math.max(1, Math.round(w / 3.29));
  for (let i = 0; i < n; i++) {
    const u = (w * (i + 0.5)) / n,
      l = u - (w / n) * 0.5 + 0.16,
      r = u + (w / n) * 0.5 - 0.16;
    const base = floor(u);
    const cap = Math.min(base + 2.98, top - 15.52);
    if (entrance || (w > 22 && i % 5 === 1)) {
      panel(u - 1.14, u + 1.14, base - 0.17, base + 2.74, 0.094, 0x493c34);
      glass(u - 0.88, u + 0.88, base + 0.24, base + 2.43, 0.107);
      for (const d of [-0.86, 0, 0.86])
        panel(
          u + d - 0.043,
          u + d + 0.043,
          base + 0.19,
          base + 2.46,
          0.133,
          0xabb1ac,
        );
      panel(u - 0.76, u + 0.76, base + 1.82, base + 1.9, 0.127, trim);
      beam(u - 1.19, u + 1.19, base + 0.145, 0.21, 0.45, 0.093, sandstone);
      beam(u - 1.24, u + 1.24, base + 2.74, 0.375, 0.767, 0.096, trim);
      panel(u + 1.19, u + 1.41, base + 1.11, base + 1.56, 0.11, rail);
      for (let j = 0; j < 5; j++)
        panel(
          u + 1.23,
          u + 1.37,
          base + 1.14 + j * 0.047,
          base + 1.167 + j * 0.047,
          0.117,
          0xc0ad76,
        );
    } else {
      panel(l, r, ground, cap, 0.076, i % 3 ? 0xb4a59a : 0xad9585);
      beam(l, r, base + 0.44, 0.081, 0.099, 0.53, stone);
      if (cap - base > 1.91) {
        panel(l + 0.18, r - 0.18, base + 1.1, cap - 0.26, 0.1, rail);
        glass(l + 0.26, r - 0.26, base + 1.19, cap - 0.32, 0.121);
        for (let x = l + 0.33; x < r - 0.26; x += 0.19)
          panel(x, x + 0.025, base + 1.08, cap - 0.26, 0.15, 0x857a69);
        beam(l + 0.14, r - 0.14, base + 1.095, 0.148, 0.285, 0.081, trim);
      }
    }
    for (let j = 0; j < 5; j++) {
      const y = top - 15.2 + j * 3.006;
      const balcony = entrance || i % 4 === 0 || i % 4 === 3;
      const bottom = balcony ? y + 0.23 : y + 0.841;
      const t = balcony ? 0.94 : 0.72;
      panel(
        u - t - 0.13,
        u + t + 0.13,
        bottom - 0.092,
        y + 2.51,
        0.063,
        0x74685e,
      );
      glass(u - t, u + t, bottom, y + 2.38, 0.093);
      for (const d of [-t, 0, t])
        panel(u + d - 0.036, u + d + 0.036, bottom, y + 2.44, 0.114, trim);
      const drop = 1.44 * Math.pow(rng(i * 5 + j), 2);
      panel(u - t, u + t, y + 2.36 - drop, y + 2.45, 0.142, 0xd4cabb);
      if (drop > 0.27)
        for (let k = 0.14; k < drop; k += 0.14)
          panel(u - t, u + t, y + 2.36 - k, y + 2.378 - k, 0.149, 0x8e8477);
      if (!balcony) {
        beam(u - t - 0.1, u + t + 0.1, y + 0.752, 0.105, 0.26, 0.139, trim);
        continue;
      }
      const depth = entrance ? 1.06 : 0.68,
        L = u - 1.31,
        R = u + 1.31;
      beam(L, R, y + 0.13, depth * 0.5, depth, 0.209, trim);
      panel(L, R, y + 0.24, y + 0.733, depth, entrance ? 0xb48b70 : 0xc2a488);
      for (const x of [L, u, R]) {
        member(
          b,
          f(x, y + 0.69, depth * sign),
          f(x, y + 1.27, depth * sign),
          0.046,
          0.045,
          rail,
        );
        if (x === u) continue;
        b.quad(
          f(x, y + 0.18),
          f(x, y + 0.8),
          f(x, y + 0.8, depth * sign),
          f(x, y + 0.18, depth * sign),
          sandstone,
        );
        member(
          b,
          f(x, y + 1.246),
          f(x, y + 1.246, depth * sign),
          0.041,
          0.039,
          rail,
        );
      }
      for (const h of [0.736, 1.012, 1.249])
        beam(L, R, y + h, depth, 0.046, 0.039, rail);
      if (rng(i * 17 + j + 107) > 0.72) {
        const fabric = [0x476d66, 0xbd9866, 0xb06548][(i + j) % 3];
        b.quad(
          f(L, y + 2.61),
          f(R, y + 2.61),
          f(R, y + 2.124, (depth + 0.21) * sign),
          f(L, y + 2.124, (depth + 0.21) * sign),
          fabric,
        );
        panel(L, R, y + 1.972, y + 2.13, depth + 0.21, fabric);
      }
    }
  }
  return true;
}
