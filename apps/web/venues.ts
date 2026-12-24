import { streetLens } from "./street-lighting.ts";
import { member } from "./matias.ts";
import parts from "./venues.json";
import * as T from "three";
import type { Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";

// Identity of the footprints in map-261220. Fall back to the generic building
// on a new extract until the orientation and the outlines have been reviewed.
const keys: Record<string, number> = parts;
export function venueId(r: number[]): number | undefined {
  if (r[1] < 450000 || r[1] > 452650 || r[2] < 112000 || r[2] > 118000) return;
  return keys[r.slice(1).join(",")];
}

type Frame = (u: number, z: number, y: number) => V;
function frame(x: number, z: number, y: number, angle: number): Frame {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return (u, v, h) => [x + u * c - v * s, y + h, z + u * s + v * c];
}
function strip(
  b: Batch,
  f: Frame,
  x: number,
  end: number,
  a: number,
  h: number,
  d: number,
  H: number,
  color: number,
) {
  b.quad(f(x, a, h), f(end, a, h), f(end, d, H), f(x, d, H), color);
}
function arena(b: Batch, raw: number[], net: Network, detail: boolean) {
  // 123.5 × 93 m, 21 m from the western road. The 12.36 m drop between plazas
  // is relative to the upper entrance, not a local slope applied to the roof.
  const x = (raw[1] + raw[5]) / 20,
    z = (raw[2] + raw[6]) / 20,
    base = net.groundHeight(45034, z),
    f = frame(x, z, base, Math.atan2(raw[1] - raw[3], raw[4] - raw[2]));
  const w = 46.5,
    l = 61.75;
  const stone = 0x9a9892,
    lip = 0xc4c2b9,
    dark = 0x3c4041,
    glass = 0x294351;
  // Recessed bowl and dark glazed entrance behind the two wide openings.
  for (const s of [-1, 1]) {
    const face = s * l,
      inside = face - s * 9,
      lower = s < 0 ? -12.36 : 0;
    strip(b, f, -w, w, face, -21, face, lower, 0x6c6d6c);
    strip(b, f, -w, w, inside, lower, face, lower, 0xc0ad9f);
    if (!detail) strip(b, f, -w, w, inside, lower, inside, lower + 4, glass);
    else {
      // The public entrances are recessed into the bowl. Separate the
      // lower pairs of leaves, the fanlights and the metal fascia.
      const pane = (x: number, h: number, d = 0.08) =>
        f(x, inside + s * d, lower + h);
      for (let j = -15; j < 15; j++) {
        const a = j * 3,
          mid = a + 1.5;
        const start = b.xyz.length;
        strip(b, f, a, a + 3, inside, lower, inside, lower + 4, glass);
        b.glazing.lobby(b.xyz, start);
        member(b, pane(a, 2.52), pane(a + 3, 2.52), 0.14, 0.11, lip);
        member(b, pane(a, 0.14), pane(a + 3, 0.14), 0.12, 0.28, dark);
        if (Math.abs(mid) < 38 && Math.abs(j) % 3 !== 2) {
          member(b, pane(mid, 0.15), pane(mid, 2.52), 0.066, 0.093, lip);
          for (const d of [-1, 1])
            member(
              b,
              pane(mid + 0.16 * d, 0.77, 0.15),
              pane(mid + 0.16 * d, 1.58, 0.15),
              0.041,
              0.042,
              0xd4c8ae,
            );
        }
        if (j % 3 === 0) {
          member(
            b,
            pane(mid - 1, 4.14, 2.8),
            pane(mid + 1, 4.14, 2.8),
            0.32,
            0.29,
            0x444749,
          );
          member(
            b,
            pane(mid - 0.9, 3.98, 2.8),
            pane(mid + 0.9, 3.98, 2.8),
            0.19,
            0.052,
            streetLens(0xffefd7),
          );
          if (Math.abs(mid) < 14) b.lamps.push(pane(mid, 3.87, 2.8));
        }
      }
      for (const h of [4.1, 4.35])
        member(b, pane(-45, h, 3), pane(45, h, 3), 0.25, 0.17, 0x626568);
      for (let i = -43; i <= 43; i += 2)
        b.beam(f(i, face, 11.86), f(i, inside - 6 * s, 11.86), 0.083, 0x777671);
    }
    strip(b, f, -w, w, inside + 3 * s, lower + 4, inside - 7 * s, 17, dark);
    strip(b, f, -w, w, inside, lower + 4, inside + 3 * s, lower + 4, dark);
    strip(b, f, -w, w, face, 12, face, 21, stone);
    strip(b, f, -w, w, face, 12, inside - 7 * s, 12, 0x555453);
    strip(b, f, -w, w, face, 20.56, face + s * 0.04, 20.84, lip);
    for (const side of [-1, 1]) {
      strip(b, f, side * 45, side * w, face, lower, face, 12, stone);
      const X = side * 45;
      b.quad(
        f(X, face, lower),
        f(X, inside, lower),
        f(X, inside, 12),
        f(X, face, 12),
        0x726f69,
      );
    }
    for (let i = -42; i <= 42; i += 3)
      b.beam(
        f(i, inside + 0.12 * s, lower),
        f(i, inside + 0.12 * s, lower + 4),
        0.09,
        lip,
      );
    for (let i = -37; i <= 37; i += 7.4)
      b.beam(f(i, face - 2 * s, lower), f(i, face - 2 * s, 12), 0.26, 0x575958);
  }
  for (const side of [-1, 1]) {
    const X = w * side;
    const P = (u: number, h: number, out = 0) => f(X + side * out, u, h);
    // Tilt the north-west plane inward. Keep a continuous pitched side ramp.
    const inset = side === -1 ? -5 : 0;
    if (inset) {
      // Close the north return where the inclined plane meets the end.
      const heel = P(-l, -8.36, inset);
      b.tri(P(-l, -12.36), heel, P(-l, 21), stone);
      if (detail) member(b, heel, P(-l, 21), 0.095, 0.092, lip);
    }
    for (let i = 0; i < 32; i++) {
      const lo = -l + (2 * l * i) / 32,
        hi = lo + (2 * l) / 32;
      const bottom = (v: number) => (-12.36 * (l - v)) / (2 * l);
      const wall = (v: number) =>
        P(v, bottom(v) + 4, inset * Math.max(0, -v / l));
      b.quad(
        P(lo, -22),
        P(hi, -22),
        P(hi, bottom(hi)),
        P(lo, bottom(lo)),
        0x727069,
      );
      b.quad(P(lo, bottom(lo)), P(hi, bottom(hi)), wall(hi), wall(lo), dark);
      b.quad(
        wall(lo),
        wall(hi),
        P(hi, 21),
        P(lo, 21),
        [stone, 0xa3a098, 0x9f9e98, 0x999791][i % 4],
      );
      b.quad(
        P(lo, bottom(lo)),
        P(hi, bottom(hi)),
        P(hi, bottom(hi), 3.4),
        P(lo, bottom(lo), 3.4),
        0xb7afa4,
      );
      b.quad(
        P(lo, bottom(lo) - 12, 3.4),
        P(hi, bottom(hi) - 12, 3.4),
        P(hi, bottom(hi) + 1.08, 3.4),
        P(lo, bottom(lo) + 1.08, 3.4),
        lip,
      );
      if (detail) {
        const slat = (u: number, h: number, y: number): V => {
          const k = inset * Math.max(0, -u / l);
          return P(u, h, 0.04 + (k * (21 - h)) / (17 - y));
        };
        for (let j = 1; j <= 4; j++) {
          const h = 5 + 3 * j;
          b.beam(
            slat(lo, h, bottom(lo)),
            slat(hi, h, bottom(hi)),
            0.017,
            0x706963,
          );
        }
        const t = (lo + hi) / 2;
        for (const v of [lo, t]) {
          const y = bottom(v);
          member(
            b,
            P(v, y + 0.1, 0.13),
            P(v, y + 4.1, 0.13),
            0.089,
            0.115,
            0x30383b,
          );
        }
        member(
          b,
          P(lo, bottom(lo) + 1.07, 3.4),
          P(hi, bottom(hi) + 1.07, 3.4),
          0.15,
          0.095,
          0x737676,
        );
        b.beam(wall(lo), P(lo, 21), 0.024, 0x545450);
        b.beam(P(lo, bottom(lo)), wall(lo), 0.16, 0x615e59);
        b.beam(P(lo, 20.7, 0.05), P(hi, 20.7, 0.05), 0.11, lip);
      }
    }
  }
  strip(b, f, -w, w, -l, 21, l, 21, 0xc5c5bf);
  strip(b, f, -19, 19, -18, 21.08, 18, 21.08, glass);
  if (!detail) return;
  // Roof skylight and PV bands follow the orthophoto, module count is illustrative.
  for (let i = -11; i < 12; i++)
    strip(b, f, i * 1.52, i * 1.52 + 0.13, -18, 21.16, 18, 21.16, 0x879a9d);
  for (let j = 0; j < 21; j++)
    for (let i = -6; i < 6; i++) {
      const u = i * 7.1,
        v = -47 + 5 * j;
      if (
        (v < 18 && v + 5 > -18 && Math.abs(u + 3.55) < 23) ||
        (v < -21 && v < (u + 39) * 0.32 - 47)
      )
        continue;
      strip(b, f, u, u + 6.85, v, 21.13, v + 4.62, 21.46, 0x36434c);
    }
}

function grandstand(b: Batch, raw: number[], net: Network, detail: boolean) {
  // Local basis of the OSM pitch 838329851 with the origin at its centre.
  const cx = 45136.125,
    cz = 11595.575,
    angle = Math.atan2(10.7, 67.2);
  const c = Math.cos(angle),
    s = Math.sin(angle),
    ground = net.groundHeight(cx, cz);
  const f = frame(cx, cz, ground, angle);
  const outline: T.Vector2[] = [];
  for (let i = 1; i < raw.length; i += 2) {
    const x = raw[i] / 10 - cx,
      z = raw[i + 1] / 10 - cz;
    outline.push(new T.Vector2(c * x + s * z, c * z - s * x));
  }
  // Sample both sides of the actual horseshoe. Keep the notch in the north stand.
  const cut = (a: number) => {
    const x = Math.cos(a),
      z = Math.sin(a);
    const hits: number[] = [];
    for (let j = 0; j < outline.length; j++) {
      const p = outline[j],
        q = outline[(j + 1) % outline.length];
      const u = q.x - p.x,
        v = q.y - p.y,
        det = x * v - z * u;
      if (Math.abs(det) < 1e-8) continue;
      const t = (p.x * z - p.y * x) / det,
        r = (p.x * v - p.y * u) / det;
      if (t >= 0 && t < 1 && r > 0) hits.push(r);
    }
    if (hits.length < 2) return;
    return { min: Math.min(...hits), max: Math.max(...hits) };
  };
  const n = detail ? 256 : 128;
  const rim = Array.from({ length: n }, (_, i) => cut((i * 2 * Math.PI) / n));
  // Wall indentations belong to the outer concourse rather than each seat row.
  const cuts = rim.map((r, j) => {
    if (!r) return;
    const a = (2 * Math.PI * j) / n,
      x = Math.cos(a),
      z = Math.sin(a);
    const neighbours = [-2, -1, 0, 1, 2].map((k) => rim[(j + k + n) % n] || r);
    const outer = neighbours.reduce((sum, v) => sum + v.max, 0) / 5;
    return (t: number, h: number) => {
      const radius = r.min + (Math.min(r.max, outer + 1.5) - r.min) * t;
      return f(x * radius, z * radius, h);
    };
  });
  for (let j = 0; j < n; j++) {
    const p = cuts[j],
      q = cuts[(j + 1) % n];
    if (!p || !q) continue;
    const face = (a: number, y: number, d: number, h: number, color: number) =>
      b.quad(p(a, y), q(a, y), q(d, h), p(d, h), color);
    const steps = detail ? 28 : 7;
    for (let i = 0; i < steps; i++) {
      const t = i / steps,
        T = (i + 1) / steps,
        h = 0.9 + 23.4 * t;
      const color =
        j % (n / 32) === 0
          ? 0xddd5bb
          : t < 0.49
            ? i % 2
              ? 0x759ac3
              : 0x9bacc0
            : i % 2
              ? 0xa29357
              : 0xc2ac64;
      face(0.85 * t, h, 0.85 * T, h, color);
      face(0.85 * T, h, 0.85 * T, 0.9 + 23.4 * T, 0x8c8780);
    }
    face(0, -1, 0, 0.91, 0x355483);
    face(0.85, 24.3, 0.85, 19, 0x85817c);
    face(0.85, 19, 1, 19, 0xc6b7a3);
    face(1, -2, 1, 19, 0x918479);
    face(0.851, 19, 0.852, 20.15, 0x444648);
    face(0.852, 20.15, 0.85, 20.39, 0xd4c4a9);
    face(0.85, 21.5, 0.85, 22.26, 0x596573);
    face(0.855, 23.7, 0.855, 24.3, 0xddcfb2);
    if (detail) {
      b.beam(p(0.854, 19), p(0.854, 24.3), 0.115, 0xdbd1bc);
      b.beam(p(0.865, 24.3), p(0.865, 25.4), 0.042, 0x505251);
      b.beam(p(0.865, 25.4), q(0.865, 25.4), 0.047, 0x646565);
    }
    face(0.849, 24.3, 0.865, 24.3, 0xe4ddca);
    if (j % (n / 64) === 0) {
      b.beam(p(0.85, 24.6), p(0.99, 18.3), 0.25, 0xddd6cb);
      b.beam(p(0.98, 19), p(0.98, 20.4), 0.09, 0x52565a);
    }
    b.beam(p(0.98, 20.3), q(0.98, 20.3), 0.06, 0x474849);
    if (j % (n / 32) < n / 64) {
      face(0.92, 21.2, 1.016, 21.2, 0xb66953);
      face(1.016, 21.2, 1.016, 20.9, 0x72433d);
      b.beam(p(0.98, 19), p(0.98, 21.2), 0.12, 0x55413b);
    }
  }
  // Level turf, with the OSM corners rounded to the closest 0.1 m.
  for (let i = 0; i < 14; i++)
    strip(
      b,
      f,
      -34,
      34,
      -52.5 + i * 7.5,
      0.04,
      -45 + i * 7.5,
      0.04,
      i % 2 ? 0x436a42 : 0x3a613b,
    );
  const line = (u: number, v: number, x: number, z: number) =>
    b.beam(f(u, v, 0.12), f(x, z, 0.12), 0.09, 0xf5eed8);
  line(-34, 0, 34, 0);
  for (const k of [-1, 1]) {
    line(k * 34, -52.5, k * 34, 52.5);
    line(-34, k * 52.5, 34, k * 52.5);
    for (const [half, end] of [
      [20.16, 36],
      [9.16, 47],
    ]) {
      line(-half, k * end, half, k * end);
      for (const d of [half, -half]) line(d, k * end, d, k * 52.5);
    }
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24,
      A = a + Math.PI / 24;
    line(
      9.15 * Math.cos(a),
      9.15 * Math.sin(a),
      9.15 * Math.cos(A),
      9.15 * Math.sin(A),
    );
  }
  // Three floodlight masts, 35 m above the surrounding platform. Offsets estimated.
  for (const z of [-63, 0, 63]) {
    const x = z === 0 ? 110 : 106;
    for (const u of [-1, 1]) {
      b.beam(f(x, z + u * 1.45, 18), f(x, z + u * 0.82, 54), 0.24, 0x888d90);
      for (let j = 0; j < 10; j++)
        b.beam(
          f(x, z + u * (1.45 - j * 0.063), 19 + j * 3.35),
          f(x, z - u * (1.39 - j * 0.063), 22.35 + j * 3.35),
          0.069,
          0x575f63,
        );
    }
    b.quad(
      f(x, z - 5, 49),
      f(x, z + 5, 49),
      f(x - 1, z + 5, 54),
      f(x - 1, z - 5, 54),
      0x45494b,
    );
    for (let j = 0; j < 4; j++)
      for (let i = -5; i < 5; i++) {
        const px = x - 0.4 - j * 0.22,
          y = 49.3 + j * 1.16;
        b.quad(
          f(px, z + i, y),
          f(px, z + i + 0.85, y),
          f(px - 0.17, z + i + 0.85, y + 0.8),
          f(px - 0.17, z + i, y + 0.8),
          0xd6e0e6,
        );
      }
  }
}

function roof(b: Batch, r: number[], net: Network) {
  const base = net.groundHeight(45136.125, 11595.575);
  const shell: T.Vector2[] = [];
  for (let j = 1; j < r.length; j += 2)
    shell.push(new T.Vector2(r[j] / 10, r[j + 1] / 10));
  const top = (j: number, h = 0): V => {
    const v = shell[j];
    return [
      v.x,
      base + 32 + 0.059 * (v.x - 45015 + 0.16 * (v.y - 11595)) + h,
      v.y,
    ];
  };
  for (const [a, d, c] of T.ShapeUtils.triangulateShape(shell.slice(), [])) {
    b.tri(top(a), top(d), top(c), 0xe6e5df);
    b.tri(top(a, -0.88), top(d, -0.88), top(c, -0.88), 0x83909c);
  }
  for (let j = 0; j < shell.length; j++) {
    const k = (j + 1) % shell.length;
    b.quad(top(j), top(k), top(k, -0.88), top(j, -0.88), 0xc0beba);
  }
  // Follow each segment of the western eaves. Extend the piers to the
  // local platform, with the projecting beams tied to the inner chords.
  for (let i = 14; i + 1 < shell.length; i++) {
    const a = top(i, -0.93),
      d = top(i + 1, -0.93);
    const start: V = [
      a[0] - 1.43,
      Math.max(base + 16.45, net.height(a[0] - 1.43, a[2]) - 0.83),
      a[2] - 0.225,
    ];
    member(b, start, a, 0.47, 0.59, 0x968c82);
    member(b, a, d, 0.55, 0.57, 0xe5e2db);
    const origin: V = [a[0] - 0.83, base + 26, a[2] - 0.13];
    member(b, origin, d, 0.23, 0.22, 0x878d91);
    member(b, origin, top(i, -1.28), 0.23, 0.22, 0x777e84);
    if (i > 14 && i < 31) {
      const idx = 1 + Math.round(((31 - i) * 12) / 17),
        end = top(idx, -0.92);
      const path = (t: number, y: number): V => [
        a[0] + (end[0] - a[0]) * t,
        a[1] + (end[1] - a[1]) * t - y,
        a[2] + (end[2] - a[2]) * t,
      ];
      member(b, path(0, 3.5), path(1, 0.17), 0.25, 0.25, 0x626e76);
      for (let j = 0; j < 12; j++) {
        const d = j / 12,
          t = (j + 1) / 12;
        member(
          b,
          path(d, j % 2 ? 3.5 - 3.33 * d : 0),
          path(t, j % 2 ? 0 : 3.5 - 3.33 * t),
          0.103,
          0.112,
          0xa6a7a4,
        );
      }
    }
  }
  for (let j = 1; j <= 13; j++) {
    const t = (j - 1) / 12;
    const outer = 31 - Math.round(17 * t),
      a = top(outer, -0.9),
      p = top(j, -0.9);
    const foot: V = [a[0], base + 17, a[2]];
    b.beam(foot, a, 0.49, 0xa59c90);
    b.beam([a[0], base + 28, a[2]], p, 0.24, 0x454e56);
    b.beam(a, p, 0.29, 0xabb2b2);
    b.beam(top(outer, 0.07), top(j, 0.07), 0.13, 0xc2c3c0);
    const bottom: V = [a[0], base + 28, a[2]];
    if (j < 13) {
      const other = top(31 - Math.round((17 * j) / 12), -0.9);
      b.quad(bottom, [other[0], base + 28, other[2]], other, a, 0x45535d);
      b.quad(
        foot,
        [other[0], base + 17, other[2]],
        [other[0], base + 28, other[2]],
        bottom,
        0xab9f8c,
      );
      const point = (t: number, y: number): V => [
        a[0] + (other[0] - a[0]) * t - 0.34,
        base + y,
        a[2] + (other[2] - a[2]) * t,
      ];
      const count = Math.ceil(
        Math.hypot(a[0] - other[0], a[2] - other[2]) / 1.65,
      );
      for (let k = 0; k < count; k++) {
        const t = k / count;
        b.beam(point(t, 19), point(t, 31.4), 0.065, 0xe1dfd4);
        b.beam(point(t, 29), point(t + 1 / count, 29), 0.088, 0xcacdd0);
      }
      for (let h = 20; h < 28; h += 3.5) {
        const glass = (v: V, y: number): V => [v[0] - 0.23, base + y, v[2]];
        b.quad(
          glass(a, h),
          glass(other, h),
          glass(other, h + 2.42),
          glass(a, h + 2.42),
          0x374855,
        );
      }
    }
  }
}
// The small OSM building=stadium outlines are part of the gates. Applying
// random residential storeys and facade details here obscures the stands.
function annex(
  b: Batch,
  r: number[],
  net: Network,
  id: number,
  detail: boolean,
) {
  const polygon: T.Vector2[] = [];
  for (let i = 1; i < r.length; i += 2)
    polygon.push(new T.Vector2(r[i] / 10, r[i + 1] / 10));
  const levels = polygon.map((v) => net.groundHeight(v.x, v.y));
  const gate = id >= 838329804 && id <= 838329844 && id !== 838329828;
  const tower = id === 838329797;
  const base = gate
    ? net.groundHeight(45136, 11596) + 18.85
    : Math.min(...levels);
  const height = gate
    ? r.length < 13
      ? 3.45
      : 4.12
    : tower
      ? 8 * 3.1
      : Math.max(6.2, net.palmas?.floors(r)! * 3.1 || 0);
  const y = base + height;
  const top = (j: number): V => [polygon[j].x, y, polygon[j].y];
  for (const [a, d, c] of T.ShapeUtils.triangulateShape(polygon.slice(), []))
    b.tri(top(a), top(d), top(c), gate ? 0x9d6051 : 0xbdb6a9);
  const sign = T.ShapeUtils.isClockWise(polygon) ? -1 : 1;
  for (let j = 0; j < polygon.length; j++) {
    const a = polygon[j],
      d = polygon[(j + 1) % polygon.length],
      w = a.distanceTo(d);
    if (w < 0.01) continue;
    const dx = (d.x - a.x) / w,
      dz = (d.y - a.y) / w;
    const p = (u: number, h: number, offset = 0): V => [
      a.x + u * dx + offset * sign * dz,
      h,
      a.y + u * dz - offset * sign * dx,
    ];
    const face = (low: number, high: number, o: number, color: number) =>
      b.quad(p(0, low, o), p(w, low, o), p(w, high, o), p(0, high, o), color);
    face(base - 2, y, 0, gate ? 0x38414a : 0xc2b7a3);
    face(y - 0.42, y + 0.07, 0.04, gate ? 0xa35e49 : 0x9c9485);
    if (gate) {
      face(base - 1, base + 0.43, 0.03, 0x827b71);
      face(y - 0.94, y - 0.42, 0.042, 0x3c5a77);
      b.beam(p(0, base - 0.5, 0.05), p(0, y, 0.05), 0.13, 0xddd2bb);
      if (detail)
        for (let k = 0.22; k < w; k += 0.32)
          b.beam(
            p(k, base + 0.42, 0.045),
            p(k, y - 0.94, 0.045),
            0.024,
            0x909597,
          );
    } else {
      for (let i = base + 1.1; i < y - 1.6; i += 3.1)
        face(i, i + 1.3, 0.04, 0x34414b);
      if (detail)
        for (let k = 0; k < w; k += 2.6)
          b.beam(p(k, base, 0.06), p(k, y - 0.36, 0.06), 0.085, 0xd1c7b5);
    }
  }
}

export function buildVenues(
  rows: number[][],
  b: Batch,
  net: Network,
  detail: boolean,
) {
  for (const row of rows) {
    const id = venueId(row);
    if (!id) continue;
    switch (id) {
      case 289163235:
        arena(b, row, net, detail);
        break;
      case 838329801:
        grandstand(b, row, net, detail);
        break;
      case 838660717:
        roof(b, row, net);
        break;
      default:
        annex(b, row, net, id, detail);
    }
  }
}

// Procedural foyer behind the recessed glass. Use the same signed pane
// attribute as the other entrances and leave street-facing shops alone.
export const arenaGlass = `
if(gcPane.z < -.005){
  float heading=(-gcPane.z*32767.-16000.)/4800.;
  vec3 axis=vec3(cos(heading),0.,sin(heading));
  vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
  vec2 slope=vec2(dot(eye,axis),eye.y);
  float facing=sqrt(max(.002,1.-dot(slope,slope)));
  vec2 ray=-slope/facing;
  vec2 p=vec2(dot(gcPosition.xz-vec2(45098.,11303.),axis.xz),gcPane.y*2.);
  float t=min(6.,(2.-p.y*sign(ray.y))/max(.001,abs(ray.y)));
  vec2 end=p+t*ray;
  float day=1.;
  #if NUM_HEMI_LIGHTS > 0
    day=smoothstep(.15,1.15,hemisphereLights[0].skyColor.b);
  #endif
  float wall=step(5.99,t);
  float roof=step(1.995,end.y);
  float column=1.-smoothstep(.032,.064,abs(fract(end.x/4.5)-.5));
  float lamp=1.-smoothstep(.045,.13,length(fract(vec2(end.x,t)/2.6)-.5));
  float band=1.-smoothstep(.09,.15,abs(p.y+.64));
  vec3 hall=mix(vec3(.157,.129,.101),vec3(.039,.065,.074),wall);
  hall+=vec3(.091,.071,.045)*column*wall;
  hall=hall*(.29+.22*day)+vec3(2.8,1.94,1.04)*lamp*roof;
  hall+=mix(vec3(.16,.091,.045),vec3(.044,.088,.12),day)*(.36+.51*wall);
  vec3 outside=mix(vec3(.055,.041,.031),vec3(.23,.36,.48),smoothstep(-.55,.14,ray.y));
  outside*=.07+.8*day;
  float reflection=.16+.64*pow(1.-facing,3.);
  vec3 lit=mix(hall,outside,reflection)+vec3(.10,.095,.082)*band;
  if(gcPosition.z<10260. && gcPosition.x>45775. && gcPosition.x<46000.){
    // Office shades and ceiling fittings vary by room, not by eye ray.
    vec2 cell=vec2(floor(p.x/4.7),floor((gcPosition.y-gcPane.y*1.1)/3.1));
    float state=hash2(cell);
    float closed=smoothstep(.35,.68,state);
    float blind=smoothstep(1.-1.74*closed,1.02-1.74*closed,gcPane.y-.09*slope.y/facing);
    float slat=.81+.18*cos((gcPane.y-.09*slope.y/facing)*77.);
    vec3 screen=mix(vec3(.091,.133,.154),vec3(.39,.36,.29),state)*(.16+.48*day)*slat;
    lit=mix(lit*(.45+.51*state),screen,blind*.91);
    lit=mix(lit,outside,.29+.3*pow(1.-facing,2.));
  }
  outgoingLight=mix(outgoingLight,lit,.81);
}
`;
