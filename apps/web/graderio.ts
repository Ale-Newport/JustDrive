import type { Network } from "../../core/network.ts";
import { at } from "../../core/light-frame.ts";
import { blend } from "../../core/profile.ts";
import { northWalk } from "../../core/norte-frame.ts";
import {
  courtPoint,
  courtLayout,
  flights,
  halfStair,
  hillPoint,
  hillFrame,
  hillSurvey,
  hillProfile,
  pitchRing,
  promenadeLevel,
  upperLine,
} from "../../core/graderio.ts";
import type { Batch, V } from "./world.ts";
import { upperCourts } from "./patio-alto.ts";
import { member } from "./matias.ts";
import { streetLens } from "./street-lighting.ts";

type XYZ = (u: number, v: number, h?: number) => V;
type Block = (data: number[]) => void;
const steel = 0x40545b,
  limestone = 0xc6bcac;
// Darken joints on the risers and the shaded side of the retaining
// wall. The two triangles in a panel share their endpoint weights.
function shade(b: Batch, weights: number[]) {
  for (const [i, index] of [0, 1, 2, 2, 3, 0].entries())
    for (let c = 0; c < 3; c++)
      b.rgb[b.rgb.length - 18 + 3 * i + c] *= weights[index];
}
function wall(b: Batch, a: V, c: V, depth: number, block?: Block) {
  const j = b.xyz.length;
  b.quad(
    a,
    c,
    [c[0], c[1] - depth, c[2]],
    [a[0], a[1] - depth, a[2]],
    0xa99c86,
  );
  shade(b, [1, 1, 0.43, 0.43]);
  const dx = c[0] - a[0],
    dz = c[2] - a[2],
    d = Math.hypot(dx, dz);
  if (d < 1e-5) return;
  b.pavement.add(j, b.xyz.length, 10, dx / d, dz / d);
  if (block) {
    const p = (a: V, s: number) => [
      10 * a[0] - (s * dz) / d,
      10 * a[2] + (s * dx) / d,
    ];
    block([0, ...p(a, -0.65), ...p(a, 0.65), ...p(c, 0.65), ...p(c, -0.65)]);
  }
}
function rail(b: Batch, a: V, c: V, metal = steel) {
  const count = Math.ceil(Math.hypot(a[0] - c[0], a[2] - c[2]) / 1.28);
  const p = (t: number, h: number): V => [
    blend(a[0], c[0], t),
    blend(a[1], c[1], t) + h,
    blend(a[2], c[2], t),
  ];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    member(b, p(t, -0.024), p(t, 1.022), 0.048, 0.051, metal);
    member(b, p(t, -0.004), p(t, 0.042), 0.098, 0.097, 0x646963);
  }
  for (const h of [0.46, 0.73, 1.02])
    member(
      b,
      p(0, h),
      p(1, h),
      h === 1.02 ? 0.062 : 0.035,
      h === 1.02 ? 0.054 : 0.035,
      metal,
    );
}
function panel(
  b: Batch,
  p: XYZ,
  x: number,
  y: number,
  X: number,
  Y: number,
  color = limestone,
) {
  b.quad(p(x, y), p(X, y), p(X, Y), p(x, Y), color);
  b.pavement.panel(b.xyz.length, -2, x, X, y, y, Y, Y);
}
export function schoolHill(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  block: Block,
) {
  const start = northWalk[0];
  if (!inside(start.x, start.z)) return;
  const { low, rise } = hillProfile(net);
  const step =
    (i: number): XYZ =>
    (u, v, h = 0) => {
      const p = hillPoint(u, v);
      return [p.x, low + 0.148 + rise * i + h, p.z];
    };
  const foot = step(0),
    turn = step(flights[1].before),
    rest = step(flights[2].before);
  // Two modelled wall lights share the street light grid. Their
  // mounting locations are design assumptions for the simulator.
  for (const [x, v, level] of [
    [-3.63, 0.43, 5],
    [-0.44, 5.46, 19],
  ]) {
    const at = step(level);
    const spot = (u: number, d: number, h: number) =>
      at(x + (x < -1 ? u : -d), v + (x < -1 ? d : u), 3.64 + h);
    member(props, spot(0, -0.44, 0), spot(0, 0.06, 0), 0.108, 0.102, steel);
    member(
      props,
      spot(-0.27, 0, -0.045),
      spot(0.27, 0, -0.045),
      0.28,
      0.13,
      0x3c4748,
    );
    member(
      props,
      spot(-0.22, 0, -0.127),
      spot(0.22, 0, -0.127),
      0.21,
      0.041,
      streetLens(0xffefd1),
    );
    props.lamps.push(spot(0, 0, -0.127));
  }
  // Flare the bottom apron to the exact edge of the old pavement.
  const join = (d: number): V => {
    const p = at(0, d * start.stretch, start);
    return [p.x, low + 0.148, p.z];
  };
  b.quad(
    join(-0.86),
    join(0.86),
    foot(-5.22, 2.08),
    foot(-7.22, 2.08),
    limestone,
  );
  panel(b, foot, -7.22, 0.12, -5.22, 2.08);
  // Close the recess back to the podium without extending the
  // longitudinal sidewalk through the lower treads.
  panel(b, foot, -7.22, -1.34, -5.22, 0.12);
  wall(b, foot(-5.22, -1.34), foot(-5.22, 0.12), 1.1);
  wall(b, foot(-7.22, -1.34), foot(-5.22, -1.34), 1.1);
  wall(b, foot(-7.22, 0.12), foot(-5.22, 0.12), 0.58);
  panel(b, turn, -2.05, 0.12, -0.09, 2.08);
  panel(b, rest, -2.05, 4.94, -0.09, 6);
  wall(b, turn(-2.05, 0.12), turn(-0.09, 0.12), 3);
  wall(b, rest(-2.05, 4.94), rest(-2.05, 6), 4.6, block);
  rail(props, turn(-1.96, 0.21), turn(-0.18, 0.21));
  rail(props, turn(-0.18, 0.21), turn(-0.18, 1.99));
  for (const side of [-1, 1])
    rail(props, rest(-1.07 + side * 0.89, 4.94), rest(-1.07 + side * 0.89, 6));
  for (const f of flights) {
    const pitch = f.run / f.count;
    const pos = (i: number, d: number, r: number, h = 0) =>
      step(f.before + r)(
        f.x + i * pitch * f.dx - d * f.dv,
        f.v + i * pitch * f.dv + d * f.dx,
        h,
      );
    for (let i = 0; i < f.count; i++) {
      const p: XYZ = (t, d, h = 0) => pos(i + t, d, i + 1, h);
      const w = halfStair;
      b.quad(
        p(0, -w),
        p(1, -w),
        p(1, w),
        p(0, w),
        i % 3 === 0 ? 0xc7bdae : 0xd0c7b9,
      );
      shade(b, [1, 0.69, 0.69, 1]);
      b.quad(p(0, -w, -rise), p(0, w, -rise), p(0, w), p(0, -w), 0x897d6d);
      shade(b, [0.67, 0.67, 0.95, 0.95]);
      b.quad(
        p(0.08, -0.8, 0.003),
        p(0.18, -0.8, 0.003),
        p(0.18, 0.8, 0.003),
        p(0.08, 0.8, 0.003),
        0x6a685d,
      );
      for (const side of [-1, 1]) {
        wall(b, p(0, w * side), p(1, w * side), 5.5);
        b.quad(
          p(0, w * side, 0.006),
          p(1, w * side, 0.006),
          p(1, 0.815 * side, 0.006),
          p(0, 0.815 * side, 0.006),
          0xb2ab98,
        );
      }
    }
    for (const side of [-1, 1]) {
      const edge = (t: number, d: number) =>
        pos(t * f.count, d * side, t * f.count);
      const p = edge(0, 0.9),
        q = edge(1, 0.9);
      // A solid sloping stringer carries the posts clear of the stair noses.
      member(
        props,
        [p[0], p[1] + 0.125, p[2]],
        [q[0], q[1] + 0.125, q[2]],
        0.14,
        0.242,
        0xb5ab9a,
      );
      rail(props, p, q);
    }
    const square = (i: number, d: number) => {
      const [x, , z] = pos(i, d, 0);
      return [10 * x, 10 * z];
    };
    block([
      0,
      ...square(0, -halfStair),
      ...square(0, halfStair),
      ...square(f.count, halfStair),
      ...square(f.count, -halfStair),
    ]);
  }
  // The triangular strip between the lower ramp and the retaining
  // wall follows the ramp grade. Cap the exposed fill at the foot.
  for (let i = 1; i <= 2; i++) {
    const a = northWalk[i - 1],
      d = northWalk[i];
    const back = (k: number, t: number): V => {
      const x = at(0, 1.015 * a.stretch, a),
        z = at(0, 1.015 * d.stretch, d);
      const e = hillFrame({ x: blend(x.x, z.x, k), z: blend(x.z, z.z, k) });
      const p = hillPoint(blend(e.u, -2.047, t), Math.min(21.86, e.v));
      return [
        p.x,
        blend(net.height(a.x, a.z), net.height(d.x, d.z), k) + 0.062,
        p.z,
      ];
    };
    if (i === 1) {
      b.quad(
        foot(-5.22, 2.08, -0.086),
        foot(-2.047, 2.08, -0.086),
        back(0, 1),
        back(0, 0),
        0x897456,
      );
      b.tri(join(0.86), foot(-5.22, 2.08), back(0, 0), 0xb2ab98);
    }
    const end =
      i === 1
        ? 1
        : (21.86 - hillFrame(a).v) / (hillFrame(d).v - hillFrame(a).v);
    for (let j = 0; j < 8; j++) {
      const l = (j * end) / 8,
        r = ((j + 1) * end) / 8;
      b.quad(back(l, 0), back(l, 1), back(r, 1), back(r, 0), 0x897456);
      shade(b, [0.88, 0.5, 0.5, 0.88]);
      const m = (l + r) * 0.5;
      const pos = back(m, 0.52);
      const [x, y, z] = pos;
      if (Math.hypot(x - back(m, 0)[0], z - back(m, 0)[2]) > 0.44) {
        for (let leaf = 0; leaf < 18; leaf++) {
          const theta = leaf * 2.39996 + j;
          const dx = Math.cos(theta),
            dz = Math.sin(theta);
          const size = 0.21 + 0.014 * leaf;
          const tip: V = [
            x + size * dx,
            y + 0.47 - 0.013 * leaf,
            z + size * dz,
          ];
          const left: V = [
            x + 0.14 * dx - 0.05 * dz,
            y + 0.19,
            z + 0.14 * dz + 0.05 * dx,
          ];
          const right: V = [
            x + 0.14 * dx + 0.05 * dz,
            y + 0.19,
            z + 0.14 * dz - 0.05 * dx,
          ];
          props.tri([x, y - 0.05, z], left, right, 0x566338);
          props.tri(tip, right, left, [0x808340, 0x838752, 0x788047][leaf % 3]);
        }
      }
    }
  }
  const floor: XYZ = (u, v, h = 0) => {
    const p = hillPoint(u, v);
    return [p.x, promenadeLevel(net, u) + 0.148 + h, p.z];
  };
  // Build a single upper apron shared by the two OSM footways. Follow
  // the recesses of the adjoining building instead of floating paths.
  const head = northWalk.at(-1)!;
  const mouth = (side: number) => {
    const { u, v } = hillFrame(at(0, side * 1.04 * head.stretch, head));
    return [u, 8.32, v];
  };
  const rim = [
    [-2.05, 8.86, 21.94],
    [0, 8.86, 22.26],
    [0.12, 8.32, 22.26],
    [1.55, 8.32, 22.31],
    mouth(1),
    mouth(-1),
    [3.72, 8.32, 22.38],
    [10.78, 8.32, 22.17],
    [11.03, 9.62, 22.16],
    [13, 10.03, 22.1],
    [16.65, 11.46, 21.99],
    [18.9, 12.08, 21.93],
    [24, 12.08, 21.8],
    [29, 10.25, 21.65],
    [32.5, 9.07, 21.51],
    [40, 8.56, 21.28],
    // The parking apron continues from this cross-section.
  ];
  for (let i = 1; i < rim.length; i++) {
    const [l, y, v] = rim[i - 1],
      [r, Y, V] = rim[i];
    const n = Math.ceil((r - l) / 1.2);
    for (let k = 0; k < n; k++) {
      const row = (t: number) => ({
        u: blend(l, r, t),
        a: blend(y, Y, t),
        b: blend(v, V, t),
      });
      const a = row(k / n),
        c = row((k + 1) / n);
      b.quad(
        floor(a.u, a.a),
        floor(c.u, c.a),
        floor(c.u, c.b),
        floor(a.u, a.b),
        0xbeb9ac,
      );
      b.pavement.panel(b.xyz.length, -2, a.u, c.u, a.a, c.a, a.b, c.b);
      wall(b, floor(a.u, a.a), floor(c.u, c.a), 3.7);
      wall(b, floor(a.u, a.b), floor(c.u, c.b), 5.5);
    }
  }
  wall(b, floor(-2.05, 8.86), floor(-2.05, 21.94), 6.1, block);
  rail(props, floor(-1.96, 8.86), floor(-1.96, 21.87));
  rail(props, floor(-1.96, 21.87), floor(1.47, 22.0));
  const line = {
    ...upperLine[0],
    yaw: Math.atan2(
      upperLine[2].z - upperLine[0].z,
      upperLine[2].x - upperLine[0].x,
    ),
  };
  // Narrow inset along the two measured dark seams. Leave the gap
  // between them free, without inferring the purpose of the feature.
  let last: V | undefined;
  for (const [j, q] of hillSurvey.fit.seams.entries()) {
    if (q === null) continue;
    const { u, v } = hillFrame(at(j * 2 + 1, q, line));
    const p = floor(u, v, 0.013);
    if (last && Math.hypot(last[0] - p[0], last[2] - p[2]) < 4.2)
      member(props, last, p, 0.265, 0.051, 0x6f6a5a);
    last = p;
  }
  pitch(b, props, net);
}

