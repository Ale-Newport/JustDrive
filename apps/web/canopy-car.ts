import * as T from "three";
import { windscreenProfile } from "../../core/body.ts";

type P = [number, number, number];
type Skin = (u: number, v: number) => P;
type Strip = (
  m: T.Material,
  a: number[],
  b: number[],
  c: number[],
  d: number[],
) => void;

// Use the physical windscreen centreline for the mirror exercise. Sweep the
// side panes between the roof and the shoulder, then inset the actual glass
// behind the pillar edge. Every border is sampled on the same ruled patch.
export function greenhouse(
  index: number,
  g: T.Group,
  strip: Strip,
  glass: T.Material,
  paint: T.Material,
  black: T.Material,
  bright: T.Material,
  lite: boolean,
) {
  const { front, foot, roofH, bottom, top, end, rear, roofW, pillar } =
    windscreenProfile(index);
  const mix = T.MathUtils.lerp;
  const sport = index === 7,
    van = index === 10,
    urban = index === 2,
    ev = index === 9 || index === 8;
  const estate = index === 11 || index === 6 || index === 5;
  const left = front - 0.1;
  const wind: Skin = (u, v) => [
    u * mix(0.827, roofW, v),
    mix(bottom, top, v) - 0.036 * u * u,
    mix(foot, left, v) + 0.048 * u * u * (1 - v),
  ];
  const back: Skin = (u, v) => [
    u * mix(roofW - 0.004, 0.818, v),
    mix(roofH - 0.059, 1.003, v) - (0.015 * Math.abs(u)) / 0.65,
    mix(end, rear, v),
  ];
  const crown = (u: number, t: number): P => {
    const a = wind(u, 1),
      b = back(u, 0);
    const roll = 4 * t * (1 - t);
    const profile = 1 - (2 * t - 1) ** 2;
    return [
      mix(a[0], b[0], t) + 0.017 * u * roll,
      mix(a[1], b[1], t) +
        profile * (0.11 - 0.031 * u * u) +
        0.015 * (1 - 2 * t) * roll,
      mix(left, end, t),
    ];
  };
  const panel = (m: T.Material, fn: Skin, n: number, k: number) => {
    const xyz: number[] = [],
      tri: number[] = [];
    for (let j = 0; j <= k; j++)
      for (let i = 0; i <= n; i++) {
        xyz.push(...fn((i / n) * 2 - 1, j / k));
        const a = xyz.length / 3 - 1;
        if (i && j) tri.push(a - n - 2, a - 1, a, a, a - n - 1, a - n - 2);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geo.setIndex(tri);
    geo.computeVertexNormals();
    g.add(new T.Mesh(geo, m));
  };
  const n = lite ? 10 : 20;
  panel(glass, wind, n, 2);
  panel(paint, crown, n, lite ? 8 : 16);
  panel(glass, back, n, 1);
  for (const d of [-1, 1]) {
    const flank = (t: number, v: number, bias = 0): P => {
      const roof = crown(d, t),
        a = wind(d, 0),
        b = back(d, 1);
      const z = mix(a[2], b[2], t);
      const x = mix(0.827, 0.818, t) + 0.024 * Math.sin(t * Math.PI);
      const y =
        mix(a[1], b[1], t) +
        (sport ? 0.055 : urban ? 0.027 : 0.01) * Math.sin(t * Math.PI);
      const bow = 0.018 * 4 * t * (1 - t) * Math.sin(v * Math.PI);
      return [
        d * mix(x, Math.abs(roof[0]), v) + d * (bow + bias),
        mix(y, roof[1], v),
        mix(z, roof[2], v),
      ];
    };
    const patch = (
      m: T.Material,
      a: number,
      b: number,
      c: number,
      f: number,
      bias: number,
      jobs: number,
    ) => {
      const p = (u: number, v: number) => flank(u, v, bias);
      for (let j = 0; j < jobs; j++) {
        const u = mix(a, b, j / jobs),
          w = mix(a, b, (j + 1) / jobs);
        strip(m, p(u, c), p(w, c), p(w, f), p(u, f));
      }
    };
    const b0 = (pillar - 0.046 - foot) / (rear - foot),
      b1 = (pillar - left) / (end - left);
    const post = (
      m: T.Material,
      a: number,
      b: number,
      c: number,
      f: number,
      h: number,
      lift = 0,
    ) => {
      const k = lite ? 3 : 6;
      for (let j = 0; j < k; j++) {
        const p = (u: number, v: number) =>
          flank(mix(u === 0 ? a : b, u === 0 ? c : f, v), v, h + lift);
        const u = j / k,
          w = (j + 1) / k;
        strip(m, p(0, u), p(1, u), p(1, w), p(0, w));
        for (const edge of [0, 1]) {
          const inner = (v: number) => {
            const a = p(edge, v);
            a[0] -= d * 0.036;
            return a;
          };
          strip(black, inner(u), p(edge, u), p(edge, w), inner(w));
        }
      }
    };
    const frame = van ? 0.41 : 1;
    for (let j = 0; j < (lite ? 2 : 4); j++) {
      const v = j / (lite ? 2 : 4);
      patch(glass, 0, frame, v, v + 1 / (lite ? 2 : 4), 0, lite ? 9 : 17);
    }
    patch(black, 0, 1, -0.077, 0.059, 0.009, 14);
    patch(paint, 0, 1, -0.159, -0.052, 0.005, 14);
    patch(
      estate || index === 4 ? bright : black,
      0.035,
      0.92,
      0.043,
      0.071,
      0.012,
      16,
    );
    patch(black, 0, 1, 0.844, 0.933, 0.008, 16);
    patch(paint, 0, 1, 0.905, 1, 0.014, 16);
    for (let j = 0; j < 16; j++) {
      const a = j / 16,
        b = (j + 1) / 16;
      strip(
        paint,
        crown(d, a),
        crown(d, b),
        flank(b, 1, 0.014),
        flank(a, 1, 0.014),
      );
    }
    post(black, 0, 0.052, 0, 0.067, 0.012);
    post(paint, 0, 0.033, 0, 0.046, 0.017);
    post(black, b0, b0 + 0.041, b1, b1 + 0.044, 0.014);
    if (van) {
      post(paint, b0 + 0.038, 1, b1 + 0.044, 1, 0.017);
      const frame = (a: number, b: number, c: number, f: number, h: number) => {
        for (const v of [c, f]) patch(black, a, b, v, v + 0.014, h, 9);
        for (const t of [a, b]) patch(black, t, t + 0.003, c, f, h, 1);
      };
      frame(0.484, 0.925, 0.175, 0.835, 0.029);
      patch(paint, 0.49, 0.922, 0.195, 0.834, 0.03, 10);
      patch(black, 0.477, 0.48, 0, 1, 0.034, 1);
      patch(black, 0.935, 0.939, 0, 1, 0.034, 1);
    } else {
      const r = estate ? 0.913 : sport ? 0.724 : urban ? 0.852 : 0.866;
      post(black, r - 0.022, 1, 0.845, 1, 0.013);
      post(paint, r, 1, 0.878, 1, 0.02);
      if (estate) post(black, 0.697, 0.724, 0.709, 0.743, 0.011);
      if (urban || ev) post(black, 0.723, 0.745, 0.696, 0.729, 0.013);
    }
    // Seal the A post to the windscreen, including its lower corner.
    for (const [a, b, m] of [
      [0.874, 0.92, black],
      [0.92, 1, paint],
    ] as const) {
      const p = (u: number, v: number): P => {
        const [x, y, z] = wind(d * u, v);
        return [x, y + 0.004, z - 0.009];
      };
      strip(m, p(a, 0), p(a, 1), p(b, 1), p(b, 0));
    }
    if (estate) {
      const rail = (t: number, w: number, h: number): P => {
        const [x, y, z] = crown(d * 0.83, t);
        return [x + d * w, y + h, z];
      };
      for (let i = 0; i < 12; i++) {
        const a = 0.1 + i / 15,
          b = a + 1 / 15;
        const low = i < 2 || i > 9 ? -0.024 : 0.026;
        for (const w of [-0.023, 0.023])
          strip(
            black,
            rail(a, w, low),
            rail(b, w, low),
            rail(b, w, 0.083),
            rail(a, w, 0.083),
          );
        strip(
          bright,
          rail(a, -0.023, 0.083),
          rail(b, -0.023, 0.083),
          rail(b, 0.023, 0.083),
          rail(a, 0.023, 0.083),
        );
      }
    }
  }
  // Matched lower gasket and parked twin wiper blades.
  for (const d of [-1, 1]) {
    const edge = (u: number, v: number, r: number): P => {
      const [x, y, z] = wind(u * d, v);
      return [x, y + r, z - r];
    };
    for (let i = 0; i < 8; i++) {
      const a = i / 8,
        b = (i + 1) / 8;
      strip(
        black,
        edge(a, -0.033, 0.004),
        edge(b, -0.033, 0.004),
        edge(b, 0.041, 0.004),
        edge(a, 0.041, 0.004),
      );
      strip(
        black,
        edge(a, 0.955, 0.006),
        edge(b, 0.955, 0.006),
        edge(b, 1, 0.006),
        edge(a, 1, 0.006),
      );
      const blade = (u: number, h: number) =>
        edge(
          0.04 + 0.736 * u,
          (d > 0 ? 0.062 : 0.078) + d * 0.018 * u + h,
          0.012,
        );
      strip(black, blade(a, 0), blade(b, 0), blade(b, 0.017), blade(a, 0.017));
    }
  }
}
