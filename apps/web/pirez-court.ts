import {
  courtSurvey,
  courtPoint,
  courtRoad,
  courtRims,
  lotCuts,
  lip,
  northEdge,
  eastEdge,
  plazaJoint,
  plazaMarks,
  fenceLine,
} from "../../core/pirez-court.ts";
import { albahaca } from "../../core/pirez.ts";
import { at, frame } from "../../core/light-frame.ts";
import { blend } from "../../core/profile.ts";
import { type Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
type Pair = [number, number];
type Inside = (x: number, z: number) => boolean;
type Project = (u: number, q: number, h?: number) => V;

export function courtStreet(
  pavement: Batch,
  inside: Inside,
  road: number,
  school: Project,
) {
  const owns = ([x, z]: Pair) => {
    const p = courtPoint(x, z);
    return inside(p.x, p.z);
  };
  const f = ([x, z]: Pair) => {
    const { u, q } = frame(courtPoint(x, z), albahaca);
    return school(u, q);
  };
  const mix = (a: Pair, b: Pair, t: number): Pair => [
    blend(a[0], b[0], t),
    blend(a[1], b[1], t),
  ];
  const strip = (left: Pair[], right: Pair[], n: number) => {
    const p = (a: Pair[], j: number) => mix(a[0], a[1], j / n);
    for (let i = 1; i <= n; i++) {
      if (!owns(mix(p(left, i - 0.5), p(right, i - 0.5), 0.5))) continue;
      pavement.quad(
        f(p(left, i - 1)),
        f(p(right, i - 1)),
        f(p(right, i)),
        f(p(left, i)),
        road,
      );
    }
  };
  const roadSpan = (i: number) => [
    courtRoad[i].profile(-1),
    courtRoad[i].profile(1),
  ];
  for (let i = 1; i < courtRoad.length; i++)
    strip(roadSpan(i - 1), roadSpan(i), 18);
  // Reuse the same 23 edges on the line across the opening. The apron
  // gets its own transverse cuts to keep drain and paint masks local.
  const column = (x: number): Pair[] => [
    [x, northEdge],
    [x, lip(x)],
  ];
  for (let i = 1; i < lotCuts.length; i++)
    strip(column(lotCuts[i - 1]), column(lotCuts[i]), 66);
}

export function courtGround(
  b: Batch,
  props: Batch,
  net: Network,
  inside: Inside,
  block: (p: number[]) => void,
) {
  const f = (x: number, z: number, h = 0): V => {
    const p = courtPoint(x, z);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const owns = (x: number, z: number) => {
    const p = courtPoint(x, z);
    return inside(p.x, p.z);
  };
  // The red patch is absent from both earlier frames. Only its bounding
  // rectangle comes from the survey. Heights and siding are estimates.
  const roof = courtSurvey.garden.red[0][0];
  if (roof && owns(roof.x, roof.z)) {
    const row = [
      f(roof.x, roof.z),
      f(roof.X, roof.z),
      f(roof.X, roof.Z),
      f(roof.x, roof.Z),
    ];
    block([0, ...row.flatMap(([x, , z]) => [x * 10, z * 10])]);
    const y = Math.max(...row.map((a) => a[1])) + 2.32;
    const top = (j: number): V => [
      row[j][0],
      y + (j > 1 ? -0.04 : 0.18),
      row[j][2],
    ];
    for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4;
      b.quad(row[j], row[n], top(n), top(j), 0xbea478);
      member(props, top(j), top(n), 0.18, 0.19, 0x714231);
    }
    props.quad(top(0), top(1), top(2), top(3), 0xaf4e34);
    for (let i = 0; i < 18; i++) {
      const x = blend(roof.x, roof.X, i / 17);
      member(
        props,
        [f(x, roof.z)[0], y + 0.2, f(x, roof.z)[2]],
        [f(x, roof.Z)[0], y - 0.02, f(x, roof.Z)[2]],
        0.06,
        0.044,
        0xcc6e45,
      );
    }
  }
  // Grid of light strips on the raised hardstanding below the flats.
  const plaza = (x: number) => 21.52 + 0.59 * (x - eastEdge);
  const edges = [
    eastEdge + 1.04,
    plazaJoint - 0.16,
    plazaJoint + 0.16,
    25.9,
    26.54,
  ];
  const rows = [
    northEdge,
    ...plazaMarks.flatMap((m) => [m.q - m.width / 2, m.q + m.width / 2]),
    28,
  ];
  for (let i = 1; i < edges.length; i++) {
    const x = edges[i - 1],
      z = edges[i];
    for (let k = 1; k < rows.length; k++) {
      const a = rows[k - 1],
        t = rows[k];
      if (a > plaza(z) - 1.9) continue;
      const n = Math.ceil((t - a) / 1.07);
      const col = i === 2 || k % 2 === 0 ? 0xd9d3be : 0x9d998e;
      for (let j = 1; j <= n; j++) {
        const line = (u: number, index: number) =>
          Math.min(plaza(u) - 1.9, blend(a, t, index / n));
        for (let l = 0; l < 4; l++) {
          const p = blend(x, z, l / 4),
            r = blend(x, z, (l + 1) / 4);
          if (!owns((p + r) / 2, line(r, j - 0.5))) continue;
          if (line(r, j - 1) === line(r, j)) continue;
          const corner = (u: number, index: number) =>
            f(u, line(u, index), 0.144);
          b.quad(
            corner(p, j - 1),
            corner(r, j - 1),
            corner(r, j),
            corner(p, j),
            col,
          );
          b.pavement.panel(
            b.xyz.length,
            -2,
            p,
            r,
            line(p, j - 1),
            line(r, j - 1),
            line(r, j),
            line(p, j),
          );
        }
      }
    }
  }
  // Return past the inset doorways so no ground texture appears through
  // the paving at either end of the arcade.
  for (const d of [-17.62, 1.42]) {
    if (owns(28, d))
      for (let i = 0; i < 8; i++) {
        const x = 26.49 + 0.96 * i;
        b.quad(
          f(x, d, 0.142),
          f(x + 0.96, d, 0.142),
          f(x + 0.96, d + 2.7, 0.142),
          f(x, d + 2.7, 0.142),
          0xaba498,
        );
      }
  }
  const wall = (p: Pair, q: Pair, j: number, tall: boolean) => {
    const [x, z] = p,
      [X, Z] = q;
    if (!owns((x + X) / 2, (z + Z) / 2)) return;
    const length = Math.hypot(X - x, Z - z);
    const v = (t: number, d: number, h: number) =>
      f(
        blend(x, X, t) - ((Z - z) / length) * d,
        blend(z, Z, t) + ((X - x) / length) * d,
        h,
      );
    const point = (t: number, d: number) => {
      const [x, , z] = v(t, d, 0);
      return [x * 10, z * 10];
    };
    block([
      0,
      ...point(-0.04, -0.125),
      ...point(1.04, -0.125),
      ...point(1.04, 0.125),
      ...point(-0.04, 0.125),
    ]);
    const height = tall ? 1.06 : 0.71;
    b.quad(
      v(0, 0, -0.52),
      v(1, 0, -0.52),
      v(1, 0, height),
      v(0, 0, height),
      0x9c8d79,
    );
    b.quad(
      v(0, -0.013, 0.09),
      v(1, -0.013, 0.09),
      v(1, -0.013, 0.29),
      v(0, -0.013, 0.29),
      0x756551,
    );
    member(props, v(0, 0, height), v(1, 0, height), 0.275, 0.106, 0xc3bbaa);
    const top = tall ? 2.45 : 1.75;
    if (j % 3 === 0)
      member(
        props,
        v(0, 0, height),
        v(0, 0, top + 0.035),
        0.065,
        0.066,
        0x414843,
      );
    for (const h of [height + 0.15, top])
      props.beam(v(0, 0, h), v(1, 0, h), 0.034, 0x52615d);
    for (let i = 0; i < 4; i++)
      props.beam(v(i / 4, 0, height), v(i / 4, 0, top), 0.013, 0x495753);
  };
  // The measured crown is farther back than the sidewalk along the
  // southern half. A narrow gravel strip fills the difference.
  for (let i = 1; i < fenceLine.length; i++) {
    const a = fenceLine[i - 1],
      d = fenceLine[i];
    wall([a.x, a.y], [d.x, d.y], i, true);
    if (owns((a.x + d.x) / 2, (a.z + d.z) / 2)) {
      b.quad(
        f(a.x, a.z, 0.115),
        f(d.x, d.z, 0.115),
        f(d.x, d.y, 0.085),
        f(a.x, a.y, 0.085),
        0x8e816b,
      );
    }
  }
  for (const line of [courtRims[3], courtRims[5]]) {
    const xy = (j: number): Pair => {
      const { u, q } = frame(at(...line[j].back, albahaca), courtPoint(0, 0));
      return [u, q];
    };
    for (let i = 1; i < line.length; i++) wall(xy(i - 1), xy(i), i, false);
  }
  // Short wall at the rear of the projecting pavement on the bend.
  const end = courtRims[2];
  for (let i = 15; i < end.length; i++) {
    const a = end[i - 1].back,
      d = end[i].back;
    const pair = (p: Pair): Pair => {
      const { u, q } = frame(at(...p, albahaca), courtPoint(0, 0));
      return [u, q];
    };
    wall(pair(a), pair(d), i, false);
  }
}

export function courtResidence(
  b: Batch,
  raw: number[],
  w: number,
  top: number,
  base: number,
  height: number,
  side: number,
  f: (t: number, h: number, d?: number) => V,
  near: boolean,
) {
  const tower = raw[1] === 460348 && raw[2] === 106789;
  if (!tower && !(raw[1] === 460264 && raw[2] === 106669)) return false;
  const a = f(0, 0),
    d = f(w, 0);
  const p = (x: number, y: number, z: number) => f(x, y, side * z);
  const panel = (
    l: number,
    r: number,
    y: number,
    Y: number,
    z: number,
    c: number,
  ) => b.quad(p(l, y, z), p(r, y, z), p(r, Y, z), p(l, Y, z), c);
  const course = (
    l: number,
    r: number,
    y: number,
    z: number,
    thickness: number,
    depth: number,
    c: number,
  ) => member(b, p(l, y, z), p(r, y, z), thickness, depth, c);
  const light = 0xf0dec2,
    terra = 0xb85e3d,
    frame = 0xefe9dc,
    shadow = 0x553f38;
  const lev = tower ? 9 : 5,
    floor = height / lev;
  const foot = top - height;
  panel(0, w, base, top, 0.025, tower ? 0xd68965 : 0xe9b58e);
  panel(0, w, base, foot + 2.55, 0.045, 0x997c65);
  panel(0, w, top - 0.87, top + 0.18, 0.042, terra);
  course(0, w, top + 0.14, 0.12, 0.32, 0.115, light);
  if (!near || w < 1.6) return true;
  const count = Math.max(1, Math.floor(w / 2.95));
  const pitch = w / count;
  const dx = (d[0] - a[0]) / w,
    dz = (d[2] - a[2]) / w;
  for (let k = 0; k < lev; k++) {
    const y = foot + k * floor;
    if (k > 0) course(0, w, y, 0.07, 0.17, 0.12, light);
    for (let j = 0; j < count; j++) {
      const mid = (j + 0.5) * pitch;
      const balcony =
        k > 0 &&
        w > 7 &&
        (tower ? j === 0 || j === count - 1 : j === Math.floor(count / 2));
      const entrance = k === 0 && w >= 5 && j === Math.floor(count / 2);
      const half = Math.min(pitch * 0.38, balcony ? 1.08 : entrance ? 1 : 0.73);
      const lo = mid - half,
        hi = mid + half;
      const sill = entrance ? base : balcony ? y + 0.095 : y + 0.8,
        head = y + 2.31;
      panel(lo - 0.11, hi + 0.11, sill - 0.08, head + 0.11, 0.068, shadow);
      const start = b.xyz.length;
      panel(lo, hi, sill, head, 0.077, entrance ? 0x293133 : 0x3a535c);
      if (b.xyz.length === start + 18) b.glazing.pane(start, dx, dz);
      for (const x of [lo, mid, hi])
        panel(x - 0.025, x + 0.025, sill, head, 0.092, frame);
      if (entrance) {
        const portal = Math.min(head, foot + 1.79);
        panel(lo, hi, portal, head, 0.094, 0x453e36);
        for (let k = 0; k < 4; k++)
          panel(
            lo + 0.055,
            hi - 0.055,
            portal + 0.04 + k * 0.11,
            portal + 0.109 + k * 0.11,
            0.105,
            0x75634f,
          );
        course(lo - 0.36, hi + 0.36, head + 0.24, 0.53, 1.05, 0.17, terra);
        panel(hi + 0.13, hi + 0.23, y + 0.51, y + 0.83, 0.086, 0x3f4541);
        panel(hi + 0.15, hi + 0.21, y + 0.61, y + 0.66, 0.095, 0xe7be71);
        for (const x of [lo - 0.16, hi + 0.16])
          course(x - 0.085, x + 0.085, y + 0.05, 0.106, 0.157, 0.21, 0xc0ad8e);
        panel(lo, hi, y + 0.8, y + 0.93, 0.103, light);
        member(
          b,
          p(mid + 0.12, y + 0.61, 0.13),
          p(mid + 0.12, y + 1.25, 0.13),
          0.04,
          0.042,
          frame,
        );
        continue;
      }
      if (balcony) {
        const l = lo - 0.24,
          r = hi + 0.24;
        course(l, r, y + 0.04, 0.55, 1.06, 0.17, light);
        course(l, r, y + 0.23, 1, 0.109, 0.21, terra);
        course(l, r, y + 1.14, 1, 0.065, 0.059, 0x485153);
        for (let n = 0; n <= 12; n++) {
          const x = blend(l, r, n / 12);
          b.beam(p(x, y + 0.27, 1), p(x, y + 1.14, 1), 0.018, 0x3b4144);
        }
        for (const x of [l, r]) {
          member(
            b,
            p(x, y + 1.14, 0.08),
            p(x, y + 1.14, 1),
            0.046,
            0.058,
            0x44484a,
          );
          b.quad(
            p(x, y + 0.1, 0.08),
            p(x, y + 0.1, 1),
            p(x, y + 1.14, 1),
            p(x, y + 1.14, 0.08),
            0xbb6e52,
          );
        }
      } else {
        course(lo - 0.1, hi + 0.1, sill, 0.122, 0.216, 0.072, light);
        const layers = 1 + ((k * 13 + j * 3 + Math.round(w)) % 6);
        for (let n = 0; n < layers; n++)
          panel(
            lo,
            hi,
            head - 0.108 * n - 0.096,
            head - 0.108 * n,
            0.11,
            0xd1c2a8,
          );
      }
    }
  }
  return true;
}
