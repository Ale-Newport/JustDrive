import { blend, ease } from "./profile.ts";
import flights from "./valeriano.json";
import border from "./valeriano-border.json";
import type { Mark } from "./markings.ts";
import type { Point } from "./network.ts";

// Registration of the 2021 flight used for the adjoining hatch.
export const valeriano = flights[1];
export const ringWays = new Set([31545110, 1325863149, 1325863150, 1325863151]);
export const ringArms = new Set([
  158806405, 158806408, 31545092, 31545102, 40890543, 40890552, 158857616,
  820950676,
]);
export const kerb = 19.84;
export const outer = valeriano.edge + 0.48;
export const laneRadius = valeriano.middle + 2.18;
export const radius = (p: Point) =>
  Math.hypot(p.x - valeriano.x, p.z - valeriano.z);
export function ringPoint(angle: number, r: number) {
  return {
    x: valeriano.x + r * Math.cos(angle),
    z: valeriano.z + r * Math.sin(angle),
    yaw: angle - Math.PI / 2,
  };
}
export function ringLane(a: Point, b: Point, t: number) {
  const theta = (p: Point) => Math.atan2(p.z - valeriano.z, p.x - valeriano.x);
  const start = theta(a),
    span = theta(b) - start;
  return ringPoint(
    start + t * Math.atan2(Math.sin(span), Math.cos(span)),
    laneRadius,
  );
}
export const sectors = 192;
export const ringKerb = Array.from({ length: sectors }, (_, i) => {
  const start = ringPoint((-2 * Math.PI * i) / sectors, kerb),
    end = ringPoint((-2 * Math.PI * (i + 1)) / sectors, kerb);
  const dx = end.x - start.x,
    dz = end.z - start.z,
    length = Math.hypot(dx, dz);
  return {
    x: start.x,
    z: start.z,
    tx: dx / length,
    tz: dz / length,
    nx: -dz / length,
    nz: dx / length,
    length,
    height: 0.148,
  };
});
export const ringInk: Mark[] = [];
function arc(r: number, lo: number, hi: number, width: number) {
  const point = (angle: number): [number, number] => [
    r * Math.cos(angle),
    r * Math.sin(angle),
  ];
  const n = Math.ceil(((hi - lo) * r) / 0.7);
  for (let i = 0; i < n; i++) {
    // Overlap the chord ends by 5 mm. The stencil and contact union
    // treat shared corners as a single layer of paint.
    const a = lo + (i * (hi - lo)) / n;
    ringInk.push({
      a: point(a - 0.0025 / r),
      b: point(a + (hi - lo) / n + 0.0025 / r),
      width,
    });
  }
}
arc(valeriano.inner, 0, Math.PI * 2, 0.19);
export const dividers = valeriano.dashes.map((dash, i) => {
  const early = flights[0].dashes[i]!;
  const late = dash ?? early;
  const angle =
    0.5 * (early[0] / flights[0].middle + late[0] / valeriano.middle);
  // Reject lengths shortened by a car or joined to the edge of a shadow.
  const sizes = [early[1], late[1]].filter((x) => x > 1.55 && x < 2.55);
  const length = sizes.length
    ? sizes.reduce((a, b) => a + b) / sizes.length
    : 2;
  const half = length / (2 * valeriano.middle);
  arc(valeriano.middle, angle - half, angle + half, 0.143);
  return { angle, length };
});

// Keep only the outer line fragments supported by two or more flights.
// The images cannot resolve the width. Use the inner stripe's width.
export const marginArcs = border.flatMap(({ runs }) => runs);
for (const { radius: r, start, end } of marginArcs)
  arc(r, (start * Math.PI) / 180, (end * Math.PI) / 180, 0.19);

// Sample the same terrain as the approaches, once per loaded network.
// Smooth around the closed loop. A periodic cubic B-spline keeps both
// slope and curvature continuous through the angular seam.
type Surface = (x: number, z: number) => number;
const profiles = new WeakMap<object, number[][]>();
function profile(key: object, surface: Surface) {
  const heights = profiles.get(key);
  if (heights) return heights;
  const n = 96;
  const levels = [valeriano.middle, 55, 63, 71].map((r, j) => {
    let h = Array.from({ length: n }, (_, i) => {
      const p = ringPoint((2 * Math.PI * i) / n, r);
      return surface.call(key, p.x, p.z);
    });
    for (let pass = 0; pass < (j === 0 ? 3 : 1); pass++)
      h = h.map(
        (x, i) =>
          (h[(i + n - 2) % n] +
            4 * h[(i + n - 1) % n] +
            6 * x +
            4 * h[(i + 1) % n] +
            h[(i + 2) % n]) /
          16,
      );
    return h;
  });
  profiles.set(key, levels);
  return levels;
}

export function ringHeight(
  key: object,
  x: number,
  z: number,
  base: number,
  surface: Surface,
) {
  const dx = x - valeriano.x,
    dz = z - valeriano.z;
  const r = Math.hypot(dx, dz);
  if (r >= 71 || r <= 9) return base;
  const levels = profile(key, surface);
  const n = levels[0].length;
  const a = n * (1 + Math.atan2(dz, dx) / (2 * Math.PI));
  const i = Math.floor(a),
    t = a - i,
    s = 1 - t;
  const sample = (values: number[]) =>
    (s ** 3 * values[(i - 1) % n] +
      (4 - 6 * t * t + 3 * t ** 3) * values[i % n] +
      (4 - 6 * s * s + 3 * s ** 3) * values[(i + 1) % n] +
      t ** 3 * values[(i + 2) % n]) /
    6;
  const level = sample(levels[0]) - 0.013 * (r - valeriano.middle);
  if (r <= 31) return blend(base, level, ease(r, 9, 19.5));
  // Preserve the independently surveyed northern profile. On the other
  // approaches, a 32 m vertical curve meets the filtered slope at r=63.
  // A short fade from flat to raw terrain compressed the full difference
  // into the crossing and exaggerated the grade there.
  const north = blend(base, level, ease(r, 48, 31));
  const weight = ease(dz / r, -0.84, -0.58) * ease(r, 71, 55);
  if (!weight) return north;
  const slope = (sample(levels[3]) - sample(levels[1])) / 16;
  const end = sample(levels[2]);
  const k = (r - 31) / 32;
  const formation =
    r > 63
      ? end + slope * (r - 63)
      : blend(level + 0.013 * (r - 31), end, k * k * (3 - 2 * k)) +
        32 * k * (k - 1) * (0.013 * (1 - k) + slope * k);
  return blend(north, formation, weight);
}
