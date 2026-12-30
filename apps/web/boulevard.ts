import { walkBack, arcadePanel } from "./shop-walk.ts";
import { streetLens } from "./street-lighting.ts";
import type { Trunk } from "../../core/contact.ts";
import { feloHydrants } from "./felo-stops.ts";
import { platform } from "./albahaca.ts";
import type { Group } from "three";
import {
  boulevards,
  kerbWidth,
  stripeQ,
  approachEdges,
  joinsAtEnd,
  extension,
  mallOrigin,
  mallGrates,
  mallMedians,
  mallLocal,
  mallLip,
  mallSlab,
} from "../../core/mall.ts";
import { shoppingMarks } from "../../core/farinos.ts";
import { alferezGrates } from "../../core/alferez.ts";
import { at, frame } from "../../core/light-frame.ts";
import type { Network, Point } from "../../core/network.ts";
import type { Mark } from "../../core/markings.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import { streetMask } from "./street-mask.ts";

function divisions(start: number, end: number, cuts: number[]) {
  const points = [
    start,
    ...cuts.filter((x) => x > start && x < end).sort((a, b) => a - b),
    end,
  ];
  const out = [start];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      length = points[i] - a;
    const steps = Math.ceil(length);
    for (let j = 1; j <= steps; j++) out.push(a + (length * j) / steps);
  }
  return out;
}

const gutters: Mark[] = [];
const stations = boulevards.map((r) => {
  const cuts = [0, 3.25, 4, 4.69, 14];
  const end = joinsAtEnd(r.index);
  const u = divisions(end ? 0 : -12, end ? r.length + 12 : r.length, [
    ...cuts,
    ...cuts.map((x) => r.length - x),
    ...r.stops.flatMap((s) =>
      s.tactile === "yes" ? [s.u - 3.6, s.u - 0.6] : [],
    ),
    -3.25,
    -4.69,
    r.length + 3.25,
    r.length + 4.69,
  ]);
  for (const side of [-1, 1]) {
    const edge = (x: number): [number, number] => {
      const p = at(x, side * kerbWidth(r, x, side), r);
      return [p.x - mallOrigin.x, p.z - mallOrigin.z];
    };
    for (let i = 1; i < u.length; i++)
      gutters.push({ a: edge(u[i - 1]), b: edge(u[i]), width: 1.44 });
  }
  return u;
});
const bindShopping = streetMask(
  mallOrigin,
  shoppingMarks.map(mallLocal),
  gutters,
  mallGrates.map(mallLocal),
  alferezGrates.length,
);

// The last millimetres of the axes do not line up across Felo Monzón.
// Bridge their end sections in world coordinates, leaving the measured
// kerb lines in place. The side towards Fariñós falls away to the island.
function closeMedian(
  b: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  west: (typeof boulevards)[number],
  east: typeof west,
) {
  for (const ring of [true, false]) {
    const end = (west.index === 0) === ring;
    const u = end ? west.length : 0,
      v = end ? 0 : east.length;
    const l = at(u, -kerbWidth(west, u, -1), west),
      r = at(v, -kerbWidth(east, v, -1), east);
    const span = Math.hypot(l.x - r.x, l.z - r.z);
    const dir = end ? 1 : -1;
    const depth = ring ? 0.52 : 2.67;
    const point = (d: number, q: number): V => {
      const a = at(d * dir, 0, l),
        c = at(-d * dir, 0, r);
      const x = a.x + ((c.x - a.x) * q) / span,
        z = a.z + ((c.z - a.z) * q) / span;
      const h = ring
        ? mallSlab(west, u, Math.min(q, span - q)) - (d < 0 ? 0.009 : 0)
        : 0.127;
      const fade = ring ? Math.min(1, Math.max(0, (d - 0.64) / 1.55)) : 0;
      return [x, net.height(x, z) + h + (0.021 - h) * fade, z];
    };
    const bands = ring
      ? [
          depth,
          0.89,
          1.83,
          2.77,
          span / 2,
          span - 2.77,
          span - 1.83,
          span - 0.89,
          span - depth,
        ]
      : [depth, span / 2, span - depth];
    const offsets = ring
      ? [-0.23, 0.14, 0.64, 1.41, 2.19]
      : [-0.38, 0.72, 1.6, 2.61, 3.8, 5.3, 6.45];
    for (let i = 1; i < offsets.length; i++) {
      const d = offsets[i - 1],
        s = offsets[i];
      for (let j = 1; j < bands.length; j++) {
        // Cover both oblique joints under the promenade before
        // narrowing the infill between the two approach pavements.
        const a = !ring && i > 1 && j === 1 ? 5.54 : bands[j - 1],
          c = !ring && i > 1 && j === 2 ? span - 5.54 : bands[j],
          mid = point((d + s) / 2, (a + c) / 2);
        if (inside(mid[0], mid[2]))
          b.quad(
            point(d, a),
            point(s, a),
            point(s, c),
            point(d, c),
            ring ? 0xb7a694 : 0xbfb8ab,
          );
      }
    }
  }
}

