import * as T from "three";
import { at, frame } from "../../core/light-frame.ts";
import survey from "../../core/homes.json";
import {
  lowLip,
  homeSite,
  eastLip,
  homeLength,
  driveHalfWidth,
} from "../../core/home.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";
import type { Network } from "../../core/network.ts";
type Frame = (u: number, v: number, h: number) => V;

// The final service link goes to the street centre in the route graph.
// Stop the drawn road at the actual kerb, leaving the full stop bar and
// wet reflections to the street. Interpolate the final 3 m panel edge.
export function parkApron(
  b: Batch,
  net: Network,
  f: Frame,
  half: number,
  color: number,
) {
  const before = 3 * Math.floor(homeLength / 3);
  const lip =
    5.33 + ((eastLip(before) - 5.33) * driveHalfWidth) / (homeLength - before);
  const pt = (u: number, q: number): V => {
    const { x, z } = at(u, q, homeSite);
    return [x, net.height(x, z), z];
  };
  const n = pt(homeLength - driveHalfWidth, -lip),
    s = pt(homeLength + driveHalfWidth, -5.33);
  const middle = pt(homeLength, -5.33);
  const a = f(0, half, 0),
    d = f(0, -half, 0);
  b.quad(a, n, middle, f(0, 0, 0), color);
  b.quad(f(0, 0, 0), middle, s, d, color);
  // Fill the small wedges against the pavement at the two cut ends.
  for (const [road, corner, sign] of [
    [a, n, -1],
    [d, s, 1],
  ] as const) {
    const outside = pt(homeLength + sign * driveHalfWidth, -10.18);
    b.tri(road, corner, outside, color);
    const lift = (p: V, h: number): V => [p[0], p[1] + h, p[2]];
    b.quad(
      corner,
      outside,
      lift(outside, lowLip),
      lift(corner, lowLip),
      0x897d6d,
    );
  }
}

// Modelled finishes on the walks between the two OSM service roads.
// The centre lines are imported. Apron widths, falls and stonework are estimates.
export function sidewalk(
  b: Batch,
  frame: Frame,
  from: number,
  to: number,
  q: number,
  lowStart: boolean,
  lowEnd: boolean,
  depth = 4.85,
  flush = false,
) {
  // Mirror the same construction details along the park frontage.
  const west = q > 0;
  const f: Frame = west ? (u, v, h) => frame(u, -v, h) : frame;
  q = -Math.abs(q);
  const edge = (u: number, h: number) =>
    (lowStart && u === from) || (lowEnd && u === to) ? lowLip : h;
  const strip = (
    left: number,
    right: number,
    h: number,
    H: number,
    c: number,
  ) => {
    b.quad(
      f(from, left, edge(from, h)),
      f(from, right, edge(from, H)),
      f(to, right, edge(to, H)),
      f(to, left, edge(to, h)),
      c,
    );
  };
  strip(q, q - 0.032, 0.101, 0.139, 0xbeb9ad);
  strip(q - 0.032, q - 0.18, 0.139, 0.144, 0xded7c7);
  strip(q - 0.18, q - 0.29, 0.144, 0.137, 0xbfb8ab);
  if (flush && lowStart && lowEnd) {
    const start = b.xyz.length;
    b.quad(
      f(from, q - 0.29, lowLip),
      f(to, q - 0.29, lowLip),
      f(to, q - 1.09, lowLip),
      f(from, q - 1.09, lowLip),
      0xb58464,
    );
    if (b.xyz.length === start + 18)
      b.pavement.panel(b.xyz.length, -3, from, to, 0.29, 0.29, 1.09, 1.09);
    strip(q - 1.09, q - depth, 0.126, 0.122, 0xaaa79f);
  } else strip(q - 0.29, q - depth, 0.126, 0.122, 0xaaa79f);
  if (!flush) {
    strip(q, q + 0.048, 0.014, 0.011, 0x44423f);
    strip(q + 0.048, q + 0.23, 0.011, 0.003, 0x797976);
  }
  if (!lowStart && !lowEnd) strip(q, q, 0, 0.043, 0x716d62);
  if (flush && (lowStart || lowEnd)) {
    // Even the lowest lip has a vertical face. Leave its foot at road level.
    b.quad(
      f(from, q, 0),
      f(from, q, edge(from, 0.101)),
      f(to, q, edge(to, 0.101)),
      f(to, q, 0),
      0xb2aba1,
    );
  } else strip(q, q, !lowStart && !lowEnd ? 0.043 : 0, 0.101, 0xb2aba1);
  b.quad(
    f(from, q - depth, -0.72),
    f(to, q - depth, -0.72),
    f(to, q - depth, edge(to, 0.122)),
    f(from, q - depth, edge(from, 0.122)),
    0x897d6d,
  );
  if (lowStart || lowEnd) return;
  for (let u = from; u < to - 0.04; u += 0.99) {
    b.quad(
      f(u, q - 0.032, 0.142),
      f(u, q - 0.18, 0.147),
      f(u + 0.013, q - 0.18, 0.147),
      f(u + 0.013, q - 0.032, 0.142),
      0x72695f,
    );
  }
  if (!flush && from % 24 === 12 && to - from > 0.81) {
    const grate = (a: number, end: number, h: number, c: number) =>
      b.quad(
        f(a, q + 0.05, h),
        f(a, q + 0.39, h),
        f(end, q + 0.39, h),
        f(end, q + 0.05, h),
        c,
      );
    grate(from - 0.03, from + 0.67, 0.016, 0x595753);
    grate(from, from + 0.64, 0.021, 0x202327);
    for (let i = 0; i < 8; i++)
      grate(from + 0.08 * i, from + 0.08 * i + 0.036, 0.025, 0x616362);
  }
}

