import * as T from "three";
import {
  alferez,
  alferezMarks,
  alferezGrates,
  alferezWalk,
  southAxis,
  westAxis,
  eastAxis,
  northAxis,
} from "../../core/alferez.ts";
import { mixPoint } from "../../core/feria.ts";
import { at, frame } from "../../core/light-frame.ts";
import { distance, rng, type Network, type Point } from "../../core/network.ts";
import { local, type Parked } from "../../core/parking.ts";
import { cars } from "../../core/vehicle.ts";
import { rasterize, paintTexture } from "./paint-mask.ts";
import type { Mark } from "../../core/markings.ts";
import { paving } from "../../core/alferez-walk.json";
import type { Batch, V } from "./world.ts";

const stones = paving[0];
export function alferezParking(net: Network) {
  const n = net.nearest(southAxis, 3);
  if (!n.edge || net.way(n.edge)[0] !== alferez.ways[2]) return [];
  const trees: Point[] = [];
  for (let cx = 287; cx <= 288; cx++)
    for (let cz = 68; cz <= 69; cz++)
      for (const [kind, , x, z] of net.palmas?.layers[cx * 512 + cz] ?? [])
        if (kind === "tree" || kind === "palm")
          trees.push({ x: x / 10, z: z / 10 });
  const rand = rng(alferez.ways[2]),
    row: Parked[] = [];
  for (const sign of [-1, 1])
    for (let u = 9; u < 122; u += 6.15) {
      if (rand() < (sign < 0 ? 0.21 : 0.58)) continue;
      const index = [0, 1, 2, 4, 5, 7, 9, 10][Math.floor(rand() * 8)];
      const p = at(u + 0.3 * rand(), sign * (4.25 + 0.08 * rand()), southAxis);
      if (
        trees.some((t) => {
          const { along, right } = local(t, p);
          return (
            Math.abs(along) < cars[index].length / 2 + 0.5 &&
            Math.abs(right) < cars[index].width / 2 + 0.5
          );
        })
      )
        continue;
      row.push({ ...p, index, yaw: p.yaw + (sign < 0 ? Math.PI : 0) });
    }
  return row;
}
// Separate the long strips before triangulating the junction. This avoids
// very thin triangles extending across several terrain cells.
const corners = alferezWalk.map((ps, i) => {
  const start = ps.findIndex((p) => distance(p, alferez) < [29, 18, 20, 28][i]);
  const end =
    ps.length -
    1 -
    ps
      .slice()
      .reverse()
      .findIndex((p) => distance(p, alferez) < [18, 20, 28, 29][i]);
  return {
    first: ps.slice(0, start + 1).reverse(),
    middle: ps.slice(start, end + 1),
    last: ps.slice(end),
  };
});
const court = corners.flatMap((c) => c.middle);
const faces = T.ShapeUtils.triangulateShape(
  court.map((p) => new T.Vector2(p.x, p.z)),
  [],
);
const arms = corners.map((c, index) => {
  const a = c.last,
    b = corners[(index + 1) % 4].first;
  const sample = (ps: Point[]) => {
    const d = [0];
    for (let i = 1; i < ps.length; i++)
      d.push(d[i - 1] + distance(ps[i], ps[i - 1]));
    const length = d.at(-1)!;
    const point = (t: number) => {
      const s = t * length;
      let j = 1;
      while (j < d.length - 1 && d[j] < s) j++;
      return mixPoint(ps[j - 1], ps[j], (s - d[j - 1]) / (d[j] - d[j - 1]));
    };
    return { point, length };
  };
  return [sample(a), sample(b)];
});
const lamps = [
  ...[33, 60, 85].map((u) => at(u, -4.47, westAxis)),
  ...[21, 55, 83].map((u) => at(u, 4.59, eastAxis)),
  at(-19, 6.83, northAxis),
  ...[16, 41, 66, 91, 116].map((u) => at(u, -6.47, southAxis)),
];

