import * as T from "three";
import { cars } from "../../core/vehicle.ts";

type P = [number, number, number];
type Strip = (
  m: T.Material,
  a: number[],
  b: number[],
  c: number[],
  d: number[],
) => void;

// Original sections for each body. Height at the wing, leading edge drop,
// corner radius exponent, clearance and half-width of the upper grille.
const profiles = [
  [0.839, 0.067, 4.2, 0.133, 0.434],
  [0.832, 0.069, 4.5, 0.146, 0.462],
  [0.798, 0.103, 3.2, 0.163, 0.362],
  [0.805, 0.076, 3.65, 0.147, 0.396],
  [0.821, 0.073, 4.9, 0.13, 0.485],
  [0.888, 0.056, 5.1, 0.171, 0.482],
  [0.906, 0.037, 5.8, 0.184, 0.504],
  [0.738, 0.127, 3.82, 0.095, 0.34],
  [0.791, 0.107, 3.35, 0.147, 0.409],
  [0.764, 0.113, 4.27, 0.116, 0.417],
  [0.852, 0.061, 5.4, 0.155, 0.435],
  [0.846, 0.066, 4.81, 0.135, 0.471],
];
export const noseHeight = (index: number) => profiles[index][0];
export const join = -1.85;
export const joinWidth = 0.877;