// Both sides meet at the same interpolation of the two axes. Subdivide
// at the dark joints visible in both flights, including irregular bays.
function promenade(
  b: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  index: number,
) {
  const west = boulevards[index],
    east = boulevards[index + 1];
  closeMedian(b, net, inside, west, east);
  const { edges, joints } = mallMedians[index / 2];
  const bands = joints.map(([u]) => u);
  const stations = divisions(0, west.length, [
    3.25,
    4.69,
    west.length - 3.25,
    west.length - 4.69,
    ...bands.flatMap((x) => [x - 0.13, x + 0.13]),
  ]);
  const across = (u: number) => {
    const v = east.length * (1 - u / west.length);
    const a = at(u, -kerbWidth(west, u, -1) - 2.77, west),
      c = at(v, -kerbWidth(east, v, -1) - 2.77, east);
    // The opposite road can end 29 cm beyond the perpendicular from
    // this axis. Keep the two inlaid strips on the chord between
    // pavements, including their outer corners at the last panel.
    const left = frame(a, west),
      right = frame(c, west);
    const inlay = (q: number) =>
      at(u + ((right.u - u) * (q - left.q)) / (right.q - left.q), q, west);
    const pt = (p: Point): V => [p.x, net.height(p.x, p.z) + 0.14, p.z];
    const marks = (q: number) => [0.12, -0.12].map((d) => pt(inlay(q + d)));
    return [pt(a), ...marks(edges[0][1]), ...marks(edges[0][0]), pt(c)];
  };
  for (let i = 1; i < stations.length; i++) {
    const u = stations[i - 1],
      v = stations[i],
      mid = (u + v) * 0.5;
    const p = at(mid, -11, west);
    if (!inside(p.x, p.z)) continue;
    const a = across(u),
      c = across(v);
    const band = bands.some((x) => Math.abs(mid - x) < 0.13);
    for (let j = 0; j < 5; j++) {
      const n = j === 2 ? 5 : 1;
      const pt = (ps: V[], k: number): V =>
        ps[j].map((x, i) => x + ((ps[j + 1][i] - x) * k) / n) as V;
      for (let k = 0; k < n; k++) {
        b.quad(
          pt(a, k),
          pt(c, k),
          pt(c, k + 1),
          pt(a, k + 1),
          band || j % 2 ? 0x827972 : 0xbfb8ab,
        );
        b.pavement.panel(
          b.xyz.length,
          -2,
          u,
          v,
          j + k / n,
          j + k / n,
          j + (k + 1) / n,
          j + (k + 1) / n,
        );
      }
    }
  }
}