// Whole-metre origins keep sample centres identical on adjoining sectors.
// Crop each mask to the road vertices, including straddling triangles.
const gutters: Mark[] = alferezWalk.flatMap((ps) =>
  ps.slice(1).map((b, j) => {
    const a = ps[j];
    return {
      a: [a.x - alferez.x, a.z - alferez.z],
      b: [b.x - alferez.x, b.z - alferez.z],
      width: 1.44,
    } satisfies Mark;
  }),
);
// A triangle can touch at most one drain. Carry its index without a
// separate set of vertices, a draw call or a height offset.
const inlets = alferezGrates.map(({ a, b }) => ({
  x: (a[0] + b[0]) / 2,
  z: (a[1] + b[1]) / 2,
}));
function inlet(x: number, z: number) {
  for (let i = 0; i < inlets.length; i++) {
    const p = inlets[i];
    // Road triangles have a diagonal below 2 m. Include a full margin
    // around the ends so the whole filter footprint sees one rectangle.
    if (Math.abs(x - p.x) < 3 && Math.abs(z - p.z) < 3) return i;
  }
  return -1;
}
export function bindAlferez(b: Batch) {
  if (!b.xyz.length) return;
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  let id = -10;
  for (let j = 0; j < b.xyz.length; j += 3) {
    const x = b.xyz[j] - alferez.x,
      z = b.xyz[j + 2] - alferez.z;
    if (j % 9 === 0) id = -11 - inlet(x, z);
    b.pavement.add(j, j + 3, id, x, z);
    left = Math.min(left, x);
    top = Math.min(top, z);
    right = Math.max(right, x);
    bottom = Math.max(bottom, z);
  }
  const density = 20,
    x = Math.floor(left) - 1,
    z = Math.floor(top) - 1;
  const W = density * (Math.ceil(right) + 1 - x),
    H = density * (Math.ceil(bottom) + 1 - z);
  const bytes = new Uint8Array(2 * W * H);
  rasterize(alferezMarks, density, W, H, x, z, bytes, 2);
  rasterize(gutters, density, W, H, x, z, bytes, 2, 1, true);
  b.paint = paintTexture(bytes, W, H, T.RGFormat);
  b.paint.userData.bounds = new T.Vector3(x, z, density);
}

