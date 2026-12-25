import * as T from "three";
import { cars } from "../../core/vehicle.ts";
import { coachSkin, noses, type P } from "./coach-skin.ts";
import { steps, type Sheets } from "./coachwork.ts";

type Strip = (
  m: T.Material,
  a: number[],
  b: number[],
  c: number[],
  d: number[],
) => void;

// Openings, lights and bezels sampled on the painted skin of the bumper.
export function frontBody(
  index: number,
  sheets: Sheets,
  strip: Strip,
  black: T.Material,
  cladding: T.Material,
  metal: T.Material,
  day: T.Material,
  fog: T.Material,
  indicators: T.Material[],
  lite: boolean,
) {
  const [wing, drop, , lip, grille] = noses[index];
  const skin = coachSkin(index);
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
  const glossy = new T.MeshStandardMaterial({
    color: 0x0a0d11,
    metalness: 0.1,
    roughness: 0.08,
    side: T.DoubleSide,
  });
  const y0 = lip + 0.015;
  const brow = wing - drop;
  const edge = (x: number, y: number, d = 0): P =>
    // The corner is more curved than the middle. Lift the trim off its facets.
    skin.point(
      x < 0 ? -1 : 1,
      skin.atFront(Math.abs(x)),
      y,
      d *
        T.MathUtils.lerp(
          0.36,
          0.9,
          T.MathUtils.smoothstep(Math.abs(x), 0.25, 0.62),
        ),
    );
  function patch(
    m: T.Material,
    n: number,
    k: number,
    point: (u: number, v: number) => P,
  ) {
    sheets.chart(m, steps(0, 1, n), steps(0, 1, k), point, [0, 0.5, 0]);
  }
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
  // Lamps and ducts are laid on the skin in thin layers.
  type Spot = (u: number, v: number) => [number, number];
  const layer = (
    m: T.Material,
    d: number,
    us: number[],
    vs: number[],
    fn: Spot,
    lift: number,
    dome?: (u: number, v: number) => [number, number],
  ) =>
    sheets.grid(
      m,
      vs.map((v) =>
        us.map((u) => {
          const [x, y] = fn(u, v);
          const s = skin.atFront(Math.min(0.872, Math.abs(x)));
          const n = skin.normal(d, s, y);
          if (dome) {
            // A lens bulges: lean the normal towards its rim.
            const [a, b] = dome(u, v);
            const l = Math.hypot(n[0] + d * a, n[1] + b, n[2]);
            n[0] = (n[0] + d * a) / l;
            n[1] = (n[1] + b) / l;
            n[2] /= l;
          }
          return { p: skin.point(d, s, y, lift), n };
        }),
      ),
    );
  const base = 0.0065,
    step = 0.0022;
  const n = lite ? 12 : 24;
  const turn = steps(0, Math.PI * 2, n);
  const disc = (
    m: T.Material,
    d: number,
    x: number,
    y: number,
    rx: number,
    ry: number,
    from: number,
    to: number,
    lift: number,
    bulge = 0,
  ) =>
    layer(
      m,
      d,
      turn,
      from ? [from, to] : [0.02, to * 0.55, to * 0.85, to],
      (a, r) => [x + rx * r * Math.cos(a), y + ry * r * Math.sin(a)],
      lift,
      bulge
        ? (a, r) => [bulge * r * Math.cos(a), bulge * r * Math.sin(a)]
        : undefined,
    );
  // Projector: silvered rim, dark throat and a convex lens.
  const projector = (d: number, x: number, y: number, r: number, k = 1) => {
    const lift = base + step * k;
    disc(metal, d, x, y, r * 1.22, r, 0.78, 1, lift, -0.9);
    disc(glossy, d, x, y, r * 1.22, r, 0.56, 0.79, lift, -0.5);
    disc(day, d, x, y, r * 1.22, r, 0, 0.57, lift + 0.0006, 1.1);
  };
  for (const [i, d] of [-1, 1].entries()) {
    const indicator = indicators[i];
    if (index === 2) {
      const y = brow - 0.12,
        x = 0.6;
      disc(metal, d, x, y, 0.139, 0.111, 0.9, 1.02, base, 0.6);
      disc(glossy, d, x, y, 0.139, 0.111, 0, 0.91, base);
      disc(day, d, x, y, 0.139, 0.111, 0.74, 0.84, base + step);
      projector(d, x, y, 0.056);
      layer(
        indicator,
        d,
        steps(-0.6, 0.6, 4),
        [0.6, 0.7],
        (a, r) => [x + 0.139 * r * Math.cos(a), y + 0.111 * r * Math.sin(a)],
        base + step,
      );
    } else {
      const w = grille + 0.021;
      const height = [
        0.129, 0.148, 0, 0.135, 0.103, 0.119, 0.162, 0.083, 0.061, 0.049, 0.172,
        0.12,
      ][index];
      // Outline of the lamp in its own frame: u runs outwards, v upwards.
      const lens: Spot = (u, v) => {
        const x = w + (0.858 - w) * u;
        const rise = sport ? 0.05 : tall ? -0.012 : 0.032;
        const top = high - 0.007 + rise * u - 0.036 * u ** 3;
        const width =
          height *
          (0.84 + 0.24 * Math.sin(u * Math.PI) - 0.42 * u ** 5) *
          (1 - 0.16 * (1 - Math.min(1, u / 0.06)) ** 2);
        return [x, top - (1 - v) * width];
      };
      const us = steps(0, 1, lite ? 12 : 20);
      layer(
        glossy,
        d,
        us,
        [-0.05, 0.2, 0.45, 0.7, 1.04],
        (u, v) => lens(-0.012 + 1.024 * u, v),
        base,
      );
      const run = (
        m: T.Material,
        a: number,
        b: number,
        from: number,
        to: number,
        k = 1,
        count = lite ? 6 : 12,
      ) => layer(m, d, steps(a, b, count), [from, to], lens, base + step * k);
      if (!ev) {
        const r = Math.min(0.04, height * 0.31);
        for (const u of tall ? [0.24, 0.55] : [0.27, 0.57]) {
          const [x, y] = lens(u, 0.45);
          projector(d, x, y, r);
        }
      } else run(day, 0.05, 0.72, 0.2, 0.34);
      // Signature of the daytime light: brow, hook or lower blade.
      const sign = index % 3;
      if (sign === 0 || ev) run(day, 0.02, 0.97, 0.86, 0.965);
      if (sign === 1) {
        run(day, 0.03, 0.95, 0.03, 0.12);
        layer(day, d, [0.02, 0.055], steps(0.03, 0.93, 4), lens, base + step);
      }
      if (sign === 2 && !ev) {
        run(day, 0.03, 0.6, 0.87, 0.965);
        layer(day, d, [0.71, 0.745], steps(0.08, 0.94, 4), lens, base + step);
      }
      run(indicator, 0.79, 0.955, 0.28, 0.46, 1, 5);
      run(metal, 0.78, 0.965, 0.52, 0.56, 1, 5);
    }
    // Ducts at the corners of the bumper, with fog lamps in the lower part.
    const mid = ev ? 0.69 : tall ? 0.695 : 0.712;
    const lower = y0 + 0.052,
      upper = ev ? 0.49 : tall ? 0.475 : sport ? 0.396 : 0.425;
    const wide = sport ? 0.062 : 0.1;
    const aperture: Spot = (u, v) => {
      // Rounded corners, leaning with the lower intake.
      const e = 1 - 0.2 * Math.abs(2 * v - 1) ** 5;
      return [
        mid +
          wide * u * e * (1 - 0.18 * v) +
          (sport ? 0.05 : 0.022) * (0.5 - v),
        lower + (upper - lower) * (0.5 + (v - 0.5) * (1 - 0.07 * u ** 6)),
      ];
    };
    if (city) {
      disc(cladding, d, 0.66, 0.341, 0.094, 0.069, 0, 1, base);
      disc(metal, d, 0.66, 0.341, 0.06, 0.045, 0.86, 1, base + step, 0.6);
      disc(fog, d, 0.66, 0.341, 0.06, 0.045, 0, 0.87, base + step, 0.7);
    } else {
      const us = steps(-1, 1, lite ? 6 : 12);
      layer(cladding, d, us, steps(0, 1, lite ? 5 : 8), aperture, base);
      const slat = (
        m: T.Material,
        a: number,
        b: number,
        v: number,
        h: number,
      ) =>
        layer(
          m,
          d,
          steps(a, b, lite ? 6 : 12),
          [v, v + h],
          aperture,
          base + step,
        );
      if (ev) {
        slat(day, -0.78, 0.74, 0.72, 0.13);
        slat(dark, -0.88, 0.86, 0.47, 0.05);
      }
      if (sport)
        for (const v of [0.26, 0.5, 0.74]) slat(dark, -0.9, 0.9, v, 0.07);
      else if (!ev)
        for (const v of [0.55, 0.75]) slat(dark, -0.88, 0.88, v, 0.05);
      if (!sport && !ev) {
        const [x, y] = aperture(-0.05, 0.27);
        disc(metal, d, x, y, 0.058, 0.03, 0.84, 1, base + step, 0.6);
        disc(fog, d, x, y, 0.058, 0.03, 0, 0.85, base + step, 0.7);
      } else slat(fog, -0.6, 0.62, sport ? 0.08 : 0.22, 0.11);
      if (tall) slat(metal, -0.93, 0.93, 0.02, 0.06);
    }
  }
}