export function commercialStreet(
  group: Group,
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  road: Batch,
  asphalt: number,
  posts?: Trunk[],
  detail = true,
) {
  for (const [index, r] of boulevards.entries()) {
    const towards = joinsAtEnd(index);
    const link = approachEdges[index];
    const joined =
      net.way(link)[0] === r.way ||
      (index === 2 && net.way(link)[0] === 183863634);
    if (!joined) continue;
    const distance = extension(index, net.len(link));
    const joint = net.point(
      link,
      towards ? distance / net.len(link) : 1 - distance / net.len(link),
    );
    const pos = (u: number, q: number, h = 0): V => {
      const p = at(u, q, r);
      const blend = Math.max(0, (Math.max(-u, u - r.length) - 6) / 6);
      if (blend > 0) {
        const edge = at(0, q, joint),
          tip = at(towards ? r.length + 12 : -12, q, r);
        p.x += (edge.x - tip.x) * blend;
        p.z += (edge.z - tip.z) * blend;
      }
      return [p.x, net.height(p.x, p.z) + h, p.z];
    };
    const owns = (u: number) => {
      const p = at(u, 0, r);
      return inside(p.x, p.z);
    };
    const us = stations[index];
    for (let i = 1; i < us.length; i++) {
      const u = us[i - 1],
        d = us[i],
        mid = (u + d) * 0.5;
      if (!owns(mid)) continue;
      for (const side of [-1, 1]) {
        const a = side * kerbWidth(r, u, side),
          c = side * kerbWidth(r, d, side);
        for (let j = 0; j < 5; j++) {
          road.quad(
            pos(u, (a * j) / 5),
            pos(d, (c * j) / 5),
            pos(d, (c * (j + 1)) / 5),
            pos(u, (a * (j + 1)) / 5),
            asphalt,
          );
        }
        const y = mallLip(r, u),
          Y = mallLip(r, d);
        const point = (v: number, edge: number, gap: number, h: number) =>
          pos(v, edge + side * gap, h);
        const strip = (
          lo: number,
          hi: number,
          color: number,
          h = y,
          H = Y,
          k = h,
          K = H,
        ) => {
          const start = b.xyz.length;
          b.quad(
            point(u, a, lo, h),
            point(d, c, lo, H),
            point(d, c, hi, K),
            point(u, a, hi, k),
            color,
          );
          if (hi <= 0.24)
            b.pavement.kerb(
              start,
              b.xyz.length,
              u,
              d,
              hi === 0 ? h - k : lo,
              hi,
              true,
            );
        };
        strip(0, 0, 0x948f88, -0.36, -0.36, y - 0.018, Y - 0.018);
        strip(0, 0.026, 0xbab5ac, y - 0.018, Y - 0.018, y, Y);
        strip(0.026, 0.18, i % 4 === 0 ? 0xc2bdb2 : 0xb6b0a7);
        strip(0.18, 0.24, 0x837d77, y, Y, y - 0.009, Y - 0.009);
        // A tactile boarding strip does not lower the kerb.
        const tactile =
          (y + Y) / 2 < 0.072 ||
          (side === 1 &&
            r.stops.some(
              (s) => s.tactile === "yes" && mid > s.u - 3.6 && mid < s.u - 0.6,
            ));
        strip(0.24, 0.89, tactile ? 0xb95137 : 0xb6aa9d, y - 0.009, Y - 0.009);
        b.pavement.panel(
          b.xyz.length,
          tactile ? -3 : -2,
          u,
          d,
          0.24,
          0.24,
          0.89,
          0.89,
        );
        for (let j = 0; j < 2; j++) {
          const l = 0.89 + 0.94 * j,
            t = l + 0.94;
          strip(
            l,
            t,
            0xb6aa9d,
            mallSlab(r, u, l),
            mallSlab(r, d, l),
            mallSlab(r, u, t),
            mallSlab(r, d, t),
          );
          b.pavement.panel(b.xyz.length, -2, u, d, l, l, t, t);
        }
        if (side < 0 && mid >= 0 && mid <= r.length) continue;
        // The back of the pavement follows the frontage, independently
        // of the varying distance of the kerb from the road axis.
        const width = (v: number, q: number) => {
          const w = side < 0 ? 5.8 : walkBack(index, v) - q;
          return w + (4.85 - w) * Math.max(0, Math.max(-v, v - r.length) / 12);
        };
        const left = width(u, a),
          right = width(d, c);
        let x = 2.77,
          X = x;
        const strips = side > 0 && index % 2 === 0 ? 8 : 4;
        for (let j = 1; j <= strips; j++) {
          const s = 2.77 + ((left - 2.77) * j) / strips,
            e = 2.77 + ((right - 2.77) * j) / strips;
          b.quad(
            point(u, a, x, 0.14),
            point(d, c, X, 0.14),
            point(d, c, e, 0.14),
            point(u, a, s, 0.14),
            0xbfb8ab,
          );
          if (side > 0 && !(index % 2))
            arcadePanel(b, index, u, d, a + x, c + X, a + s, c + e);
          else b.pavement.panel(b.xyz.length, -2, u, d, x, X, s, e);
          x = s;
          X = e;
        }
        b.quad(
          point(u, a, x, 0.14),
          point(d, c, X, 0.14),
          point(d, c, X + 0.38, -0.4),
          point(u, a, x + 0.38, -0.4),
          0x918975,
        );
      }
    }
    for (let u = 16; u < r.length - 6; u += 30) {
      if (!owns(u)) continue;
      const pole = (d: number, h: number) =>
        pos(u, -kerbWidth(r, u, -1) - 0.66 + d, h);
      // Keep the existing spacing, projection and optical centre on
      // both carriageways. The base follows the median, the head is level.
      const base = pole(0, 0)[1];
      const head = pole(2.7, 8.53)[1];
      const atHead = (d: number, h: number): V => {
        const [x, , z] = pole(d, 0);
        return [x, head + h, z];
      };
      props.post(
        pole(0, 0),
        pole(0, 8.29),
        0.099,
        0.054,
        0x626e74,
        detail ? 10 : 6,
      );
      if (detail) {
        props.post(pole(0, 0.1), pole(0, 0.63), 0.158, 0.131, 0x424f52, 10);
        props.post(pole(0, 0.63), pole(0, 0.72), 0.139, 0.094, 0x879293, 10);
        member(
          props,
          pole(-0.035, 0.85),
          pole(-0.035, 1.34),
          0.141,
          0.135,
          0x475254,
        );
        member(
          props,
          pole(-0.044, 0.88),
          pole(-0.044, 1.31),
          0.129,
          0.134,
          0x76817f,
        );
        props.post(pole(0, 7.89), pole(0, 8.31), 0.074, 0.074, 0x434d52, 10);
      }
      const root = 8.24 + base - head;
      const arm = (t: number) =>
        atHead(2.4 * t, root + (0.26 - root) * (2 * t - t * t));
      const n = detail ? 6 : 1;
      for (let j = 0; j < n; j++)
        member(props, arm(j / n), arm((j + 1) / n), 0.084, 0.08, 0x687379);
      member(
        props,
        atHead(2, 0.202),
        atHead(3.24, 0.202),
        0.395,
        0.12,
        0x48565c,
      );
      member(
        props,
        atHead(2.185, 0.127),
        atHead(3.174, 0.127),
        0.305,
        0.03,
        streetLens(0xffedc4),
      );
      if (detail) {
        member(
          props,
          atHead(2.04, 0.271),
          atHead(3.01, 0.271),
          0.33,
          0.047,
          0x728086,
        );
        for (let j = 0; j < 7; j++) {
          const d = 2.11 + 0.084 * j;
          member(
            props,
            atHead(d, 0.303),
            atHead(d + 0.024, 0.303),
            0.29,
            0.033,
            0x546265,
          );
        }
        for (const d of [2.508, 2.85])
          member(
            props,
            atHead(d, 0.11),
            atHead(d + 0.028, 0.11),
            0.319,
            0.02,
            0x374245,
          );
      }
      props.lamps.push(pole(2.7, 8.53));
    }
    for (const s of r.stops) {
      if (!owns(s.u)) continue;
      const p = at(s.u, Math.max(s.q, kerbWidth(r, s.u, 1) + 0.69), r);
      platform(group, props, net, p, s.ref, s.shelter, "BUS", s.bench, posts);
    }
    if (index % 2 === 0) promenade(b, net, inside, index);
  }
  feloHydrants(props, net, inside, posts);
  bindShopping(road);
}