export function buildAlferez(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  asphalt: number,
  detail: boolean,
) {
  const f = (p: Point, h = 0): V => [p.x, net.height(p.x, p.z) + h, p.z];
  const tri = (a: Point, c: Point, d: Point) => {
    const l = distance(a, c),
      m = distance(c, d),
      r = distance(d, a);
    if (Math.max(l, m, r) < 1.76) {
      b.tri(f(a), f(c), f(d), asphalt);
      return;
    }
    if (m > l && m >= r) return tri(c, d, a);
    if (r > l) return tri(d, a, c);
    const mid = mixPoint(a, c, 0.5);
    tri(a, mid, d);
    tri(mid, c, d);
  };
  if (inside(alferez.x, alferez.z))
    for (const [i, j, k] of faces) tri(court[i], court[j], court[k]);
  for (const [a, c] of arms) {
    const n = Math.ceil(Math.max(a.length, c.length) / 1.07);
    for (let j = 0; j < n; j++) {
      const p = a.point(j / n),
        q = c.point(j / n);
      if (!inside(p.x, p.z)) continue;
      const r = a.point((j + 1) / n),
        s = c.point((j + 1) / n);
      for (let k = 0; k < 11; k++)
        b.quad(
          f(mixPoint(p, q, k / 11)),
          f(mixPoint(p, q, (k + 1) / 11)),
          f(mixPoint(r, s, (k + 1) / 11)),
          f(mixPoint(r, s, k / 11)),
          asphalt,
        );
    }
  }
  bindAlferez(b);
  for (const walk of alferezWalk) {
    for (let j = 1; j < walk.length; j++) {
      const a = walk[j - 1],
        c = walk[j];
      if (!inside(a.x, a.z)) continue;
      const pt = (p: typeof a, d: number, h: number) =>
        f({ x: p.x + d * p.nx, z: p.z + d * p.nz }, h);
      const strip = (
        d: number,
        e: number,
        y: number,
        z: number,
        col: number,
      ) => {
        b.quad(
          pt(a, d, a.h + y),
          pt(c, d, c.h + y),
          pt(c, e, c.h + z),
          pt(a, e, a.h + z),
          col,
        );
        if (d === 0.222)
          b.pavement.panel(
            b.xyz.length,
            low ? -3 : -2,
            a.station,
            c.station,
            d,
            d,
            e,
            e,
          );
      };
      const low = a.h + c.h < 0.134;
      strip(0, 0, -0.4, -0.014, 0x817c71);
      strip(0, 0.026, -0.014, 0, 0xb6ac9c);
      strip(0.026, 0.193, 0, 0, j % 3 ? 0xc1baad : 0xb8b1a3);
      strip(0.193, 0.222, 0, -0.012, 0x746e64);
      strip(0.222, 0.831, -0.012, -0.012, low ? 0x9b472f : 0xaaa79f);
      const wide = a.width > 2.65;
      b.quad(
        pt(a, 0.831, a.h - 0.012),
        pt(c, 0.831, c.h - 0.012),
        pt(c, c.width, 0.138),
        pt(a, a.width, 0.138),
        wide ? 0x878e98 : 0xaaa79f,
      );
      if (!wide)
        b.pavement.panel(
          b.xyz.length,
          -2,
          a.station,
          c.station,
          0.831,
          0.831,
          a.width,
          c.width,
        );
      b.quad(
        pt(a, a.width, 0.138),
        pt(a, a.width, -0.6),
        pt(c, c.width, -0.6),
        pt(c, c.width, 0.138),
        0x897863,
      );
    }
  }
  if (inside(46065, 11027)) fairLot(b, props, net, detail);
  if (inside(46069, 10944)) scrub(props, net, detail);
  for (const l of lamps) {
    if (!inside(l.x, l.z)) continue;
    const sign = l.yaw === eastAxis.yaw || l.yaw === northAxis.yaw ? -1 : 1;
    const top = (q: number, h: number): V => {
      const p = at(0, q * sign, l);
      return [p.x, net.height(l.x, l.z) + h, p.z];
    };
    props.beam(top(0, 0.08), top(0, 7.43), 0.071, 0x53595b);
    props.beam(top(0, 0.07), top(0, 0.78), 0.128, 0x44484a);
    props.beam(top(0, 7.35), top(1.46, 7.77), 0.053, 0x687074);
    props.beam(top(1.42, 7.77), top(2.33, 7.77), 0.144, 0x53595b);
    props.beam(top(1.48, 7.67), top(2.28, 7.67), 0.097, 0xffefd1);
  }
}
export const alferezShader = `
 vec2 feriaCross=gcPosition.xz-vec2(46046.6,10906.1);
 if(abs(feriaCross.x)<110. && feriaCross.y> -55. && feriaCross.y<180.){
  vec2 sideCross=feriaCross-vec2(-5.7,40.4);
  vec2 southCross=vec2(dot(sideCross,vec2(-.22138,.97521)),dot(sideCross,vec2(-.97521,-.22138)));
  if(distance(vColor.rgb,vec3(.2423,.2705,.314))<.003){
   vec2 p=southCross-vec2(${stones.phase},${stones.edges[0]});
   vec2 uv=p/vec2(${stones.pitch},${(stones.edges[1] - stones.edges[0]).toFixed(4)});
   vec2 line=abs(fract(uv+.5)-.5);
   vec2 aa=min(vec2(.12),fwidth(uv));
   vec2 border=vec2(1.)-smoothstep(vec2(.068)-.5*aa,vec2(.082)+aa,line);
   vec2 tile=uv*vec2(8.,7.);
   vec2 block=abs(fract(tile)-.5);
   float seam=smoothstep(.435,.49,max(block.x,block.y))*(1.-smoothstep(.06,.68,length(fwidth(block))));
   float value=mix(.19,.41,max(border.x,border.y));
   diffuseColor.rgb=vec3(value)*(.77+.14*grain+.13*hash2(floor(tile))-.36*seam+.2*gcNoise(p*.63));
   #ifdef WET_STREET
      diffuseColor.rgb*=.72;
   #endif
  }
  if(distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009){
   vec2 axisF=feriaCross.x<0.?vec2(.845,-.535):vec2(.91465,-.40424);
   vec2 lane=vec2(dot(feriaCross,axisF),dot(feriaCross,vec2(-axisF.y,axisF.x)));
   vec2 provision=vec2(dot(feriaCross,vec2(-.1397,.9902)),dot(feriaCross,vec2(-.9902,-.1397)));
   if(southCross.x>0.) provision=southCross;
   if(abs(provision.y)<abs(lane.y))lane=provision;
   float wheel=abs(abs(abs(lane.y)-1.56)-.78+(gcNoise(lane*.11)-.5)*.24);
   float stain=gcNoise(lane*vec2(.42,3.8));
   float shoulder=smoothstep(3.12,3.54,abs(lane.y));
   float rubbed=1.-smoothstep(.065,.42,wheel);
   diffuseColor.rgb*=1.067-rubbed*(.092+.18*stain)-shoulder*(.18+.19*stain);
  }
 }`;