// Loft the front from the same wing section as the fender. Openings,
// lights and bezels are sampled on the curved bumper in metres.
export function frontBody(
  index: number,
  g: T.Group,
  strip: Strip,
  paint: T.Material,
  black: T.Material,
  metal: T.Material,
  day: T.Material,
  fog: T.Material,
  indicators: T.Material[],
  lite: boolean,
) {
  const [wing, drop, power, lip, grille] = profiles[index];
  const van = index === 10,
    ev = cars[index].ev,
    city = index === 2 || index === 3,
    tall = index === 5 || index === 6 || van,
    sport = index === 7 || index === 9;
  const dark = new T.MeshStandardMaterial({
    color: 0x282e34,
    metalness: 0.43,
    roughness: 0.36,
    side: T.DoubleSide,
  });
  const y0 = lip + 0.015;
  const brow = wing - drop;
  // A painted spline wrapping the engine and a continuous lower return.
  const zAt = (x: number) =>
    -2.104 + 0.254 * Math.pow(Math.abs(x) / joinWidth, power);
  function height(x: number) {
    const u = Math.abs(x) / joinWidth;
    return brow - 0.062 * u * u + 0.011 * Math.exp(-((u - 0.61) ** 2) * 77);
  }
  const edge = (x: number, y: number, d = 0): P => {
    const u = Math.abs(x) / joinWidth;
    const curve = 0.023 * ((y - 0.407) / 0.43) ** 2;
    return [
      x + Math.sign(x) * d * u ** 5,
      y,
      zAt(x) + (curve - d) * (1 - u ** 6),
    ];
  };
  function patch(
    m: T.Material,
    n: number,
    k: number,
    point: (u: number, v: number) => P,
  ) {
    const xyz: number[] = [],
      tri: number[] = [];
    for (let j = 0; j <= k; j++)
      for (let i = 0; i <= n; i++) {
        const a = xyz.length / 3;
        xyz.push(...point(i / n, j / k));
        if (j && i) {
          // The two ends of the bonnet converge to single points.
          const prev = a - n - 1;
          const distinct = (i: number, j: number) =>
            xyz[3 * i] !== xyz[3 * j] ||
            xyz[3 * i + 1] !== xyz[3 * j + 1] ||
            xyz[3 * i + 2] !== xyz[3 * j + 2];
          if (distinct(prev - 1, a - 1)) tri.push(prev - 1, a - 1, a);
          if (distinct(prev, a)) tri.push(a, prev, prev - 1);
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geo.setIndex(tri);
    geo.computeVertexNormals();
    m.side = T.DoubleSide;
    g.add(new T.Mesh(geo, m));
  }
  // Central bonnet panels flare gently towards the A pillars.
  const seam: [number, number][] = [
    [0, wing],
    [0.65, wing - 0.015],
    [0.88, wing - 0.045],
    [0.98, wing - 0.14 * (wing - 0.16)],
    [1, wing - 0.27 * (wing - 0.16)],
  ];
  const bridge = (u: number) => {
    const i = Math.max(
      1,
      seam.findIndex((a) => a[0] >= u),
    );
    return T.MathUtils.lerp(
      seam[i - 1][1],
      seam[i][1],
      (u - seam[i - 1][0]) / (seam[i][0] - seam[i - 1][0]),
    );
  };
  const corner = (u: number) => (u - 0.5) * 2 * joinWidth;
  const steps = lite ? 28 : 48;
  const skin = (x: number, v: number): P => {
    const f = Math.abs(x) / joinWidth;
    const h = T.MathUtils.lerp(height(x), bridge(f), f ** 10);
    const y = T.MathUtils.lerp(y0, h, v);
    return edge(x, y);
  };
  patch(paint, steps, 4, (u, v) => skin(corner(u), v));
  const hood = (x: number, t: number): P => {
    const begin = skin(x, 1),
      f = Math.abs(x) / joinWidth;
    return [
      x,
      T.MathUtils.lerp(begin[1], bridge(f), t) +
        0.017 * Math.sin(Math.PI * t) * (1 - f),
      T.MathUtils.lerp(begin[2], join, t),
    ];
  };
  patch(paint, steps, 4, (u, v) => hood(corner(u), v));
  patch(black, steps, 2, (u, v) => {
    const x = corner(u) * (1 - 0.038 * v);
    return edge(x, y0 - v * 0.037, 0.018 - 0.036 * v * v);
  });
  patch(black, steps, 1, (u, v) =>
    v
      ? [corner(u) * 0.96, lip, 0.27 + join]
      : edge(corner(u) * 0.962, y0 - 0.037, -0.018),
  );
  function line(
    m: T.Material,
    l: number,
    r: number,
    b: number,
    t: number,
    bias: number,
    n = 10,
  ) {
    for (let j = 0; j < n; j++) {
      const a = l + ((r - l) * j) / n,
        c = l + ((r - l) * (j + 1)) / n;
      strip(
        m,
        edge(a, b, bias),
        edge(c, b, bias),
        edge(c, t, bias),
        edge(a, t, bias),
      );
    }
  }
  // Return a curved outline in panel space, with a bright chamfer and
  // a dark recessed face. The metal strips and the slats use the same bend.
  function vent(
    y: number,
    Y: number,
    w: number,
    W: number,
    r: number,
    trim: T.Material,
    vertical: boolean,
  ) {
    const half = (v: number) =>
      T.MathUtils.lerp(w, W, v) -
      r * (1 - Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 6)));
    const at = (u: number, v: number, d: number, rim = 0) =>
      edge((half(v) + rim) * u, y + (Y - y) * v + rim * (2 * v - 1), d);
    patch(black, 16, 6, (u, v) => at(2 * u - 1, v, 0.008));
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        const v = j / 8,
          V = (j + 1) / 8;
        strip(
          trim,
          at(sign, v, 0.016, 0.013),
          at(sign, V, 0.016, 0.013),
          at(sign, V, 0.013),
          at(sign, v, 0.013),
        );
      }
    }
    for (const v of [0, 1])
      for (let i = -8; i < 8; i++) {
        const a = i / 8,
          b = (i + 1) / 8;
        strip(
          trim,
          at(a, v, 0.016, 0.013),
          at(b, v, 0.016, 0.013),
          at(b, v, 0.013),
          at(a, v, 0.013),
        );
      }
    if (vertical) {
      const n = lite ? 7 : 12;
      for (let j = -n; j <= n; j++) {
        const u = j / (n + 1),
          w = 0.009;
        strip(
          dark,
          at(u - w, 0.06, 0.012),
          at(u + w, 0.06, 0.012),
          at(u + w, 0.94, 0.012),
          at(u - w, 0.94, 0.012),
        );
        strip(
          metal,
          at(u + w, 0.06, 0.013),
          at(u + w + 0.005, 0.06, 0.013),
          at(u + w + 0.005, 0.94, 0.013),
          at(u + w, 0.94, 0.013),
        );
      }
    } else {
      const n = Math.max(2, Math.floor((Y - y) / 0.046));
      for (let j = 1; j <= n; j++) {
        const v = j / (n + 1),
          h = y + (Y - y) * v;
        line(
          j === n && tall ? metal : dark,
          -half(v),
          half(v),
          h,
          h + 0.009,
          0.016,
          8,
        );
      }
    }
  }
  const lowWidth = [
    0.57, 0.508, 0.42, 0.49, 0.59, 0.488, 0.54, 0.67, 0.42, 0.593, 0.501, 0.573,
  ][index];
  const lowTop = [
    0.49, 0.47, 0.435, 0.514, 0.421, 0.417, 0.397, 0.38, 0.375, 0.327, 0.423,
    0.433,
  ][index];
  vent(
    y0 + 0.041,
    lowTop,
    lowWidth,
    sport ? 0.505 : lowWidth + (city ? 0.058 : -0.061),
    city ? 0.09 : 0.039,
    sport ? dark : black,
    sport,
  );
  const high = brow - 0.038;
  const low = high - (tall ? 0.242 : city ? 0.09 : 0.134);
  if (!ev && index !== 7 && index !== 2)
    vent(
      low,
      high,
      grille - (tall ? 0.073 : 0.042),
      grille,
      0.034,
      index === 1 ? black : metal,
      index === 4 || index === 6 || van,
    );
  else if (ev) {
    const y = high - 0.053;
    line(black, -0.493, 0.493, y - 0.013, y + 0.028, 0.011);
    line(day, -0.493, 0.493, y + 0.002, y + 0.012, 0.014);
  }
  // Faceted emblem. No manufacturer marks.
  const cy = ev
    ? high - 0.053
    : index === 7 || index === 2
      ? high - 0.05
      : high - 0.065;
  for (const d of [-1, 1])
    for (const s of [-1, 1])
      strip(
        metal,
        edge(0, cy + s * 0.044, 0.026),
        edge(0.053 * d, cy, 0.026),
        edge(0.031 * d, cy, 0.027),
        edge(0, cy + 0.025 * s, 0.027),
      );
  for (const [i, d] of [-1, 1].entries()) {
    const indicator = indicators[i];
    // Each housing has a rolled perimeter and inset projector optics.
    const circle = (
      m: T.Material,
      x: number,
      y: number,
      rx: number,
      ry: number,
      depth: number,
      n = lite ? 10 : 18,
    ) => {
      const p = (a: number, s: number) =>
        edge(d * (x + rx * s * Math.cos(a)), y + ry * s * Math.sin(a), depth);
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * Math.PI) / n,
          c = ((j + 1) * 2 * Math.PI) / n;
        strip(m, p(a, 1), p(c, 1), p(c, 0.42), p(a, 0.42));
      }
      for (let j = 0; j < n / 2; j++) {
        const a = (j * 2 * Math.PI) / n,
          c = ((j + 1) * 2 * Math.PI) / n;
        strip(m, p(a, 0.42), p(c, 0.42), p(-c, 0.42), p(-a, 0.42));
      }
    };
    const eye = (x: number, y: number, r: number) => {
      circle(metal, x, y, r * 1.25, r, 0.015);
      circle(black, x, y, r * 1.03, r * 0.83, 0.018);
      circle(day, x, y, r * 0.79, r * 0.64, 0.021);
    };
    if (index === 2) {
      const y = brow - 0.114;
      circle(metal, 0.593, y, 0.139, 0.111, 0.008);
      circle(black, 0.593, y, 0.127, 0.1, 0.011);
      eye(0.578, y, 0.066);
      circle(indicator, 0.684, y, 0.024, 0.041, 0.018);
    } else {
      const w = grille + 0.021;
      const height = [
        0.129, 0.148, 0, 0.135, 0.103, 0.119, 0.162, 0.083, 0.061, 0.049, 0.172,
        0.12,
      ][index];
      const lens = (u: number, t: number, depth: number) => {
        const x = w + (0.846 - w) * u;
        const rise = sport ? 0.044 : tall ? -0.018 : 0.026;
        const top = high - 0.007 + rise * u - 0.032 * u * u * u;
        const width =
          height * (0.84 + 0.24 * Math.sin(u * Math.PI) - 0.49 * u ** 6);
        return edge(d * x, top - (1 - t) * width, depth);
      };
      const row = (
        m: T.Material,
        start: number,
        end: number,
        t: number,
        T: number,
        depth: number,
        n = 10,
      ) => {
        for (let j = 0; j < n; j++) {
          const a = start + ((end - start) * j) / n,
            b = start + ((end - start) * (j + 1)) / n;
          strip(
            m,
            lens(a, t, depth),
            lens(b, t, depth),
            lens(b, T, depth),
            lens(a, T, depth),
          );
        }
      };
      row(black, 0, 1, 0, 1, 0.009);
      row(metal, 0, 1, 0.028, 0.084, 0.013);
      row(day, 0.02, 0.98, 0.78, 0.928, 0.017);
      if (ev) row(day, 0.047, 0.75, 0.19, 0.3, 0.018);
      else {
        for (const u of [0.259, 0.584]) {
          const [x, y] = lens(u, 0.431, 0);
          eye(Math.abs(x), y, Math.min(0.043, height * 0.293));
        }
      }
      row(indicator, 0.798, 0.96, 0.157, 0.634, 0.017, 4);
      if (tall || index === 3) row(day, 0.018, 0.061, 0.14, 0.822, 0.018, 2);
    }
    // Different side apertures, split EV lamp stack and sports brake ducts.
    const mid = ev ? 0.688 : tall ? 0.693 : 0.714;
    const lower = y0 + 0.048,
      upper = ev ? 0.507 : tall ? 0.49 : sport ? 0.406 : 0.449;
    const aperture = (t: number, u: number, bias: number) => {
      const x =
        mid +
        (sport ? 0.061 : 0.11) * u * (1 - 0.22 * t) +
        (sport ? 0.055 * (1 - t) : 0);
      return edge(d * x, lower + (upper - lower) * t, bias);
    };
    const panel = (
      m: T.Material,
      l: number,
      r: number,
      a: number,
      b: number,
      z: number,
    ) => {
      for (let j = 0; j < 4; j++) {
        const t = l + ((r - l) * j) / 4,
          v = l + ((r - l) * (j + 1)) / 4;
        strip(
          m,
          aperture(a, t, z),
          aperture(a, v, z),
          aperture(b, v, z),
          aperture(b, t, z),
        );
      }
    };
    if (city) {
      circle(black, 0.66, 0.341, 0.094, 0.069, 0.009);
      circle(fog, 0.66, 0.341, 0.055, 0.041, 0.014);
    } else {
      panel(black, -1, 1, 0, 1, 0.008);
      if (ev) {
        panel(day, -0.73, 0.69, 0.66, 0.836, 0.015);
        panel(black, -1, 1, 0.44, 0.49, 0.014);
      }
      if (sport)
        for (const t of [0.18, 0.43, 0.68])
          panel(dark, -0.95, 0.96, t, t + 0.081, 0.019);
      panel(tall ? metal : dark, -0.99, 0.99, 0.028, 0.126, 0.015);
      panel(fog, -0.63, 0.69, 0.244, 0.381, 0.017);
    }
  }
}