// Return signed distances to the two lane centres and edge lines.
// Interpolate along the measured road, including the opposing carriageway.
function wearFrame(index: number) {
  const r = boulevards[index],
    { left, middle, right } = r;
  const params = (u: number) => {
    const m = stripeQ(middle, u),
      a = left ? stripeQ(left, u) : -4.93,
      d = stripeQ(right, u);
    return (
      "vec4(" +
      [(a + m) / 2, (d + m) / 2, a, d].map((n) => n.toFixed(5)).join(",") +
      ")"
    );
  };
  const c = Math.cos(r.yaw),
    s = Math.sin(r.yaw);
  return `{
 vec2 delta=gcPosition.xz-vec2(${r.x.toFixed(2)},${r.z.toFixed(2)});
 vec2 axis=vec2(${c.toFixed(7)},${s.toFixed(7)});
 float q=dot(delta,vec2(-axis.y,axis.x));
 float u=dot(delta,axis);
 float reach=q>0.?mix(${(r.profile?.first ?? r.outer).toFixed(3)},${(r.profile?.last ?? r.outer).toFixed(3)},u/${r.length.toFixed(5)}):4.93;
 float lip=reach+((q>0.?${r.crossings[0].right.toFixed(2)}:${r.crossings[0].left.toFixed(2)})-reach)*clamp((14.-u)/10.,0.,1.)+
 ((q>0.?${r.crossings[1].right.toFixed(2)}:${r.crossings[1].left.toFixed(2)})-reach)*clamp((14.-(${r.length.toFixed(4)}-u))/10.,0.,1.);
 gutterMall=lip-abs(q);
 lanesMall=vec4(q)-mix(${params(0)},${params(r.length)},dot(delta,axis)/${r.length.toFixed(3)});
 }`;
}

