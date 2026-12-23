import { streetPole } from "./street-pole.ts";
import { hillFrame, hillProfile } from "../../core/graderio.ts";
import { northInner, northEnd } from "../../core/norte-frame.ts";
import {
  terracePoint,
  terraceGates,
  terraceEnd,
  terraceRims,
  terraceWidth,
  terraceAxis,
} from "../../core/alferez-terrace.ts";
import {
  forkPoint,
  forkSite,
  forkStart,
  eastEdge,
  forkDepth,
} from "../../core/pirez-fork.ts";
import { at, frame } from "../../core/light-frame.ts";
import {
  palmAxis,
  palmDepth,
  palmHalfWidth,
  palmPoint,
  palmStart,
  palmEnd,
} from "../../core/palm-crossing.ts";
import type { Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import type { Trunk } from "../../core/contact.ts";

// A concrete coping and a steel guardrail above the old retaining wall.
// Sample the upper formation on the road side of the wall, never halfway
// through the near-vertical transition to the pavement below.
export function terraceStreet(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  block: (data: number[]) => void,
) {
  const side = terraceRims[1];
  function pair(t: number, q: number) {
    const p = terracePoint(t, q);
    return [p.x * 10, p.z * 10];
  }
  function section(u: number) {
    const edge = terracePoint(u, 1.95),
      cap = net.height(edge.x, edge.z);
    const p = terracePoint(u, 2.52);
    const s = frame(p, palmAxis).u;
    const near = s >= palmStart && s <= palmEnd;
    const t = frame(p, forkSite).u;
    const foot =
      t >= forkStart
        ? forkPoint(t, eastEdge(t) - forkDepth(t) + 0.027)
        : near
          ? palmPoint(s, -palmHalfWidth(s) - palmDepth(s, -1) + 0.027)
          : at(s, northInner(s - palmStart + northEnd) - 2.1 + 0.027, palmAxis);
    const rim =
      t >= forkStart
        ? forkPoint(t, eastEdge(t))
        : palmPoint(s, -palmHalfWidth(s));
    const k = Math.max(0, Math.min(1, (s - 4) / 6));
    const h =
      (1 - k) * net.height(foot.x, foot.z) +
      k * net.height(rim.x, rim.z) +
      0.139;
    const top = (q: number, v: number): V => {
      const x = terracePoint(u, q);
      return [x.x, cap + v, x.z];
    };
    return {
      top,
      base: [foot.x, h, foot.z] as V,
      low: [p.x, h - 0.025, p.z] as V,
    };
  }
  for (let i = 1; i < side.length; i++) {
    const u = side[i - 1].station,
      v = side[i].station,
      m = terracePoint((u + v) * 0.5, 2.21);
    if (!inside(m.x, m.z)) continue;
    const a = section(u),
      c = section(v);
    block([
      0,
      ...pair(u - 0.01, 2.14),
      ...pair(v + 0.01, 2.14),
      ...pair(v + 0.01, 2.54),
      ...pair(u - 0.01, 2.54),
    ]);
    function face(q: number, h: number, Q: number, H: number, color: number) {
      b.quad(a.top(q, h), c.top(q, h), c.top(Q, H), a.top(Q, H), color);
    }
    face(1.95, -0.31, 1.95, 0.139, 0x867d6e);
    face(1.95, 0.139, 2.15, 0.139, 0xcfc6b2);
    face(2.15, 0.139, 2.17, 0.54, 0x9e998c);
    face(2.17, 0.54, 2.52, 0.54, 0xb7af9f);
    const start = b.xyz.length;
    b.quad(a.top(2.52, 0.51), c.top(2.52, 0.51), c.low, a.low, 0x9f907c);
    b.pavement.add(
      start,
      b.xyz.length,
      10,
      Math.cos(terraceAxis.yaw),
      Math.sin(terraceAxis.yaw),
    );
    face(2.54, 0.21, 2.54, 0.51, 0xa0927e);
    face(2.54, 0.44, 2.54, 0.55, 0xd4c9b8);
    b.quad(a.base, c.base, c.low, a.low, 0xc0baac);
    b.pavement.panel(b.xyz.length, -2, u, v, 0, 0, 0.7, 0.7);
    const foot = (p: V, d: number): V => [p[0], p[1] - d, p[2]];
    b.quad(a.base, c.base, foot(c.base, 1.42), foot(a.base, 1.42), 0x897d6a);
    b.quad(a.low, c.low, foot(c.low, 1.42), foot(a.low, 1.42), 0x958369);
    const dark = 0x384849;
    for (const height of [0.62, 0.86, 1.14, 1.45])
      member(
        props,
        a.top(2.316, height),
        c.top(2.316, height),
        0.039,
        0.044,
        dark,
      );
    if (i % 4 === 0) {
      member(props, a.top(2.316, 0.53), a.top(2.316, 1.47), 0.067, 0.073, dark);
      member(
        props,
        a.top(2.316, 0.53),
        a.top(2.316, 0.61),
        0.159,
        0.163,
        0x686b67,
      );
    }
    if (i % 10 === 0) {
      const seam: V = [a.low[0] - 0.028, a.low[1], a.low[2]];
      member(props, seam, a.top(2.55, 0.21), 0.056, 0.047, 0x7d7061);
    }
    if (i % 35 === 3) {
      const drain = a.top(2.603, 0.15),
        bottom: V = [drain[0], a.low[1] + 0.12, drain[2]];
      props.beam(drain, bottom, 0.067, 0x595b56);
      props.beam(
        bottom,
        [bottom[0] - 0.156, bottom[1] - 0.035, bottom[2]],
        0.071,
        0x494945,
      );
    }
  }
  // The longitudinal upper pavement follows the door line. The narrow
  // strip at the front of the buildings closes the recesses of the podium.
  for (let i = 1; i < side.length; i++) {
    const u = side[i - 1].station,
      v = side[i].station,
      pt = terracePoint((u + v) * 0.5, -4);
    if (!inside(pt.x, pt.z)) continue;
    const panel = (t: number, d: number): V => {
      const p = terracePoint(t, -terraceWidth(t) - d);
      return [p.x, net.height(p.x, p.z) + 0.14, p.z];
    };
    const depth = (s: number) =>
      s < 29.1 ? 1.64 : s > 29.5 && s < terraceEnd - 2 ? 6.35 : 3.8;
    b.quad(
      panel(u, 1.61),
      panel(v, 1.61),
      panel(v, depth(v)),
      panel(u, depth(u)),
      0xbeb9ac,
    );
    b.pavement.panel(b.xyz.length, -2, u, v, 1.61, 1.61, depth(u), depth(v));
  }
  for (let i = 0; i < 6; i++) {
    const u = 10 + 30 * i;
    const p = terracePoint(u, 2.34);
    if (!inside(p.x, p.z)) continue;
    const edge = terracePoint(u, 1.95);
    const y = net.height(edge.x, edge.z);
    streetPole(
      props,
      (d, h, along = 0) => {
        const a = terracePoint(u + along, 2.34 - d);
        return [a.x, y + h, a.z];
      },
      1.42,
      5.85,
      0.083,
    );
    posts.push({ x: p.x, z: p.z, radius: 0.083, fixture: "lamp" });
  }
}

// The footprint has returns up to four metres deep. Recess each gate in
// its own panel and step the plinth with the street, keeping the roof of
// the podium shared with the existing homes. Door use and finish are estimates.
export function palmFrontage(
  b: Batch,
  raw: number[],
  net: Network,
  w: number,
  top: number,
  base: number,
  side: number,
  f: (t: number, y: number, d?: number) => V,
  near: boolean,
) {
  if (!(
    (raw[1] === 460624 && raw[2] === 108887) ||
    (raw[1] === 461127 && raw[2] === 108034)
  ))
    return false;
  const [x, , z] = f(w / 2, 0),
    site = frame({ x, z }, palmAxis);
  if (site.u < -106 || site.u > 90 || site.q < -24.8) return false;
  const a = f(0, 0),
    c = f(w, 0),
    dx = (c[0] - a[0]) / w,
    dz = (c[2] - a[2]) / w;
  const front = dz > 0.8 && w > 4;
  const p = (u: number, y: number, d: number) => f(u, y, side * d);
  const face = (
    l: number,
    r: number,
    y: number,
    Y: number,
    d: number,
    col: number,
  ) => b.quad(p(l, y, d), p(r, y, d), p(r, Y, d), p(l, Y, d), col);
  const bar = (
    l: number,
    r: number,
    y: number,
    d: number,
    D: number,
    h: number,
    col: number,
  ) => member(b, p(l, y, d), p(r, y, d), D, h, col);
  const post = (
    u: number,
    y: number,
    Y: number,
    d: number,
    thick: number,
    col: number,
  ) => member(b, p(u, y, d), p(u, Y, d), thick, thick, col);
  const seed = Math.floor(site.u + 124);
  const white = 0xefe2cb,
    bronze = 0x594a40,
    shadow = 0x332f2c,
    iron = 0x354549;
  const stone = site.q < -17.45 ? 0xa58067 : 0xc59372;
  const hill = hillFrame({ x, z });
  const besideSteps = Math.abs(hill.u) < 0.12 && hill.v > 0 && hill.v < 8.3;
  face(0, w, base, top, 0.021, stone);
  face(0, w, top - 0.86, top - 0.23, 0.036, 0xbb6f52);
  face(0, w, top - 0.22, top, 0.05, white);
  if (!near || w < 0.73) return true;
  if (besideSteps) {
    // The projected facade abuts a flight. A generic doorway here
    // opened into the railing, partway up the steps.
    const level = hillProfile(net).high + 0.36;
    const first = b.xyz.length;
    face(0, w, base, level, 0.029, 0x897364);
    b.pavement.add(first, b.xyz.length, 10, dx, dz);
    bar(0, w, level, 0.049, 0.097, 0.097, white);
    for (let i = 1; i < 4; i++) {
      const u = (i * w) / 4;
      face(u - 0.53, u + 0.53, level + 0.54, level + 1.02, 0.04, shadow);
      for (let j = 0; j < 6; j++)
        bar(
          u - 0.53,
          u + 0.53,
          level + 0.59 + j * 0.076,
          0.067,
          0.07,
          0.026,
          iron,
        );
      bar(u - 0.59, u + 0.59, level + 1.07, 0.06, 0.113, 0.07, white);
    }
    return true;
  }
  const h = net.height(x, z) + 0.12;
  const y = Math.min(h, top - 2.95);
  const start = b.xyz.length;
  face(0, w, base, y + 0.46, 0.041, 0x897364);
  b.pavement.add(start, b.xyz.length, 10, dx, dz);
  bar(0, w, y + 0.47, 0.064, 0.11, 0.087, white);
  // Shade the inside of a metal fold or the foot of the wall in the
  // same mesh. Quad corners are bottom, bottom, top, top, top, bottom.
  const recess = (
    l: number,
    r: number,
    bottom: number,
    head: number,
    d: number,
    colour: number,
    low: number,
    high: number,
  ) => {
    const begin = b.rgb.length;
    face(l, r, bottom, head, d, colour);
    if (b.rgb.length - begin !== 18) return;
    for (let i = 0; i < 18; i++)
      b.rgb[begin + i] *= i >= 6 && i < 15 ? high : low;
  };
  recess(0, w, y + 0.507, y + 0.78, 0.03, stone, 0.63, 1);
  if (!front && w > 2.7 && site.q > -19 && site.u < 55) {
    // Utility doors set in the returns, with a folded rim and air slots.
    const k = w * (seed % 2 ? 0.34 : 0.64);
    const high = y + (seed % 3 === 0 ? 1.26 : 1.55);
    face(k - 0.39, k + 0.39, y + 0.54, high, 0.049, shadow);
    for (const sign of [-1, 1]) {
      const centre = k + sign * 0.185;
      recess(
        centre - 0.175,
        centre + 0.175,
        y + 0.557,
        high - 0.017,
        0.075,
        0xb7af9c,
        0.72,
        1,
      );
      for (let j = 0; j < 4; j++)
        face(
          centre - 0.128,
          centre + 0.128,
          high - 0.089 - 0.032 * j,
          high - 0.077 - 0.032 * j,
          0.085,
          0x645f52,
        );
      face(
        centre - sign * 0.151 - 0.013,
        centre - sign * 0.151 + 0.013,
        y + 0.83,
        y + 0.87,
        0.093,
        iron,
      );
    }
    bar(k - 0.43, k + 0.43, high + 0.022, 0.075, 0.19, 0.04, 0xcac0ad);
  }
  if (!front) return true;
  const n = w >= 9 ? 2 : 1,
    span = w / n;
  for (let j = 0; j < n; j++) {
    const k = span * (j + 0.5);
    const center = p(k, 0, 0);
    const s = frame({ x: center[0], z: center[2] }, terraceAxis);
    const garage = terraceGates.some(
      (g) => Math.hypot(s.u - g.u, s.q - g.q) < 0.01,
    );
    const half = garage ? 1.64 : 1.04;
    const l = k - half,
      r = k + half;
    const head = y + 2.38;
    face(l - 0.18, r + 0.18, y - 0.44, head + 0.13, 0.088, shadow);
    for (const u of [l - 0.09, r + 0.09])
      post(u, y - 0.31, head + 0.115, 0.154, 0.174, 0xd7c8b3);
    bar(l - 0.34, r + 0.34, head + 0.155, 0.27, 0.54, 0.149, white);
    bar(l - 0.26, r + 0.26, head - 0.016, 0.2, 0.26, 0.061, bronze);
    if (garage) {
      const finish = [0x586776, 0x756d60, 0x49635e, 0x716966][(seed + j) % 4];
      // Folded metal sections below the transom. Leave narrow shadow
      // gaps and give the kick plate and guides their own depth.
      face(l, r, y - 0.25, head - 0.026, 0.11, 0x292f33);
      for (let i = 0; i < 20; i++) {
        const bottom = y + 0.113 * i;
        recess(l, r, bottom, bottom + 0.105, 0.121, finish, 0.97, 0.72);
        b.quad(
          p(l, bottom + 0.105, 0.121),
          p(r, bottom + 0.105, 0.121),
          p(r, bottom + 0.113, 0.11),
          p(l, bottom + 0.113, 0.11),
          0x9b9e9a,
        );
      }
      for (const u of [l + 0.085, r - 0.085]) {
        post(u, y - 0.09, head, 0.14, 0.064, iron);
        post(u - 0.016, y - 0.04, head, 0.174, 0.015, 0x878b84);
        for (let i = 0; i < 4; i++)
          face(
            u - 0.012,
            u + 0.012,
            y + 0.24 + i * 0.55,
            y + 0.269 + i * 0.55,
            0.184,
            0xbdb6a8,
          );
      }
      recess(l + 0.12, r - 0.12, y - 0.23, y + 0.14, 0.147, 0x727674, 0.42, 1);
      bar(l + 0.12, r - 0.12, y + 0.14, 0.163, 0.027, 0.02, 0xb4b3ad);
      face(k - 0.143, k + 0.143, y + 0.88, y + 0.96, 0.142, shadow);
      bar(k - 0.11, k + 0.11, y + 0.95, 0.166, 0.051, 0.041, 0xc0b89f);
      const glassY = y + 1.754;
      for (let i = 0; i < 5; i++) {
        const t = k - 0.218 + (i - 2) * 0.564;
        face(
          t - 0.031,
          t + 0.467,
          glassY - 0.031,
          glassY + 0.274,
          0.137,
          0x232e32,
        );
        const pane = b.xyz.length;
        face(t, t + 0.436, glassY, glassY + 0.243, 0.144, 0x1d2b2e);
        b.glazing.lobby(b.xyz, pane);
        bar(t - 0.02, t + 0.456, glassY - 0.02, 0.151, 0.044, 0.023, 0x8e9290);
      }
      // Key switch and small grille on the jamb.
      face(l - 0.162, l - 0.038, y + 1.08, y + 1.39, 0.254, 0x404844);
      face(l - 0.139, l - 0.061, y + 1.116, y + 1.183, 0.262, 0xaea490);
      for (let i = 0; i < 4; i++)
        face(
          l - 0.139,
          l - 0.061,
          y + 1.245 + i * 0.028,
          y + 1.257 + i * 0.028,
          0.263,
          0x1e2725,
        );
    } else if (site.u >= 65) {
      // The planted wedge has no direct driveway to the street.
      // Set basement windows above the soil instead of opening a garage.
      face(l - 0.24, r + 0.24, y - 0.45, y + 1.01, 0.108, stone);
      const glass = b.xyz.length;
      face(l + 0.045, r - 0.045, y + 0.98, head - 0.07, 0.109, 0x354753);
      b.glazing.pane(glass, dx, dz);
      bar(l - 0.26, r + 0.26, y + 0.95, 0.19, 0.38, 0.12, white);
      post(k, y + 1, head, 0.124, 0.076, bronze);
      for (let i = 0; i < 11; i++)
        post(
          l + 0.06 + (i * (r - l - 0.12)) / 10,
          y + 0.98,
          head,
          0.173,
          0.027,
          iron,
        );
      for (const h of [1.32, 2.1]) bar(l, r, y + h, 0.176, 0.039, 0.037, iron);
    } else {
      const glass = b.xyz.length;
      face(l + 0.037, r - 0.037, y + 0.095, head - 0.06, 0.108, 0x304347);
      b.glazing.lobby(b.xyz, glass);
      for (const u of [l, k, r]) post(u, y - 0.09, head, 0.14, 0.059, iron);
      for (const h of [0.11, 0.72, 1.98])
        bar(l, r, y + h, 0.136, 0.07, 0.07, iron);
      for (const sign of [-1, 1]) {
        const u = k + sign * 0.106;
        post(u, y + 0.82, y + 1.38, 0.246, 0.034, 0xa39c88);
        for (const z of [0.85, 1.35])
          bar(u - 0.02, u + 0.02, y + z, 0.205, 0.117, 0.037, bronze);
      }
      face(l - 0.68, l - 0.39, y + 1, y + 1.39, 0.074, bronze);
      for (let i = 0; i < 3; i++)
        face(
          l - 0.64,
          l - 0.45,
          y + 1.05 + i * 0.095,
          y + 1.08 + i * 0.095,
          0.081,
          white,
        );
      bar(l - 0.08, r + 0.08, head + 0.064, 0.41, 0.154, 0.04, 0xffdb9c);
    }
    for (const u of [k - span * 0.42, k + span * 0.42]) {
      face(u - 0.11, u + 0.11, y + 1.76, y + 2.13, 0.061, shadow);
      face(u - 0.069, u + 0.069, y + 1.8, y + 2.07, 0.075, 0xf5dfb1);
    }
    // High recessed grilles and a cap along the stepped basement.
    for (let h = y + 3.16; h < top - 1.42; h += 2.68) {
      const shade = seed % 2 ? 0x99715b : 0xae8265;
      face(k - 1.61, k + 1.61, h - 0.12, h + 0.55, 0.038, shade);
      face(k - 1.47, k + 1.47, h, h + 0.52, 0.052, 0x3c3935);
      for (let i = 0; i < 7; i++)
        bar(
          k - 1.46,
          k + 1.46,
          h + 0.041 + i * 0.071,
          0.081,
          0.11,
          0.03,
          0x877b6b,
        );
      for (const u of [k - 0.78, k, k + 0.78])
        post(u, h, h + 0.52, 0.14, 0.033, iron);
    }
    bar(k - span * 0.49, k + span * 0.49, y + 2.97, 0.087, 0.17, 0.12, white);
  }
  if (top > y + 3.36) {
    post(0.16, y - 0.51, top - 0.22, 0.123, 0.106, 0x846f60);
    for (let h = y + 0.25; h < top - 0.55; h += 2.68) {
      post(0.16, h, h + 0.085, 0.124, 0.139, 0x62584d);
      bar(0.046, 0.27, h + 0.035, 0.079, 0.098, 0.052, 0x595248);
    }
    post(0.16, y - 0.29, y + 0.61, 0.13, 0.143, 0x5e5950);
    post(0.16, y + 0.56, y + 0.626, 0.13, 0.169, 0x454644);
  }
  return true;
}
