import { buildValeriano, ringTracks } from "./valeriano.ts";
import { streetPole } from "./street-pole.ts";
import { paseoEdge } from "../../core/paseo.ts";
import { promenade } from "./paseo.ts";
import type { Trunk } from "../../core/contact.ts";
import { streetMask } from "./street-mask.ts";
import { mallGrates } from "../../core/mall.ts";
import { alferezGrates } from "../../core/alferez.ts";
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
  avenueOrigin,
  avenueLocal,
  avenueDrains,
  avenueStrokes,
  avenueLamps,
  lampReach,
  lampSetback,
  avenueSlab,
  rampEnd,
  avenueLip,
  pastMedian,
  gardenPoint,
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
  white = 0xf0edde;

function surface(net: Network, s: Site): PointAt {
  return (u, q, h = 0) => {
    const { x, z } = at(u, q, s);
    return [x, net.height(x, z) + h, z];
  };
}
function stations(a: Avenue) {
  const cuts = [a.fromU, a.toU, a.toe];
  for (const c of a.allRows) {
    const middle = (c.lo + c.hi) / 2;
    cuts.push(c.lo - 1, c.lo, middle - 0.225, middle + 0.225, c.hi, c.hi + 1);
  }
  for (let i = Math.ceil(a.fromU); i < a.toU; i += 1.25) cuts.push(i);
  return cuts.sort((x, y) => x - y);
}
const panels = new Map(avenues.map((a) => [a, stations(a)]));
const gutters = avenues.flatMap((a) => {
  const cuts = panels.get(a)!;
  const edge = (u: number, side: number): [number, number] => {
    const lane = crossSection(a, u);
    return [u, side < 0 ? lane.left : lane.right];
  };
  return [-1, 1].flatMap((side) =>
    cuts.slice(1).flatMap((u, i) =>
      side < 0 && pastMedian(a, (cuts[i] + u) / 2)
        ? []
        : avenueLocal(a, {
            a: edge(cuts[i], side),
            b: edge(u, side),
            width: 1.44,
          }),
    ),
  );
});
const bindAvenue = streetMask(
  avenueOrigin,
  avenueStrokes,
  gutters,
  avenueDrains,
  alferezGrates.length + mallGrates.length,
);