// Tile joints, repairs, wheel wear and parking strip dust in a shared
// map frame. Keep the two carriageways in phase across streaming cells.
export const boulevardMaterial = `
 if(gcPosition.x>45145. && gcPosition.x<45371. && gcPosition.z>11808. && gcPosition.z<12227.){
    bool north=gcPosition.z<12045.;
    vec2 deltaMall=gcPosition.xz-(north?vec2(45327.,11817.3):vec2(45221.8,12081.1));
    vec2 axisMall=north?vec2(-.367946,.929847):vec2(-.37749,.926014);
    float alongMall=dot(deltaMall,axisMall);
    float crossMall=dot(deltaMall,axisMall.yx*vec2(1.,-1.));
    float spacing=north?21.7:22.3;
    float offsetMall=abs(crossMall-(crossMall<spacing*.5?0.:spacing));
    if(offsetMall<17. && alongMall>0. && alongMall<(north?195.4:135.9)){
      vec2 uv=vec2(alongMall,crossMall);
      bool roadMall=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
      if(roadMall){
        vec4 lanesMall;float gutterMall;
        if(north){
          if(crossMall<spacing*.5)${wearFrame(0)}else${wearFrame(1)}
        }else{
          if(crossMall<spacing*.5)${wearFrame(2)}else${wearFrame(3)}
        }
        float rut=abs(min(abs(lanesMall.x),abs(lanesMall.y))-.78+(gcNoise(uv*vec2(.17,.61))-.5)*.11);
        vec2 repairsMall=uv+vec2(.085,.01)*gcNoise(uv*5.);
        float seams=abs(fract(repairsMall.x*.047)-.5);
        float border=1.-smoothstep(.0008,.0032+fwidth(seams),seams);
        vec2 key=floor(vec2(repairsMall.x*.047+.5,crossMall*.305));
        float scar=hash2(key);
        float rough=gcNoise(uv*vec2(.54,5.3))-.5;
        float dust=smoothstep(-.1,1.26,max(-lanesMall.z,lanesMall.w));
        diffuseColor.rgb*=1.02-.14*(1.-smoothstep(.035,.48,rut))+.132*rough+.118*(scar-.5)-.28*border;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.092,.071),dust*(.08+.33*grain));
        diffuseColor.rgb*=.59+.41*smoothstep(0.,.43,gutterMall);
        float grit=gcNoise(uv*vec2(2.5,17.))*.57+grain*.43;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.115,.063),.51*(1.-smoothstep(.2,.62,gutterMall))*smoothstep(.43,.88,grit));
      }else if(gcPaving.x>-.5 && (distance(vColor.rgb,vec3(.521,.479,.407))<.02 || distance(vColor.rgb,vec3(.456,.418,.352))<.021 || distance(vColor.rgb,vec3(.474,.392,.304))<.021)){
        vec2 tiles=uv*vec2(2.06,2.1);
        vec2 edgeMall=abs(fract(tiles)-.5);
        float joint=(1.-smoothstep(.0,.034,min(edgeMall.x,edgeMall.y)))*(1.-smoothstep(.02,.4,length(fwidth(tiles))));
        diffuseColor.rgb*=.72+.21*hash2(floor(tiles+.5))+.17*grain+.13*gcNoise(uv*.74)-joint*.26;
      }
    }
 }
`;
