import { streetLens } from "./street-lighting.ts";
import type { Batch, V } from "./world.ts";
import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import { at } from "../../core/light-frame.ts";
import { ease, blend } from "../../core/profile.ts";
import { albahaca } from "../../core/pirez.ts";
import {
  northPoint,
  northEdge,
  northCuts,
  northInner,
  northDivider,
  northWalk,
  walkSpan,
  northSurvey,
} from "../../core/norte-frame.ts";
import { northIsland, northPin } from "../../core/alferez-norte.ts";
import { stopSign } from "./pirez-fork.ts";
import { member } from "./matias.ts";
import { schoolHill } from "./graderio.ts";

export function northStreet(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  block: (data: number[]) => void,
) {
  schoolHill(b, props, net, inside, block);
  // A continuous surface, narrow gutter and handrail for the return
  // leading uphill. Join adjacent links at the angle bisector.
  for (let i = 1; i < northWalk.length; i++) {
    const a = northWalk[i - 1],
      c = northWalk[i];
    const { point, count } = walkSpan(i);
    const y0 = net.height(a.x, a.z),
      y1 = net.height(c.x, c.z);
    function pose(t: number, d: number, h: number): V {
      const { x, z } = point(t, d);
      return [x, blend(y0, y1, t) + h, z];
    }
    for (let j = 0; j < count; j++) {
      const lo = j / count,
        hi = (j + 1) / count;
      const [x, , z] = pose(0.5 * (lo + hi), 0, 0);
      if (!inside(x, z)) continue;
      const strip = (
        d: number,
        e: number,
        y: number,
        h: number,
        color: number,
      ) =>
        b.quad(
          pose(lo, d, y),
          pose(hi, d, y),
          pose(hi, e, h),
          pose(lo, e, h),
          color,
        );
      strip(-0.86, 0.86, 0.148, 0.148, 0xc0b29c);
      b.pavement.panel(
        b.xyz.length,
        -2,
        blend(a.s, c.s, lo),
        blend(a.s, c.s, hi),
        -0.86,
        -0.86,
        0.86,
        0.86,
      );
      for (const sign of [-1, 1]) {
        strip(0.86 * sign, 0.88 * sign, 0.148, 0.218, 0x8c8074);
        strip(0.88 * sign, 1.04 * sign, 0.218, 0.218, 0xd1c2a9);
        const first = b.xyz.length;
        strip(1.04 * sign, 1.04 * sign, 0.218, -3.65, 0xa99882);
        const yaw = Math.atan2(c.z - a.z, c.x - a.x);
        b.pavement.add(first, b.xyz.length, 10, Math.cos(yaw), Math.sin(yaw));
      }
      const peg = (t: number, h: number) => pose(t, -0.945, h);
      if (i === 1 && j === 0) continue;
      // Use the existing fence where its coping reaches the path.
      // Continue the rail from the last corner into the plaza.
      const last = i === northWalk.length - 1;
      if (last && j >= count - 4 && j < count - 1) continue;
      const start =
        last && j === count - 1
          ? (northSurvey.wall.path.at(-1)![1] / 10 - a.z) / (c.z - a.z)
          : lo;
      member(
        props,
        peg(start, 0.21),
        peg(start, 1.253),
        0.053,
        0.066,
        0x435357,
      );
      if (last && (j === count - 5 || j === count - 1))
        member(props, peg(hi, 0.21), peg(hi, 1.253), 0.053, 0.066, 0x435357);
      for (const y of [0.48, 0.91, 1.24])
        member(props, peg(start, y), peg(hi, y), 0.051, 0.045, 0x3e555a);
      const xy = (t: number, d: number) => {
        // Include the radius of the two end posts in the collider.
        const extra = (t === start ? -0.035 : 0.035) / (c.s - a.s);
        const [x, , z] = pose(t + extra, d, 0);
        return [x * 10, z * 10];
      };
      block([
        0,
        ...xy(start, -0.88),
        ...xy(start, -1.035),
        ...xy(hi, -1.035),
        ...xy(hi, -0.88),
      ]);
    }
  }
  // The mapped school corner lies 55 cm from the centre of the
  // footway. Set it back just enough to clear the rail and coping.
  // Leave the surveyed line intact for matching the source features.
  const path = northSurvey.wall.path.map(([x, z]) =>
    x === 461002 && z === 106668 ? [x + 7.3, z] : [x, z],
  );
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i];
    const dx = X - x,
      dz = Z - z,
      l = Math.hypot(dx, dz);
    const count = Math.ceil(l / 27);
    const pt = (t: number, d: number, h: number): V => {
      const a = (x + dx * t) / 10 - (d * dz) / l,
        c = (z + dz * t) / 10 + (d * dx) / l;
      return [a, net.height(a, c) + h, c];
    };
    for (let j = 0; j < count; j++) {
      const [u, , q] = pt((j + 0.5) / count, 0, 0);
      if (inside(u, q))
        northWall(b, props, net, pt, j / count, (j + 1) / count, block);
    }
  }
  if (inside(northPin.x, northPin.z)) stopSign(props, net, posts, northPin);
  // Two kerbs around one continuous tip. The cap rises with the service
  // road, while the paving on the low side stays at the lower elevation.
  const section = (i: number) => {
    const u = northCuts[i];
    const edge = (k: number) => at(...northIsland[k][i].edge, albahaca);
    const p = edge(0),
      r = edge(1);
    const top = net.height(p.x, p.z),
      low = net.height(r.x, r.z);
    const width = Math.hypot(p.x - r.x, p.z - r.z);
    const atDepth = (d: number, h: number, high = false): V => {
      const t = width > 1e-6 ? Math.max(0, Math.min(1, d / width)) : 0;
      const ramp = ease(u, 13, 16);
      const y = blend(blend(top, low, t), high ? top : low, ramp);
      return [blend(p.x, r.x, t), y + h, blend(p.z, r.z, t)];
    };
    return { atDepth, u, width };
  };
  for (let i = 1; i < northCuts.length; i++) {
    const a = section(i - 1),
      c = section(i),
      u = (a.u + c.u) / 2,
      p = northPoint(u, (northInner(u) + northDivider(u)) * 0.5);
    if (!inside(p.x, p.z)) continue;
    type Row = typeof a;
    const lip = (s: Row) => Math.min(0.57, s.width / 2);
    for (const side of [-1, 1]) {
      const pt = (s: Row, d: number, h: number) => {
        const t = Math.min(lip(s), d);
        return s.atDepth(side < 0 ? t : s.width - t, h, side < 0);
      };
      const face = (
        x: number,
        y: number,
        d: number,
        e: number,
        color: number,
      ) => b.quad(pt(a, x, d), pt(c, x, d), pt(c, y, e), pt(a, y, e), color);
      face(0, 0, -0.32, 0.128, 0x897e70);
      face(0, 0.026, 0.128, 0.145, 0xd4cfc5);
      face(0.026, 0.184, 0.145, 0.145, i % 5 ? 0xc0bbb1 : 0xafa79b);
      face(0.184, 0.207, 0.145, 0.137, 0x80776d);
      const fill = (s: Row) => s.atDepth(lip(s), 0.137, side < 0);
      b.quad(
        pt(a, 0.207, 0.137),
        pt(c, 0.207, 0.137),
        fill(c),
        fill(a),
        side < 0 ? 0xc2bba9 : 0xcac1b1,
      );
      b.pavement.panel(
        b.xyz.length,
        -2,
        a.u,
        c.u,
        0.207,
        0.207,
        side < 0 ? lip(c) : c.width - lip(c),
        side < 0 ? lip(a) : a.width - lip(a),
      );
    }
    if (c.u <= 13) continue;
    // Continue the coping across the joint of the two decks. Its short
    // return at the nose starts behind the octagonal sign.
    const wall = (s: Row, d: number, h: number) =>
      s.atDepth(d, 0.138 + h * ease(s.u, 13, 15), true);
    const joint = (s: Row) => s.atDepth(0.57, 0.136);
    b.quad(
      wall(a, 0.21, 0),
      wall(c, 0.21, 0),
      wall(c, 0.21, 0.402),
      wall(a, 0.21, 0.402),
      0xa49982,
    );
    b.quad(
      wall(a, 0.21, 0.402),
      wall(c, 0.21, 0.402),
      wall(c, 0.57, 0.402),
      wall(a, 0.57, 0.402),
      0xcfc6b2,
    );
    const start = b.xyz.length;
    b.quad(
      wall(a, 0.57, 0.402),
      wall(c, 0.57, 0.402),
      joint(c),
      joint(a),
      0x9f907c,
    );
    b.pavement.add(start, b.xyz.length, 10, Math.cos(p.yaw), Math.sin(p.yaw));
    if (u < 13.7) continue;
    const corner = (s: Row, d: number) => {
      const [x, , z] = wall(s, d, 0);
      return [10 * x, 10 * z];
    };
    block([
      0,
      ...corner(a, 0.21),
      ...corner(a, 0.57),
      ...corner(c, 0.57),
      ...corner(c, 0.21),
    ]);
    if (a.u >= 16) {
      for (const h of [0.62, 0.86, 1.14, 1.45])
        member(
          props,
          wall(a, 0.367, h - 0.138),
          wall(c, 0.367, h - 0.138),
          0.039,
          0.044,
          0x384849,
        );
      if ((northCuts.length - 1 - i) % 7 === 0 || a.u < 16.25)
        member(
          props,
          wall(a, 0.367, 0.396),
          wall(a, 0.367, 1.35),
          0.069,
          0.075,
          0x384849,
        );
    }
  }
  for (const [u, k] of [
    [-25.73, 1],
    [-18.33, -1],
    [-2.65, 1],
    [9.13, -1],
    [24.25, 1],
    [42.35, 1],
  ]) {
    const foot = northPoint(u, northEdge(u, k) + 0.63 * k);
    if (!inside(foot.x, foot.z)) continue;
    const h = net.height(foot.x, foot.z);
    const pos = (t: number, y: number): V => {
      const a = at(0, -k * t, foot);
      return [a.x, h + y, a.z];
    };
    props.beam(pos(0, -0.21), pos(0, 6.45), 0.073, 0x555f60);
    props.beam(pos(0, 0.13), pos(0, 0.51), 0.112, 0x495053);
    member(props, pos(0, 6.4), pos(1.71, 6.87), 0.086, 0.092, 0x596366);
    member(props, pos(1.68, 6.87), pos(2.64, 6.87), 0.38, 0.118, 0x404c50);
    member(
      props,
      pos(1.73, 6.798),
      pos(2.59, 6.798),
      0.285,
      0.033,
      streetLens(0xffefd1),
    );
    props.lamps.push(pos(2.16, 6.76));
    posts.push({ ...foot, radius: 0.085, fixture: "lamp" });
  }
}