// A frame aligned with the planting strip. Preserve the mapped trunk origins.
export function treeWell(
  b: Batch,
  net: Network,
  x: number,
  z: number,
  west: boolean,
  cos = 0.98157,
  sin = 0.1906,
  limit = Infinity,
) {
  const { u, q } = frame({ x, z }, homeSite);
  const half = Number.isFinite(limit)
    ? Math.max(0.22, Math.min(0.49, limit - 0.095))
    : west
      ? 0.61
      : u >= 0 && u <= homeLength && q < 0
        ? Math.max(0.22, Math.min(0.49, -q - eastLip(u) - 0.095))
        : 0.49;
  const pt = (u: number, v: number, h: number): V => {
    const a = x + cos * u - sin * v,
      d = z + sin * u + cos * v;
    return [a, net.height(a, d) + h, d];
  };
  const rect = (
    l: number,
    r: number,
    a: number,
    d: number,
    h: number,
    color: number,
  ) => b.quad(pt(l, a, h), pt(r, a, h), pt(r, d, h), pt(l, d, h), color);
  rect(-half - 0.055, half + 0.055, -0.76, 0.76, 0.147, 0x847968);
  rect(-half, half, -0.705, 0.705, 0.151, 0x3e382e);
  for (const sign of [-1, 1]) {
    rect(half * sign, (half - 0.065) * sign, -0.7, 0.7, 0.159, 0x565654);
    for (let j = 0; j < 7; j++) {
      const u = (0.65 - j * 0.095) * sign;
      const slot = j > 3 ? 0.52 * half : 0;
      for (const side of [-1, 1])
        rect(
          slot * side,
          (half - 0.05) * side,
          u,
          u + 0.044 * sign,
          0.164,
          0x555750,
        );
    }
  }
}

function block(raw: number[]) {
  if (raw.length !== 73 || raw[0] !== 124) return;
  return survey.homes.find(
    ({ ring }) =>
      ring.length === raw.length && ring.every((v, i) => raw[i] === v),
  );
}
export function hoyaBlock(raw: number[]) {
  return !!block(raw);
}

