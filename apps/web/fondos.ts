import { streetLens } from "./street-lighting.ts";
import {
  bays,
  entrance,
  kerbLevel,
  approachHeight,
  centre,
  cx,
  cz,
  lines,
  frame,
  station,
  changeSite,
  easing,
} from "../../core/fondos.ts";
import { eastStand } from "./tribuna.ts";
import plan from "../../core/fondos.json";
import { clamp, rng, type Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

// Use the traced street only with its matching road graph. All lateral dimensions
// here (including tyre contacts and parking) refer to the fitted ends of the western bays.
export function fondosStreet(
  b: Batch,
  props: Batch,
  net: Network,
  wet: boolean,
  quality: number,
) {
  if (!changeSite(net)) return;
  b.angledParking = !net.twoLaneCourse;
  eastStand(props, net, quality > 0);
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
      const ramp =
        !net.twoLaneCourse && u < entrance + 3.5 && v > entrance - 3.5;
      const curb = (t: number) => (ramp ? kerbLevel(t) : 0.14);
      b.quad(
        P(u, l, -0.11),
        P(v, r, -0.11),
        P(v, r, curb(v)),
        P(u, l, curb(u)),
        0x8e8a82,
      );
      if (ramp) {
        const face = (
          a: number,
          b1: number,
          low: number,
          high: number,
          col: number,
        ) => {
          const height = (t: number, h: number) =>
            curb(t) + (0.137 - curb(t)) * h;
          b.quad(
            P(u, l + s * a, height(u, low)),
            P(v, r + s * a, height(v, low)),
            P(v, r + s * b1, height(v, high)),
            P(u, l + s * b1, height(u, high)),
            col,
          );
        };
        face(0, 0.19, 0, 0, 0xc3b7a5);
        face(0.19, 0.83, 0, 0.4, 0xb18a66);
        face(0.83, 1.79, 0.4, 1, stone);
        if (quality && Math.abs((u + v) / 2 - entrance) < 2.06) {
          for (let j = 0; j < 7; j++)
            for (let k = 0; k < 4; k++) {
              const t = u + (j + 0.5) / 7,
                w = 0.24 + 0.153 * k;
              const y = approachHeight(t, w);
              member(
                props,
                P(t, l + s * w, y + 0.003),
                P(t, l + s * w, y + 0.019),
                0.044,
                0.044,
                0xe2be87,
              );
            }
        }
      } else {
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
      }
      const far = (t: number) =>
        s > 0
          ? Math.max(10.16, 12.87 - centre(t))
          : Math.min(-9.85, -10.04 - centre(t));
      surf(l + 1.79 * s, far(u), r + 1.79 * s, far(v), 0.137, stone);
      if (!ramp)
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
  for (const {
    a: [u, q],
    b: [v, r],
    width,
  } of lines(net.twoLaneCourse)) {
    const half = (0.5 * width) / Math.hypot(v - u, r - q),
      du = (q - r) * half,
      dq = (v - u) * half;
    b.quad(
      P(u - du, q - dq, 0.024),
      P(v - du, r - dq, 0.024),
      P(v + du, r + dq, 0.024),
      P(u + du, q + dq, 0.024),
      white,
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const u = side > 0 ? 8 + 26 * i : 20 + 26 * i;
      const q = edge(u, side) + side * 2.35;
      const S = (h: number, r = 0) => P(u, q - side * r, h);
      member(props, S(0.06), S(0.83), 0.23, 0.23, metal);
      member(props, S(0.83), S(7.21), 0.117, 0.117, 0x7a827e);
      member(props, S(7.18), S(7.89, 1.51), 0.089, 0.089, metal);
      member(props, S(7.89, 1.51), S(7.89, 2.38), 0.34, 0.16, metal);
      member(
        props,
        S(7.81, 1.61),
        S(7.81, 2.31),
        0.288,
        0.057,
        streetLens(0xffedb5),
      );
      props.lamps.push(S(7.74, 1.96));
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
  net: Network,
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
  // The mapped podium rises several metres relative to the falling
  // pavement. Place handles and thresholds at each door's local grade.
  const floor = (x: number) => {
    const [X, , Z] = point(x, 0, 0.25);
    return net.height(X, Z) + 0.152;
  };
  if (top - 15.48 - floor(w / 2) < 2.47) return false;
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
    const soffit = top - 15.48,
      base = floor(x);
    const cap = Math.min(soffit, base + 2.89);
    panel(left, right, ground, soffit, 0.05, recess ? 0x343e42 : 0x50524e);
    panel(left - 0.14, left, ground, soffit + 0.25, 0.13, lintel);
    if (near) {
      if (soffit > cap + 0.1) {
        // Recessed transom above the entrance follows the stepped plinth.
        panel(
          left + 0.025,
          right - 0.025,
          cap,
          soffit - 0.025,
          0.083,
          0x776b5e,
        );
        let y = cap + 0.025;
        const upper = soffit - 0.04;
        if (upper - y > 0.59) {
          panel(left + 0.09, right - 0.09, y, y + 0.53, 0.099, 0x233640);
          for (let t = left + 0.13; t < right - 0.09; t += 0.174)
            panel(t, t + 0.027, y, y + 0.53, 0.129, 0x9e9a8f);
          y += 0.58;
        }
        for (; y < upper - 0.02; y += 0.38)
          panel(
            left + 0.039,
            right - 0.039,
            y,
            Math.min(y + 0.368, upper),
            0.116,
            lintel,
          );
      }
      if (recess || i % 3 === 0) {
        const half = Math.min(0.99, (right - left) / 2 - 0.18);
        panel(left + 0.044, right - 0.044, ground, cap - 0.12, 0.071, 0x3e3a34);
        for (const side of [-1, 1]) {
          const jamb = x + side * (half + 0.07);
          panel(jamb - 0.075, jamb + 0.075, ground, cap - 0.12, 0.16, 0xb6ac9c);
          const edge = x + side * half;
          b.quad(
            point(edge, base, 0.077),
            point(edge, base, 0.16),
            point(edge, cap - 0.12, 0.16),
            point(edge, cap - 0.12, 0.077),
            0x6a655b,
          );
        }
        const lobby = b.xyz.length;
        panel(x - half, x + half, base + 0.075, base + 2.45, 0.086, 0x344950);
        b.glazing.lobby(b.xyz, lobby);
        for (const sign of [-1, 1]) {
          const u = x + sign * 0.116;
          member(
            b,
            point(u, base + 0.86, 0.163),
            point(u, base + 1.54, 0.163),
            0.031,
            0.028,
            0xd3c5a7,
          );
          for (const y of [0.91, 1.49])
            member(
              b,
              point(u, base + y, 0.093),
              point(u, base + y, 0.16),
              0.024,
              0.029,
              rail,
            );
        }
        ledge(x - half, x + half, base + 0.078, 0.078, 0.31, 0xcac1b2);
        panel(x - half, x + half, ground, base + 0.078, 0.31, 0x685f53);
        ledge(left, right, cap - 0.17, 0.057, 0.43, lintel);
        panel(left, right, cap - 0.17, cap - 0.07, 0.43, rail);
        panel(x - 0.041, x + 0.041, base + 0.08, base + 2.46, 0.125, ivory);
        for (const y of [0.14, 2.1, 2.44])
          panel(
            x - half,
            x + half,
            base + y - 0.034,
            base + y + 0.034,
            0.131,
            ivory,
          );
        panel(x - half, x + half, base + 1.15, base + 1.19, 0.102, 0xc9a676);
        const intercom = x + half + 0.068;
        panel(
          intercom - 0.059,
          intercom + 0.059,
          base + 1.123,
          base + 1.51,
          0.182,
          rail,
        );
        for (let j = 0; j < 6; j++) {
          const h = base + 1.15 + 0.042 * j;
          panel(
            intercom - 0.043,
            intercom + 0.039,
            h,
            h + 0.025,
            0.188,
            0xc4c2b9,
          );
        }
      } else {
        const grille = (i + block) % 2 ? 0x767a73 : 0x867b70;
        for (let h = cap - 0.18; h > ground; h -= 0.143) {
          panel(left + 0.05, right - 0.05, h, h + 0.122, 0.081, grille);
          ledge(left + 0.05, right - 0.05, h + 0.122, 0.056, 0.09, 0xb7b3a5);
        }
        panel(left + 0.07, right - 0.07, cap - 0.54, cap - 0.22, 0.103, rail);
        for (let j = 0; j < 20; j++) {
          const t = left + 0.09 + (j * (right - left - 0.18)) / 20;
          panel(t, t + 0.038, cap - 0.54, cap - 0.22, 0.125, 0x96948b);
        }
        panel(left + 0.05, right - 0.05, ground, base + 0.09, 0.112, 0x383731);
        panel(x - 0.184, x + 0.184, base + 0.25, base + 0.316, 0.114, rail);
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
