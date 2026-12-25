import * as T from "three";
import { coachSkin } from "./coach-skin.ts";
import { steps, type Sheets } from "./coachwork.ts";

type Strip = (
  m: T.Material,
  a: number[],
  b: number[],
  c: number[],
  d: number[],
) => void;

// Tailgate and rear quarters share a single transverse profile. The last
// stations turn forward along the wing. Local forward is negative Z.
const contour = [
  [0, 2.143],
  [0.27, 2.142],
  [0.51, 2.138],
  [0.63, 2.133],
  [0.71, 2.124],
  [0.772, 2.108],
  [0.824, 2.078],
  [0.858, 2.035],
  [0.885, 1.976],
  [0.901, 1.901],
  [0.913, 1.81],
  [0.923, 1.705],
];
const full = contour.length - 1;
const run = [0];
for (let i = 1; i <= full; i++)
  run.push(
    run[i - 1] +
      Math.hypot(
        contour[i][0] - contour[i - 1][0],
        contour[i][1] - contour[i - 1][1],
      ),
  );
export function tailgate(
  index: number,
  wagon: boolean,
  saloon: boolean,
  sheets: Sheets,
  paint: T.Material,
  black: T.Material,
  rim: T.Material,
  red: T.Material,
  reverse: T.Material,
  indicators: T.Material[],
  strip: Strip,
) {
  const tint = new T.MeshStandardMaterial({
    color: 0x660715,
    roughness: 0.2,
    metalness: 0.27,
  });
  tint.name = "reflector";
  // Dedicated lower brake guides stay dark with just the side lights.
  // Their visible area increases on braking even in a clipped LDR pass.
  const auxiliary = tint.clone();
  auxiliary.name = "brakeGuide";
  auxiliary.emissive.setHex(0xff1006);
  auxiliary.emissiveIntensity = 0;
  const van = index === 10,
    electric = index === 8 || index === 9;
  const start = van
    ? 3.2
    : wagon
      ? 2.36
      : saloon
        ? 1.18
        : electric
          ? 0.81
          : 1.55;
  // Distance from the middle of the tailgate along the outline.
  const ring = (t: number) => {
    const i = Math.min(Math.floor(t), full - 1);
    return run[i] + (run[i + 1] - run[i]) * (t - i);
  };
  const coach = coachSkin(index);
  const skin = (t: number, h: number, bias = 0) =>
    coach.point(
      t < 0 ? -1 : 1,
      coach.length - ring(Math.abs(t)),
      h,
      bias * 0.36,
    );
  for (const [j, s] of [-1, 1].entries()) {
    const amber = indicators[j];
    function band(
      m: T.Material,
      from: number,
      to: number,
      lo: (x: number) => number,
      hi: (x: number) => number,
      bias: number,
    ) {
      let a = from;
      while (a < to) {
        const b = Math.min(to, Math.floor(a + 1.00001));
        strip(
          m,
          skin(s * a, lo(a), bias),
          skin(s * b, lo(b), bias),
          skin(s * b, hi(b), bias),
          skin(s * a, hi(a), bias),
        );
        a = b;
      }
    }
    const cut = (a: number, b: number, x: number) =>
      T.MathUtils.smoothstep(x, a, b);
    const base = saloon ? 0.767 : wagon ? 0.719 : 0.745;
    const height = van ? 0.204 : wagon ? 0.16 : saloon ? 0.108 : 0.134;
    const bottom = (x: number) =>
      base +
      0.041 * (1 - cut(start, start + 0.75, x)) -
      0.034 * cut(2.4, 4.7, x) +
      0.117 * cut(6.6, 11, x);
    const top = (x: number) =>
      base +
      height -
      0.027 * (1 - cut(start, start + 0.8, x)) +
      0.023 * cut(3, 6.6, x) -
      0.018 * cut(7, 11, x);
    const path = (x: number, v: number) => bottom(x) * (1 - v) + top(x) * v;
    const lens = (
      m: T.Material,
      a: number,
      b: number,
      l: number,
      h: number,
      z: number,
    ) =>
      band(
        m,
        a,
        b,
        (x) => path(x, l),
        (x) => path(x, h),
        z,
      );
    const end = van ? 8.72 : saloon ? 10.24 : 9.83;
    // Gasket, smoked lens, light guides and segmented amber repeater.
    // The tall van lamp also bends over the shoulder in elevation.
    // Subdivide both skins so the metal cannot poke through its lens.
    const slices = van ? 5 : 3;
    for (let i = 0; i < slices; i++) {
      lens(
        black,
        start,
        end,
        -0.05 + (1.11 * i) / slices,
        -0.05 + (1.11 * (i + 1)) / slices,
        0.013,
      );
      lens(
        tint,
        start + 0.075,
        end - 0.14,
        0.027 + (0.958 * i) / slices,
        0.027 + (0.958 * (i + 1)) / slices,
        0.017,
      );
    }
    const guide = (x: number) => 0.81 - 0.37 * cut(end - 2.6, end - 0.18, x);
    band(
      red,
      start + 0.15,
      end - 0.21,
      (x) => path(x, guide(x) - 0.073),
      (x) => path(x, guide(x) + 0.072),
      0.026,
    );
    const elbow = van ? 5.95 : 4.7;
    lens(auxiliary, start + 0.27, elbow, 0.104, 0.26, 0.026);
    band(
      auxiliary,
      elbow,
      elbow + 0.95,
      (x) => path(x, 0.104 + (x - elbow) * 0.56),
      (x) => path(x, 0.26 + (x - elbow) * 0.56),
      0.028,
    );
    lens(
      reverse,
      start + 0.23,
      start + (van ? 1.25 : 0.81),
      0.346,
      0.618,
      0.03,
    );
    // One slim amber guide under the brake light.
    const signalStart = van ? 4.8 : saloon ? 2.45 : 3.26;
    lens(amber, signalStart, 7.71, 0.41, 0.53, 0.023);
    if (electric) {
      band(
        black,
        0,
        start,
        () => 0.79,
        () => 0.862,
        0.015,
      );
      band(
        red,
        0,
        start + 0.24,
        () => 0.831,
        () => 0.848,
        0.027,
      );
    }
    // Outline the movable hatch and the turned lower edge. The seam
    // breaks the lens at the same station as the metal above and below.
    const seam = van ? 4.62 : wagon ? 3.39 : 2.91;
    const shut = (path: [number, number][]) =>
      sheets.seam(
        paint,
        path.map(([t, y]) => {
          const d = coach.length - ring(t);
          return { p: coach.point(s, d, y), n: coach.normal(s, d, y) };
        }),
      );
    const crown = coach.top(coach.length - ring(seam)) - 0.001;
    shut([
      [seam, crown],
      [seam, crown - 0.012],
      [seam, crown - 0.03],
      [seam, crown - 0.05],
      [seam, Math.min(crown - 0.055, top(seam))],
    ]);
    // The lamp is split along the same line.
    const split = steps(0, 1, 5).map((q) => path(seam, -0.05 + 1.11 * q));
    split
      .slice(1)
      .forEach((y, i) =>
        strip(
          black,
          skin(s * (seam - 0.03), split[i], 0.03),
          skin(s * (seam + 0.03), split[i], 0.03),
          skin(s * (seam + 0.03), y, 0.03),
          skin(s * (seam - 0.03), y, 0.03),
        ),
      );
    const foot = bottom(seam);
    shut([
      [seam, foot],
      [seam, foot - 0.03],
      [seam - 0.06, foot - 0.07],
      [seam - 0.23, 0.6],
      [seam - 0.42, 0.55],
      [seam - 0.52, 0.52],
      [seam - 0.6, 0.485],
      [seam - 0.72, 0.43],
      [seam - 0.79, 0.409],
      [seam - 1.1, 0.404],
      [1.1, 0.404],
      [0, 0.404],
    ]);
    band(
      black,
      0,
      1.15,
      () => 0.571,
      () => 0.593,
      0.023,
    );
    band(
      rim,
      0,
      1.15,
      () => 0.593,
      () => 0.601,
      0.023,
    );
    // Lower red reflectors are passive even with the brakes applied.
    band(
      black,
      2.25,
      4.72,
      (x) => 0.318 + 0.012 * (x - 2),
      (x) => 0.354 + 0.008 * (x - 2),
      0.036,
    );
    band(
      tint,
      2.34,
      4.57,
      (x) => 0.325 + 0.011 * (x - 2),
      (x) => 0.348 + 0.008 * (x - 2),
      0.041,
    );
  }
}