export const setback = 3.15;
export function roofDetails(b: Batch, raw: number[], top: number, near = true) {
  const data = block(raw);
  if (!data) return;
  const ring = (pairs: number[][]) =>
    pairs.map(([u, e]) => {
      const { x, z } = at(u, -e, homeSite);
      return new T.Vector2(x, z);
    });
  const shell = Array.from(
    { length: (raw.length - 1) / 2 },
    (_, i) => new T.Vector2(raw[1 + i * 2] / 10, raw[2 + i * 2] / 10),
  );
  const court = ring(data.well),
    roof = ring(data.roof),
    terrace = ring(data.terrace);
  const third = top - setback,
    first = third - 2 * setback;
  const vertex = (p: T.Vector2, y: number): V => [p.x, y, p.y];
  function deck(
    loop: T.Vector2[],
    h: number,
    color: number,
    hole: T.Vector2[] = [],
  ) {
    const points = loop.concat(hole).map((p) => vertex(p, h));
    for (const [a, d, c] of T.ShapeUtils.triangulateShape(
      loop.slice(),
      hole.length ? [hole.slice()] : [],
    ))
      b.tri(points[a], points[d], points[c], color);
  }
  // The mapped perimeter includes projecting bays. Keep their ledges, with
  // a clear opening down to the one-storey section of the courtyard.
  deck(shell, third, 0xd1b099, court);
  deck(court, first, 0x776a57);
  deck(terrace, third + 0.021, 0xb27055);
  deck(roof, top, 0xa66656);
  function wall(loop: T.Vector2[], low: number, high: number, inside: boolean) {
    const sign = (T.ShapeUtils.isClockWise(loop) ? -1 : 1) * (inside ? -1 : 1);
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i],
        d = loop[(i + 1) % loop.length],
        len = a.distanceTo(d);
      if (len < 0.001) continue;
      const c = (d.x - a.x) / len,
        s = (d.y - a.y) / len;
      const p = (u: number, h: number, v = 0): V => [
        a.x + c * u + s * v * sign,
        h,
        a.y + s * u - c * v * sign,
      ];
      const panel = (
        l: number,
        r: number,
        y: number,
        Y: number,
        v: number,
        col: number,
      ) => b.quad(p(l, y, v), p(r, y, v), p(r, Y, v), p(l, Y, v), col);
      panel(0, len, low, high, 0, inside ? 0xb5a490 : 0xe9d2b4);
      if (!near) continue;
      if (!inside) {
        panel(0, len, high - 0.16, high + 0.34, 0.016, 0xf5e2c6);
        panel(0, len, high, high + 0.34, -0.14, 0xb88f76);
        member(
          b,
          p(0, high + 0.34, -0.06),
          p(len, high + 0.34, -0.06),
          0.225,
          0.056,
          0xffeccd,
        );
      }
      const n = Math.floor(len / (inside ? 2.45 : 2.85));
      for (let j = 0; j < n; j++) {
        const x = (len * (j + 0.5)) / n;
        for (let y = low + 0.54; y < high - 1.6; y += setback) {
          panel(x - 0.813, x + 0.813, y - 0.08, y + 1.79, 0.019, 0x827665);
          const start = b.xyz.length;
          panel(x - 0.74, x + 0.74, y, y + 1.7, 0.054, 0x344950);
          if (b.xyz.length - start === 18) b.glazing.pane(start, c, s);
          for (const k of [-0.736, 0, 0.736])
            panel(x + k - 0.029, x + k + 0.029, y, y + 1.74, 0.083, 0xf3e7d4);
          member(
            b,
            p(x - 0.84, y, 0.078),
            p(x + 0.84, y, 0.078),
            0.236,
            0.09,
            0xeedbc0,
          );
          const drop = ((i + j * 7 + raw[1]) % 6) * 0.131 + 0.092;
          panel(
            x - 0.754,
            x + 0.754,
            y + 1.7 - drop,
            y + 1.75,
            0.096,
            0xdfd5bd,
          );
          panel(
            x - 0.754,
            x + 0.754,
            y + 1.66 - drop,
            y + 1.7 - drop,
            0.107,
            0x8e8576,
          );
        }
      }
    }
  }
  wall(court, first, third, true);
  wall(roof, third, top, false);
  if (!near) return;
  // Railing along the edge of the setback. The other edges abut walls.
  for (let i = 0; i < terrace.length; i++) {
    const a = terrace[i],
      d = terrace[(i + 1) % terrace.length];
    if (
      Math.max(
        frame({ x: a.x, z: a.y }, homeSite).q,
        frame({ x: d.x, z: d.y }, homeSite).q,
      ) > -34.7
    )
      continue;
    for (const h of [0.31, 0.63, 1.05])
      member(
        b,
        vertex(a, third + h),
        vertex(d, third + h),
        0.049,
        0.049,
        0x5e5950,
      );
    const n = Math.ceil(a.distanceTo(d) / 1.07);
    for (let j = 0; j <= n; j++) {
      const x = a.clone().lerp(d, j / n);
      member(
        b,
        vertex(x, third),
        vertex(x, third + 1.07),
        0.055,
        0.055,
        0x5e5950,
      );
    }
  }
  for (const [u, e] of data.caps) {
    const p = (x: number, h: number): V => {
      const r = at(u + x, -e, homeSite);
      return [r.x, top + h, r.z];
    };
    member(b, p(-0.31, 0.063), p(0.31, 0.063), 0.62, 0.126, 0x845d4d);
    member(b, p(-0.218, 0.42), p(0.218, 0.42), 0.445, 0.59, 0xe2cbae);
    member(b, p(-0.191, 0.758), p(0.191, 0.758), 0.382, 0.126, 0x514b44);
    member(b, p(-0.285, 0.857), p(0.285, 0.857), 0.57, 0.087, 0xfff1d5);
  }
}