export const alferezLights = `
 if(abs(feriaCross.x)<110. && feriaCross.y> -55. && feriaCross.y<180.){
 float nightCross=0.;
 #if NUM_HEMI_LIGHTS > 0
 nightCross=1.-smoothstep(.26,.76,hemisphereLights[0].skyColor.b);
 #endif
 if(nightCross>.004){
 float pools=0.;
 ${lamps.map((p) => `{vec2 d=feriaCross-vec2(${(p.x - alferez.x).toFixed(2)},${(p.z - alferez.z).toFixed(2)});pools+=exp(-dot(d,d)*.012);}`).join("\n")}
 outgoingLight+=nightCross*pools*diffuseColor.rgb*vec3(.69,.55,.37);
 if(distance(vColor.rgb,vec3(1.,.863,.638))<.007)outgoingLight+=nightCross*vec3(1.,.86,.61);
 }
 }`;

// The newer orthophoto shows a cleared patch within the fenced plot.
// Occupancy behind the fence is scenery, independent of the playable bays.
function fairLot(b: Batch, props: Batch, net: Network, detail: boolean) {
  const origin = { x: 46065, z: 11027, yaw: 1.715 };
  const pose = (u: number, q: number) => at(u, q, origin);
  const ground = (u: number, q: number, h = 0.03): V => {
    const p = pose(u, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const rand = rng(583830379);
  for (let i = -38; i < 40; i += 2) {
    for (let q = -16; q < 17; q += 2) {
      const r = 1 - (Math.abs(i) / 41) ** 4 - (Math.abs(q) / 19) ** 4;
      if (
        r < 0 ||
        (q > 9 && i > 8) ||
        (q < -10 && i > 7) ||
        (q > 11 && i < -19)
      )
        continue;
      b.quad(
        ground(i, q),
        ground(i + 2, q),
        ground(i + 2, q + 2),
        ground(i, q + 2),
        0x6a6863,
      );
    }
  }
  for (const [row, first, last] of [
    [-13.2, -26, -1],
    [-2.65, -22, 32],
    [2.5, -13, 32],
    [12, -12, 6],
  ]) {
    for (let i = first; i < last; i += 2.72) {
      if (rand() < 0.22) continue;
      const dir = rand() > 0.5 ? 1 : -1;
      const car = {
        ...pose(i, row + 0.31 * (rand() - 0.5)),
        yaw: origin.yaw + Math.PI * 0.5 * dir + 0.062 * (rand() - 0.5),
      };
      const h = net.height(car.x, car.z);
      const shape = (d: number, q: number, v: number): V => {
        const p = at(d, q, car);
        return [p.x, h + v, p.z];
      };
      const tone = [
        0xc5c2b9, 0x3f454d, 0xcdcfd1, 0x2d3542, 0xb53f36, 0x26629b, 0xebece7,
      ][Math.floor(rand() * 7)];
      const tall = rand() > 0.64;
      const sections = [
        [-2, 0.79, 0.69],
        [-1.67, 0.88, 0.86],
        [-1.04, 0.71, tall ? 1.57 : 1.4],
        [0.44, 0.68, tall ? 1.54 : 1.37],
        [1.22, 0.84, 0.83],
        [2.03, 0.79, 0.69],
      ];
      const side = (j: number, k: number) =>
        shape(sections[j][0], sections[j][1] * k, sections[j][2]);
      for (let j = 1; j < sections.length; j++) {
        const glass = j === 2 || j === 4;
        props.quad(
          side(j - 1, -1),
          side(j, -1),
          side(j, 1),
          side(j - 1, 1),
          glass ? 0x323d45 : tone,
        );
        for (const sign of [-1, 1]) {
          const sill = (k: number, v: number) =>
            shape(sections[k][0], 0.865 * sign, v);
          props.quad(
            sill(j - 1, 0.17),
            sill(j, 0.17),
            sill(j, 0.76),
            sill(j - 1, 0.76),
            tone,
          );
          props.quad(
            sill(j - 1, 0.76),
            sill(j, 0.76),
            side(j, sign),
            side(j - 1, sign),
            j === 1 || j === 5 ? tone : 0x263743,
          );
        }
      }
      for (const dir of [-1, 1]) {
        const j = dir > 0 ? 5 : 0,
          x = sections[j][0];
        props.quad(
          side(j, -1),
          side(j, 1),
          shape(x, 0.86, 0.17),
          shape(x, -0.86, 0.17),
          tone,
        );
        for (const sign of [-1, 1]) {
          props.beam(
            shape(x + dir * 0.02, sign * 0.43, 0.56),
            shape(x + dir * 0.02, sign * 0.76, 0.56),
            0.067,
            dir > 0 ? 0xcad3d6 : 0x9d1c16,
          );
          if (detail) {
            for (let k = 0; k < 8; k++) {
              const wheel = (a: number) =>
                shape(
                  dir * 1.35 + 0.32 * Math.cos(a),
                  sign * 0.886,
                  0.32 + 0.32 * Math.sin(a),
                );
              props.tri(
                wheel((k * Math.PI) / 4),
                wheel(((k + 1) * Math.PI) / 4),
                shape(dir * 1.35, sign * 0.886, 0.32),
                0x252528,
              );
            }
          }
        }
      }
      b.quad(
        ...([-1, 1].flatMap((s) =>
          [s, -s].map((t) => ground(i + s * 1.1, row + t * 2.26, 0.056)),
        ) as [V, V, V, V]),
        0x363738,
      );
    }
  }
}

function scrub(b: Batch, net: Network, detail: boolean) {
  const rand = rng(1248256105);
  for (let i = 0; i < (detail ? 540 : 121); i++) {
    const t = rand(),
      z = 10916 + 72 * t;
    const x = 46053 - 13 * t + rand() * (26 + 21 * t);
    if ((x > 46075 && t < 0.22) || Math.abs(x - (46079 - 19 * t)) < 0.95)
      continue;
    const h = net.height(x, z);
    const r = 0.18 + 0.49 * rand();
    const color = [0x86804d, 0x686735, 0x9a8351, 0x68643b, 0x787653][
      Math.floor(rand() * 5)
    ];
    for (let j = 0; j < 6; j++) {
      const a = j * 2.39,
        c = r * Math.cos(a),
        s = r * Math.sin(a);
      b.tri(
        [x - s * 0.29, h - 0.11, z + c * 0.29],
        [x + s * 0.29, h - 0.11, z - c * 0.29],
        [x + c, h + r * (0.5 + rand()), z + s],
        color,
      );
    }
  }
}