// The last garden tapers inside the unpainted area. Its outline is a
// model, constrained by the ends of the measured diagonal stripes.
function medianTip(
  b: Batch,
  net: Network,
  inside: Inside,
  block: (data: number[]) => void,
) {
  const point = (angle: number, scale: number, h: number): V => {
    const p = gardenPoint(angle, scale);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const centre = point(0, 0, 0.145);
  if (!inside(centre[0], centre[2])) return;
  const boundary = [0];
  for (let i = 0; i <= 36; i++) {
    const t = (i * Math.PI) / 36;
    const [x, , z] = point(t, 1, 0);
    boundary.push(x * 10, z * 10);
    if (!i) continue;
    const a = ((i - 1) * Math.PI) / 36;
    function band(
      outer: number,
      inner: number,
      h: number,
      H: number,
      color: number,
    ) {
      b.quad(
        point(a, outer, h),
        point(t, outer, h),
        point(t, inner, H),
        point(a, inner, H),
        color,
      );
    }
    band(1, 1, -0.12, 0.129, 0x948f88);
    band(1, 0.994, 0.129, 0.145, 0xd3cabe);
    band(0.994, 0.958, 0.145, 0.145, i % 2 ? 0xc2bcb1 : 0xd0cbbf);
    band(0.958, 0.94, 0.145, 0.136, 0x8c8278);
    band(0.94, 0.82, 0.136, 0.136, stone);
    band(0.82, 0.804, 0.136, 0.15, 0x887563);
    for (let j = 4; j > 0; j--)
      band(0.201 * j, 0.201 * (j - 1), 0.15, 0.15, 0x6a7645);
  }
  block(boundary);
}

function carriageway(
  b: Batch,
  props: Batch,
  net: Network,
  group: T.Group,
  inside: Inside,
  a: Avenue,
  road: number,
  pavement: Batch,
  posts: Trunk[],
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
      false,
      posts,
    );
  const owner = (u: number, q = 0) => {
    const p = at(u, q, a.site);
    return inside(p.x, p.z);
  };
  const walk = (u: number) => crossSection(a, u);
  const cuts = panels.get(a)!;
  for (let j = 1; j < cuts.length; j++) {
    const u = cuts[j - 1],
      v = cuts[j],
      mid = (u + v) * 0.5;
    if (v - u < 0.0001 || pastMedian(a, mid) || !owner(mid)) continue;
    const a0 = walk(u),
      a1 = walk(v),
      m = walk(mid);
    // Use the physical lip, tactile strip and ramp profile at both
    // edges of each panel, even across streamed sector boundaries.
    for (let i = 0; i < 8; i++) {
      const left = a0.left + ((a0.right - a0.left) * i) / 8;
      const right = a1.left + ((a1.right - a1.left) * i) / 8;
      pavement.quad(
        f(u, left),
        f(v, right),
        f(v, right + (a1.right - a1.left) / 8),
        f(u, left + (a0.right - a0.left) / 8),
        road,
      );
    }
    const h = avenueLip(a, u),
      H = avenueLip(a, v);
    for (const side of [-1, 1]) {
      const l = side > 0 ? a0.right : a0.left,
        r = side > 0 ? a1.right : a1.left;
      const start = (d: number, y: number) => f(u, l + side * d, y);
      const end = (d: number, y: number) => f(v, r + side * d, y);
      const strip = (
        x: number,
        y: number,
        color: number,
        h0 = h,
        H0 = H,
        h1 = h0,
        H1 = H0,
      ) => {
        b.quad(start(x, h0), end(x, H0), end(y, H1), start(y, h1), color);
      };
      strip(0, 0, 0x948f88, -0.28, -0.28, h - 0.016, H - 0.016);
      strip(0, 0.026, 0xd3cabe, h - 0.016, H - 0.016, h, H);
      strip(0.026, 0.18, j % 5 === 0 ? 0xc2bcb1 : 0xd0cbbf);
      strip(0.18, 0.24, 0x8c8278, h, H, h - 0.009, H - 0.009);
      const crossing = m.clear <= 0;
      strip(0.24, 0.84, crossing ? 0xb85c41 : stone, h - 0.009, H - 0.009);
      b.pavement.panel(
        b.xyz.length,
        crossing ? -3 : -2,
        u,
        v,
        0.24,
        0.24,
        0.84,
        0.84,
      );
      const width = (c: typeof a0, x: number, t: number) =>
        side > 0
          ? Math.max(3.35, c.line + a.front + 1.79 - x)
          : x - paseoEdge(a, t);
      const w = width(a0, l, u),
        W = width(a1, r, v);
      const guide =
        crossing &&
        a.allRows.some((c) => Math.abs(mid - (c.lo + c.hi) * 0.5) < 0.225);
      const garden = side < 0 && m.clear > 1;
      const ramp = (
        x: number,
        X: number,
        y: number,
        Y: number,
        color: number,
        code: -2 | -8 = -2,
      ) => {
        b.quad(
          start(x, avenueSlab(a, u, x, side < 0)),
          end(X, avenueSlab(a, v, X, side < 0)),
          end(Y, avenueSlab(a, v, Y, side < 0)),
          start(y, avenueSlab(a, u, y, side < 0)),
          color,
        );
        if (!garden) b.pavement.panel(b.xyz.length, code, u, v, x, X, y, Y);
      };
      const top = rampEnd(a, side < 0);
      ramp(
        0.84,
        0.84,
        top,
        top,
        garden ? 0x6a7645 : guide ? 0xc27c5b : stone,
        guide ? -8 : -2,
      );
      ramp(
        top,
        top,
        w,
        W,
        garden ? 0x6a7645 : guide ? 0xc27c5b : stone,
        guide ? -8 : -2,
      );
      if (side > 0) {
        b.quad(
          start(w, 0.145),
          end(W, 0.145),
          end(W + 0.156, 0.145),
          start(w + 0.156, 0.145),
          0x92755f,
        );
        b.quad(
          start(w + 0.156, 0.145),
          end(W + 0.156, 0.145),
          end(W + 0.156, -0.32),
          start(w + 0.156, -0.32),
          0x887563,
        );
      }
    }
  }
  for (const c of a.allRows) {
    for (const u of [c.lo - 0.69, c.hi + 0.69]) {
      const q = walk(u).left - 0.47;
      if (!owner(u, q)) continue;
      const p = at(u, q, a.site);
      posts.push({ x: p.x, z: p.z, radius: 0.058, fixture: "bollard" });
      member(b, f(u, q, 0.06), f(u, q, 0.98), 0.116, 0.116, 0x343e41);
      member(b, f(u, q, 0.83), f(u, q, 0.93), 0.123, 0.123, 0xe3e4cf);
    }
  }
  for (const u of avenueLamps.get(a)!) {
    const q = walk(u).right + lampSetback;
    if (!owner(u, q)) continue;
    const p = at(u, q, a.site);
    posts.push({ x: p.x, z: p.z, radius: 0.11, fixture: "lamp" });
    const y = net.height(p.x, p.z);
    streetPole(
      props,
      (d, h, along = 0) => {
        const v = at(u + along, q - d, a.site);
        return [v.x, y + h, v.z];
      },
      lampReach,
      7.73,
      0.11,
    );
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
  pavement: Batch | undefined,
  posts: Trunk[],
  block: (data: number[]) => void,
) {
  if (pavement) {
    promenade(b, props, net, inside, block);
    medianTip(b, net, inside, block);
    buildValeriano(b, props, posts, pavement, net, road, inside);
    for (const a of avenues) {
      if (Math.abs(x - a.site.x) < 177 && Math.abs(z - a.site.z) < 370)
        carriageway(b, props, net, group, inside, a, road, pavement, posts);
    }
    bindAvenue(pavement, ringTracks(net));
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
  bool inFelo=abs(feloW.x+32.)<222.&&abs(felo.y)<13.;
  bool onIsland=distance(gcPosition.xz,vec2(46758.1,10874.1))<33.;
  if((inFelo||onIsland)&&distance(vColor.rgb,vec3(.546,.371,.223))<.013){
    vec2 tile=(inFelo?felo:gcPosition.xz)*vec2(2.42,4.84);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 m=abs(fract(tile)-.5);
    float mortar=smoothstep(.443,.493,max(m.x,m.y))*(1.-smoothstep(.15,.64,length(fwidth(tile))));
    diffuseColor.rgb*=.72+.21*hash2(floor(tile))+.17*grain-.24*mortar;
  }
  float rVal=distance(gcPosition.xz,vec2(45468.38,11483.69));
  if(rVal<31.6&&rVal>19.83&&
     (distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009)){
    float variation=gcNoise(gcPosition.xz*.34);
    float tyre=abs(abs(rVal-(rVal<25.26?23.:27.44)+.16*(variation-.5))-.776);
    float channel=1.-smoothstep(.0,.56,rVal-19.84);
    float rubber=1.-smoothstep(.06,.53,tyre);
    float wear=1.-smoothstep(27.4,31.6,rVal);
    diffuseColor.rgb*=1.+wear*(.109-.32*channel-(.17+.12*variation)*rubber-.07*variation);
  }
  if(rVal>17.4 && rVal<19.59 && distance(vColor.rgb,vec3(.347,.231,.156))<.018){
    vec2 p=gcPosition.xz-vec2(45468.382,11483.694);
    float ring=(rVal-17.48)*1.96;
    float phase=atan(p.y,p.x)*.15915494;
    vec2 brick=vec2(phase*(143.+floor(ring)*4.)+.5*mod(floor(ring),2.),ring);
    vec2 edge=abs(fract(brick)-.5);
    float joint=smoothstep(.453,.498,max(edge.x,edge.y))*(1.-smoothstep(.2,.82,fwidth(ring)));
    float clay=.5*gcNoise(p*2.14)+.32*grain+.18*hash2(floor(brick));
    diffuseColor.rgb*=.49+.76*clay-.31*joint;
  }
  if(rVal<19.7&&rVal>12.2 && distance(vColor.rgb,vec3(.4793,.3564,.2462))<.011){
     float dust=gcNoise(gcPosition.xz*.77)*.42+gcNoise(gcPosition.xz*4.4)*.36+grain*.22;
     diffuseColor.rgb*=.49+dust*.69;
  }
  if((rVal<13.2||(abs(feloW.x+32.)<222.&&abs(felo.y)<13.4))&&distance(vColor.rgb,vec3(.1441,.1812,.0595))<.009){
    vec2 g=gcPosition.xz-vec2(45513.,11270.);
    float bed=gcNoise(g*1.52)*.64+gcNoise(g*7.9)*.36;
    diffuseColor.rgb*=.51+.65*bed+.29*grain;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.146,.097,.051),.65*smoothstep(.43,.79,bed));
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