export function frontage(
  b: Batch,
  f: Frame,
  w: number,
  sign: number,
  top: number,
  base: number,
  entrance: boolean,
) {
  const p = (u: number, h: number, d: number) => f(u, h, d * sign);
  const face = (
    u: number,
    v: number,
    y: number,
    Y: number,
    d: number,
    c: number,
  ) => b.quad(p(u, y, d), p(v, y, d), p(v, Y, d), p(u, Y, d), c);
  const ledge = (u: number, v: number, y: number, d: number, c: number) =>
    b.quad(p(u, y, 0), p(v, y, 0), p(v, y, d), p(u, y, d), c);
  face(0, w, top - 0.24, top + 0.39, 0.014, 0xf6e1bb);
  face(0, w, top, top + 0.39, -0.17, 0xab8063);
  b.quad(
    p(0, top + 0.39, 0.05),
    p(w, top + 0.39, 0.05),
    p(w, top + 0.39, -0.22),
    p(0, top + 0.39, -0.22),
    0xffedc9,
  );
  if (w < 2) return;
  for (const u of [0.067, w - 0.067]) {
    face(u - 0.062, u + 0.062, base, top - 0.22, 0.071, 0xf8e4c3);
    b.beam(p(u, base, 0.094), p(u, top - 0.19, 0.094), 0.039, 0xbfb39f);
  }
  for (let i = 1; i <= 2; i++) {
    const y = top - i * 3.15;
    face(0, w, y - 0.16, y + 0.013, 0.062, 0xf1dfc2);
    ledge(0, w, y + 0.013, 0.07, 0xfdf1d9);
  }
  if (!entrance) return;
  const x = w * 0.5;
  face(x - 1.42, x + 1.42, base, base + 2.94, 0.054, 0x60564a);
  const glass = b.xyz.length;
  face(x - 0.83, x + 0.83, base, base + 2.65, 0.123, 0x294350);
  b.glazing.lobby(b.xyz, glass);
  face(x - 0.026, x + 0.026, base, base + 2.65, 0.147, 0xc8bfac);
  for (const side of [-1, 1]) {
    const u = x + side * 0.122;
    face(u - 0.019, u + 0.019, base + 1.04, base + 1.68, 0.176, 0xd3c5a7);
    face(x + side * 1.03, x + side * 1.33, base, base + 2.92, 0.17, 0xc8b59e);
  }
  face(x + 1.09, x + 1.26, base + 1.53, base + 1.83, 0.191, 0x242c34);
  for (let k = 0; k < 4; k++) {
    face(
      x + 1.113,
      x + 1.236,
      base + 1.558 + 0.03 * k,
      base + 1.573 + 0.03 * k,
      0.196,
      0xb7b8b5,
    );
  }
  face(x - 1.42, x + 1.42, base + 2.55, base + 2.83, 0.195, 0x514839);
  face(x - 0.39, x + 0.39, base + 2.64, base + 2.73, 0.201, 0xffefd7);
  for (const s of [-1, 1]) {
    const u = x + 1.55 * s;
    b.beam(p(u, base + 2.53, 0.1), p(u, base + 2.84, 0.84), 0.038, 0x564f46);
    b.quad(
      p(u, base + 2.82, 0.05),
      p(u, base + 3.01, 0.05),
      p(u, base + 3.01, 0.92),
      p(u, base + 2.82, 0.92),
      0xcaac87,
    );
  }
  face(x - 1.66, x + 1.66, base + 2.82, base + 3.01, 0.92, 0xb89777);
  ledge(x - 1.66, x + 1.66, base + 2.82, 0.92, 0x806854);
  ledge(x - 1.66, x + 1.66, base + 3.01, 0.92, 0xf7e4c5);
}
