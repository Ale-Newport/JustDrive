import {
  bays,
  centre,
  cx,
  cz,
  east,
  west,
  frame,
  station,
  changeSite,
  length,
  stripe,
  easing,
} from "../../core/fondos.ts";
import plan from "../../core/fondos.json";
import { clamp, rng, type Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

// Use the traced street only with its matching road graph. All lateral dimensions
// here (including tyre contacts and parking) refer to the fitted white divider.
export function fondosStreet(
  b: Batch,
  props: Batch,
  net: Network,
  wet: boolean,
  quality: number,
) {
  if (!changeSite(net)) return;
  const P = (u: number, q: number, h = 0): V => {
    const { x, z } = station(u, q);
    return [x, net.height(x, z) + h, z];
  };
  const road = wet ? 0x343b40 : 0x47494c,
    stone = 0xaaa79f,
    metal = 0x536064,
    white = 0xf5f2df;
  const patch = (
    u: number,
    v: number,
    l: number,
    r: number,
    h: number,
    c: number,
  ) => {
    b.quad(P(u, l, h), P(v, l, h), P(v, r, h), P(u, r, h), c);
  };
  const edge = (u: number, side: number) =>
    side * 3.2 +
    ((side > 0 ? bays.hi : bays.lo) - side * 3.2) *
      easing((u + 53) / 38) *
      easing((323 - u) / 42);
  // Stagger the joints of the gutter, kerbstones and paving.
  for (let u = -56.4; u < 325.7; u++) {
    const v = Math.min(325.8, u + 1);
    for (const s of [-1, 1]) {
      const l = edge(u, s),
        r = edge(v, s);
      const surf = (
        a: number,
        d: number,
        A: number,
        D: number,
        h: number,
        c: number,
        tex = 0,
      ) => {
        const start = b.xyz.length;
        b.quad(P(u, a, h), P(v, A, h), P(v, D, h), P(u, d, h), c);
        if (tex) b.pavement.add(start, b.xyz.length, tex, cx, cz);
      };
      surf(0, l, 0, r, -0.008, road);
      surf(l - s * 0.23, l, r - s * 0.23, r, 0.006, 0x686966);
      if (u < -54 || v > 323) continue;
      b.quad(
        P(u, l, -0.11),
        P(v, r, -0.11),
        P(v, r, 0.14),
        P(u, l, 0.14),
        0x8e8a82,
      );
      surf(
        l,
        l + 0.19 * s,
        r,
        r + 0.19 * s,
        0.14,
        Math.round(u) % 4 === 0 ? 0xc6beb3 : 0xb1aba1,
      );
      surf(
        l + 0.19 * s,
        l + 1.79 * s,
        r + 0.19 * s,
        r + 1.79 * s,
        0.137,
        stone,
      );
      const far = (t: number) =>
        s > 0
          ? Math.max(10.16, 12.87 - centre(t))
          : Math.min(-9.85, -10.04 - centre(t));
      surf(l + 1.79 * s, far(u), r + 1.79 * s, far(v), 0.137, stone);
      surf(
        l + 1.72 * s,
        l + 1.79 * s,
        r + 1.72 * s,
        r + 1.79 * s,
        0.15,
        0x756e66,
      );
      if (s < 0 && u > 42 && v < 110)
        surf(far(u), -14.56, far(v), -14.56, 0.126, 0xb3ada1, 1);
      if (Math.round(u) % 21 === 4) {
        patch(u, u + 0.77, l, l - s * 0.32, 0.017, 0x282e2d);
        for (let j = 0; j < 10; j++)
          patch(
            u + j * 0.075,
            u + j * 0.075 + 0.033,
            l - s * 0.018,
            l - s * 0.31,
            0.023,
            metal,
          );
      }
    }
  }
  for (const [u, v] of plan.dashes) patch(u, v, -stripe, stripe, 0.024, white);
  for (const side of [-1, 1]) {
    const q = side > 0 ? east : -west,
      period = side > 0 ? 1.8 : 3;
    for (let i = 0; i * period < length; i++) {
      const u = i * period;
      patch(
        u,
        Math.min(length, u + (side > 0 ? 1 : 0.8)),
        q - 0.06,
        q + 0.06,
        0.024,
        white,
      );
    }
    for (let i = 0; i < 11; i++) {
      const u = side > 0 ? 8 + 26 * i : 20 + 26 * i;
      const q = edge(u, side) + side * 2.35;
      const S = (h: number, r = 0) => P(u, q - side * r, h);
      member(props, S(0.06), S(0.83), 0.23, 0.23, metal);
      member(props, S(0.83), S(7.21), 0.117, 0.117, 0x7a827e);
      member(props, S(7.18), S(7.89, 1.51), 0.089, 0.089, metal);
      member(props, S(7.89, 1.51), S(7.89, 2.38), 0.34, 0.16, metal);
      member(props, S(7.81, 1.61), S(7.81, 2.31), 0.288, 0.057, 0xffedb5);
      if (quality) member(props, S(6.6), S(7.65, 1.03), 0.05, 0.05, metal);
    }
  }
  // The plan stores raw transverse offsets. Unwarp once before projecting
  // property lines, so that no wall inherits the shift measured for the paint.
  const raw = (u: number, q: number, h: number) => P(u, q - centre(u), h);
  for (const path of [
    plan.paths[838773569],
    plan.paths[838773570],
    plan.paths[831984821],
    plan.paths[831984819].slice(0, 2),
  ]) {
    for (let i = 1; i < path.length; i++) {
      const [u, q] = path[i - 1],
        [v, r] = path[i];
      const count = Math.ceil(Math.hypot(u - v, q - r) / 1.94);
      const f = (j: number, h: number) =>
        raw(u + ((v - u) * j) / count, q + ((r - q) * j) / count, h);
      for (let j = 0; j < count; j++) {
        member(props, f(j, 1.63), f(j + 1, 1.63), 0.28, 0.13, 0xe2d6be);
        member(props, f(j, 0.02), f(j, 2.12), 0.158, 0.158, 0x766e63);
        member(props, f(j, 2.12), f(j + 1, 2.12), 0.069, 0.055, metal);
        for (let k = 1; k < 11; k++)
          props.beam(f(j + k / 11, 1.6), f(j + k / 11, 2.12), 0.018, metal);
      }
    }
  }
  // Path descending from the north end of the avenue into the sports campus.
  const path = plan.paths[1046957678];
  for (let i = 2; i < path.length; i++) {
    const [u, q] = path[i - 1],
      [v, r] = path[i];
    const count = Math.ceil(Math.hypot(v - u, r - q));
    const point = (j: number, s: number) => {
      const norm = (k: number) => {
        const [x, y] = path[k],
          [X, Y] = path[Math.min(path.length - 1, k + 1)];
        const a = k === path.length - 1 ? u - v : x - X,
          d = k === path.length - 1 ? q - r : y - Y;
        return [d / Math.hypot(a, d), -a / Math.hypot(a, d)];
      };
      const [a, d] = norm(i - 1),
        [A, D] = norm(i);
      return raw(
        u + s * a + ((v - u + s * (A - a)) * j) / count,
        q + s * d + ((r - q + s * (D - d)) * j) / count,
        0.139,
      );
    };
    for (let j = 0; j < count; j++) {
      const start = b.xyz.length;
      b.quad(
        point(j, -2.16),
        point(j, 2.16),
        point(j + 1, 2.16),
        point(j + 1, -2.16),
        0xbcb4a8,
      );
      b.pavement.add(start, b.xyz.length, 1, cx, cz);
    }
  }
}

type Vertex = { x: number; y: number };
type Project = (d: number, y: number, o: number) => V;
const fronts = [
  plan.paths[830855571],
  plan.paths[830855563],
  plan.paths[830855555],
  plan.paths[830855551],
];
// Match facade endpoints against mapped relation outlines, independent of
// the order and winding chosen when triangulating the residential courtyards.
export function fondosFacade(
  b: Batch,
  a: Vertex,
  d: Vertex,
  w: number,
  top: number,
  ground: number,
  f: Project,
  near: boolean,
) {
  if (a.x < 45223 || a.x > 45365 || a.y > 11753 || a.y < 11442 || w < 3.8)
    return false;
  const start = frame({ x: a.x, z: a.y }),
    end = frame({ x: d.x, z: d.y });
  const q = start.q + centre(start.u),
    r = end.q + centre(end.u);
  if (
    Math.max(q, r) > 13.5 ||
    Math.min(q, r) < 8 ||
    Math.abs(start.u - end.u) < 0.88 * w
  )
    return false;
  // Catastro can split or shorten the same frontage. Test points along
  // each OSM line, including runs where there is no vertex at the split.
  const matches = (row: number[][], u: number, q: number) =>
    row.some(([v, y], i) => {
      if (!i) return false;
      const dx = row[i - 1][0] - v,
        dy = row[i - 1][1] - y;
      const t = clamp(
        ((u - v) * dx + (q - y) * dy) / (dx * dx + dy * dy || 1),
        0,
        1,
      );
      return Math.hypot(v + t * dx - u, y + t * dy - q) < 0.28;
    });
  const block = fronts.findIndex(
    (row) => matches(row, start.u, q) && matches(row, end.u, r),
  );
  if (block < 0) return false;
  const rand = rng(Math.round(a.x * 10 + a.y * 19)),
    sign = Math.sign(end.u - start.u);
  const point = (x: number, y: number, o: number) => f(x, y, sign * o);
  const panel = (
    l: number,
    r: number,
    y: number,
    Y: number,
    o: number,
    col: number,
  ) =>
    b.quad(point(l, y, o), point(r, y, o), point(r, Y, o), point(l, Y, o), col);
  const ledge = (
    l: number,
    r: number,
    y: number,
    z: number,
    Z: number,
    col: number,
  ) =>
    b.quad(point(l, y, z), point(r, y, z), point(r, y, Z), point(l, y, Z), col);
  const recess = w < 7,
    ivory = 0xe6d9c2,
    lintel = 0xc4b49e,
    rail = 0x39464c;
  const clay = [0xb86f50, 0xbc7652, 0xb9694d, 0xc17b59][block];
  panel(0, w, ground, top, 0.013, recess ? 0xbeb3a4 : clay);
  panel(0, w, ground, top - 15.15, 0.027, 0x887d70);
  panel(0, w, top - 0.33, top + 0.085, 0.15, ivory);
  ledge(0, w, top + 0.085, 0, 0.15, ivory);
  const n = recess ? 2 : Math.round(w / 3.15);
  for (let i = 0; i < n; i++) {
    const left = (i * w) / n + 0.145,
      right = ((i + 1) * w) / n - 0.145,
      x = (left + right) * 0.5;
    const cap = top - 15.48;
    panel(left, right, ground, cap, 0.05, recess ? 0x343e42 : 0x50524e);
    panel(left - 0.14, left, ground, cap + 0.25, 0.13, lintel);
    if (near) {
      if (recess || i % 3 === 0) {
        panel(left + 0.15, right - 0.15, ground, cap - 0.12, 0.072, 0x344950);
        panel(left + 0.15, right - 0.15, ground, cap - 2.35, 0.078, 0x4c4947);
        panel(left + 0.1, left + 0.17, ground, cap - 0.12, 0.093, 0xaca89e);
        panel(right - 0.17, right - 0.1, ground, cap - 0.12, 0.093, 0xaca89e);
        panel(x - 0.13, x - 0.103, cap - 1.74, cap - 1.12, 0.112, 0xbfb8ac);
        panel(x + 0.103, x + 0.13, cap - 1.74, cap - 1.12, 0.112, 0xbfb8ac);
        ledge(left, right, cap - 0.17, 0.057, 0.43, lintel);
        panel(left, right, cap - 0.17, cap - 0.07, 0.43, rail);
        panel(x - 0.041, x + 0.041, cap - 2.52, cap - 0.12, 0.09, ivory);
        panel(left + 0.15, right - 0.15, cap - 0.58, cap - 0.51, 0.1, ivory);
        panel(
          left + 0.15,
          right - 0.15,
          cap - 1.66,
          cap - 1.591,
          0.092,
          0xc9a676,
        );
      } else {
        for (let h = cap - 0.18; h > Math.max(ground, cap - 4.9); h -= 0.165)
          panel(left + 0.05, right - 0.05, h, h + 0.142, 0.081, 0x767a73);
        panel(left + 0.07, right - 0.07, cap - 0.54, cap - 0.22, 0.103, rail);
        for (let j = 0; j < 20; j++) {
          const t = left + 0.09 + (j * (right - left - 0.18)) / 20;
          panel(t, t + 0.038, cap - 0.54, cap - 0.22, 0.125, 0x96948b);
        }
      }
    }
    for (let j = 0; j < 5; j++) {
      const y = top - 14.92 + 2.94 * j;
      const veranda = !recess && (i === 0 || i === n - 1);
      panel(left, right, y + 0.44, y + 2.38, 0.043, 0x4c4947);
      const glass = b.xyz.length;
      panel(x - 0.65, x + 0.65, y + 0.61, y + 2.21, 0.075, 0x344950);
      if (b.xyz.length - glass === 18)
        b.glazing.pane(glass, (d.x - a.x) / w, (d.y - a.y) / w);
      panel(x - 0.032, x + 0.032, y + 0.61, y + 2.21, 0.09, ivory);
      if (!near) continue;
      const drop = rand() ** 3 * 1.52;
      panel(x - 0.65, x + 0.65, y + 2.21 - drop, y + 2.23, 0.105, 0xd1c4af);
      for (let h = 0; h < drop; h += 0.12)
        panel(x - 0.65, x + 0.65, y + 2.21 - h, y + 2.23 - h, 0.11, 0x958975);
      for (const sign of [-1, 1]) {
        const u = x + 0.685 * sign;
        panel(u - 0.034, u + 0.034, y + 0.53, y + 2.33, 0.115, ivory);
        panel(
          Math.min(u, sign > 0 ? right : left),
          Math.max(u, sign > 0 ? right : left),
          y + 0.49,
          y + 2.36,
          0.1,
          veranda ? 0x476166 : clay,
        );
      }
      if (veranda) {
        ledge(left, right, y + 0.06, 0.05, 0.79, lintel);
        panel(left, right, y - 0.13, y + 0.061, 0.79, ivory);
        for (const t of [left, right])
          b.quad(
            point(t, y - 0.13, 0.06),
            point(t, y - 0.13, 0.79),
            point(t, y + 2.83, 0.79),
            point(t, y + 2.83, 0.06),
            lintel,
          );
        panel(left, right, y + 0.1, y + 0.67, 0.76, 0x947b67);
        panel(left, right, y + 0.67, y + 0.72, 0.77, ivory);
        panel(left, right, y + 1.01, y + 1.07, 0.77, rail);
        for (let k = 1; k <= 12; k++)
          b.beam(
            point(left + ((right - left) * k) / 13, y + 0.67, 0.766),
            point(left + ((right - left) * k) / 13, y + 1.05, 0.766),
            0.014,
            rail,
          );
        if (rand() > 0.62) {
          const fabric = rand() > 0.42 ? 0x657969 : 0xd9bf8e;
          b.quad(
            point(left, y + 2.63, 0.18),
            point(right, y + 2.63, 0.18),
            point(right, y + 2.04, 0.94),
            point(left, y + 2.04, 0.94),
            fabric,
          );
          panel(left, right, y + 1.92, y + 2.045, 0.94, fabric);
        }
      } else {
        ledge(x - 0.78, x + 0.78, y + 0.56, 0.056, 0.29, ivory);
        panel(x - 0.78, x + 0.78, y + 0.47, y + 0.56, 0.29, ivory);
      }
    }
  }
  panel(0, w, top - 15.48, top - 15.08, 0.295, ivory);
  ledge(0, w, top - 15.48, 0.04, 0.295, lintel);
  return true;
}