function pitch(b: Batch, props: Batch, net: Network) {
  const { pitch: y } = hillProfile(net);
  upperCourts(b, props, y);
  const { west, east, north, south, left, right, centre } = courtLayout;
  const mid = (north + south) / 2;
  const p: XYZ = (u, q, h = 0) => {
    const a = courtPoint(u, q);
    return [a.x, y + h, a.z];
  };
  const paint = 0xe6e1ca,
    gold = 0xc9aa62;
  for (let i = 0; i < pitchRing.length; i++) {
    const a = pitchRing[i],
      d = pitchRing[(i + 1) % pitchRing.length];
    const x: V = [a.x, y, a.z],
      z: V = [d.x, y, d.z];
    b.tri(x, z, p(centre, mid), 0x769284);
    wall(b, x, z, 3.8);
    const high = (t: number, h: number): V => [
      blend(a.x, d.x, t),
      y + h,
      blend(a.z, d.z, t),
    ];
    const n = Math.ceil(Math.hypot(d.x - a.x, d.z - a.z) / 2.66);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      member(props, high(t, 0), high(t, 4.36), 0.065, 0.065, steel);
      member(props, high(t, 0), high(t, 0.68), 0.139, 0.145, 0xd1c3ae);
    }
    for (const h of [0.73, 1.98, 3.19, 4.36])
      member(props, high(0, h), high(1, h), 0.04, 0.04, steel);
  }
  function stripe(
    u: number,
    v: number,
    x: number,
    z: number,
    width = 0.104,
    col = paint,
    h = 0.012,
  ) {
    const k = width / (2 * Math.hypot(x - u, z - v)),
      dx = (z - v) * k,
      dz = (u - x) * k;
    b.quad(
      p(u + dx, v + dz, h),
      p(u - dx, v - dz, h),
      p(x - dx, z - dz, h),
      p(x + dx, z + dz, h),
      col,
    );
  }
  function arc(x: number, z: number, r: number, a: number, d: number) {
    for (let j = 0; j < 28; j++) {
      const t = blend(a, d, j / 28),
        w = blend(a, d, (j + 1) / 28);
      stripe(
        x + r * Math.cos(t),
        z + r * Math.sin(t),
        x + r * Math.cos(w),
        z + r * Math.sin(w),
      );
    }
  }
  for (const u of [west, centre, east]) stripe(u, north, u, south);
  for (const q of [north, south]) stripe(west, q, east, q);
  arc(centre, mid, 1.5, 0, Math.PI * 2);
  for (const sign of [-1, 1]) {
    const goal = sign < 0 ? west : east,
      pen = sign < 0 ? left : right;
    stripe(pen, mid - 1.5, pen, mid + 1.5);
    const post = (q: number, h: number, d = 0) =>
      p(goal + sign * d, mid + q, h);
    for (const edge of [-1, 1]) {
      const a = sign < 0 ? 0 : Math.PI;
      arc(
        goal,
        mid + edge * 1.5,
        Math.abs(pen - goal),
        a,
        a - (edge * sign * Math.PI) / 2,
      );
      const q = edge * 1.5;
      for (let j = 0; j < 8; j++)
        member(
          props,
          post(q, j * 0.25),
          post(q, (j + 1) * 0.25),
          0.09,
          0.09,
          j % 2 ? paint : 0xad503e,
        );
      member(props, post(q, 0), post(q, 0, 0.68), 0.053, 0.053, paint);
      member(props, post(q, 0, 0.68), post(q, 2, 0.48), 0.04, 0.04, paint);
      member(props, post(q, 2, 0.48), post(q, 2), 0.04, 0.04, paint);
    }
    for (let j = 0; j < 12; j++)
      member(
        props,
        post(-1.5 + j * 0.25, 2),
        post(-1.25 + j * 0.25, 2),
        0.092,
        0.092,
        j % 2 ? paint : 0xad503e,
      );
    for (let j = 0; j <= 15; j++)
      props.beam(
        post(-1.5 + j * 0.2, 0, 0.68),
        post(-1.5 + j * 0.2, 2, 0.48),
        0.009,
        0xc0c2b9,
      );
    for (let j = 0; j <= 10; j++)
      member(
        props,
        post(-1.5, j * 0.2, 0.68 - j * 0.02),
        post(1.5, j * 0.2, 0.68 - j * 0.02),
        0.013,
        0.013,
        0xc0c2b9,
      );
  }
  for (const q of [-14.7, -5.95])
    stripe(11.25, q, 29.15, q, 0.071, gold, 0.021);
  for (const u of [11.25, 17.2, 23.25, 29.15])
    stripe(u, -14.7, u, -5.95, 0.071, gold, 0.021);
}