// The retaining face follows the OSM vertices. Anchor the coping to
// the upper MDT profile. The street formation cuts through that slope.
function northWall(
  b: Batch,
  props: Batch,
  net: Network,
  pt: (t: number, q: number, h: number) => V,
  a: number,
  c: number,
  block: (data: number[]) => void,
) {
  const row = (t: number) => {
    const [x, y, z] = pt(t, 0, 0);
    const upper = Math.max(net.groundHeight(x, z) + 0.4, y + 0.45);
    const point = (d: number, h: number): V => {
      const [x, , z] = pt(t, d, 0);
      return [x, upper + h, z];
    };
    return { point, y };
  };
  const left = row(a),
    right = row(c);
  const A = left.point,
    B = right.point;
  const corner = (s: typeof A, d: number) => {
    const [x, , z] = s(d, 0);
    return [10 * x, 10 * z];
  };
  block([
    0,
    ...corner(A, -0.17),
    ...corner(A, 0.17),
    ...corner(B, 0.17),
    ...corner(B, -0.17),
  ]);
  const panel = (d: number, e: number, y: number, h: number, color: number) =>
    b.quad(A(d, y), B(d, y), B(e, h), A(e, h), color);
  const start = b.xyz.length;
  const floor = Math.min(left.y - A(0, 0)[1], right.y - B(0, 0)[1]) - 1.64;
  panel(0.026, 0.026, floor, 0, 0xad997f);
  const p = A(0, 0),
    q = B(0, 0);
  const yaw = Math.atan2(q[2] - p[2], q[0] - p[0]);
  b.pavement.add(start, b.xyz.length, 10, Math.cos(yaw), Math.sin(yaw));
  panel(-0.136, -0.136, floor, 0, 0x928472);
  panel(0.142, 0.142, -0.18, 0.06, 0xd3c6b0);
  panel(0.142, -0.172, 0.06, 0.06, 0xe3dbc9);
  member(props, A(0.072, floor), A(0.072, 0), 0.18, 0.147, 0x95836e);
  member(props, A(0, 0.01), A(0, 1.43), 0.063, 0.078, 0x444c4f);
  for (const h of [0.18, 1.37])
    member(props, A(0, h), B(0, h), 0.036, 0.039, 0x4c5a5a);
  for (let i = 1; i < 12; i++) {
    const r = row(blend(a, c, i / 12));
    member(props, r.point(0, 0.16), r.point(0, 1.39), 0.015, 0.026, 0x69716c);
  }
}
