import type { Point } from "./network.ts";
import plan from "./lazaro.json";

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b));
const smooth = (t: number) => t * t * (3 - 2 * t);
export const centre = { x: plan.x, z: plan.z, yaw: (Math.PI * 2) / 3 };
export const island = plan.radius,
  divider = 9.55,
  outer = 14.15;
const x = Math.cos(centre.yaw),
  z = Math.sin(centre.yaw);
export const uv = (u: number, v: number) => ({
  x: centre.x + x * v - z * u,
  z: centre.z + z * v + x * u,
  yaw: centre.yaw,
});
const axes = (p: Point) => ({
  right: x * (p.z - centre.z) - z * (p.x - centre.x),
  along: x * (p.x - centre.x) + z * (p.z - centre.z),
});
export const ringWay = 158805040;
const arms = new Set([
  ringWay,
  756782663,
  40890551,
  40890543,
  40890552,
  71234082,
  71234083,
]);
export const inJunction = (id: number, p: Point, limit = 39) =>
  arms.has(id) && Math.hypot(p.x - centre.x, p.z - centre.z) < limit;

// Signed distance in the local road frame. Bring the flares back to the
// imported widths at the four joins. Cross-hatched areas are paint, not kerbs.
export function verge(u: number, v: number) {
  const us = Math.abs(u),
    vs = Math.abs(v);
  const taper = smooth(clamp((vs - 35) / 7, 0, 1));
  const north = v < 0;
  const axial =
    Math.abs(u - (north ? -0.48 : 0.35)) -
    3.12 -
    (1 - taper) * ((north ? 1.95 : 2.08) + clamp((27 - vs) * 0.26, 0, 3.8));
  const west = u >= 0;
  const k = smooth(clamp((us - 33) / 9, 0, 1));
  const outlet = west ? -8.3 - 0.061 * (us - 27.2) : 8.74 + 0.063 * (us - 30.7);
  const inlet = west
    ? 3.93 - 0.059 * (us - 28.8)
    : -3.85 + 0.062 * (us - 31.52);
  const blend = clamp((25 - us) / 11, 0, 1);
  const lateral = Math.min(
    Math.abs(v - outlet - (west ? -0.96 : 0.37) * (1 - k)) -
      (west ? 3.12 : 1.56) -
      (1 - k) * (west ? 1.13 : 2.81) -
      blend * 1.1,
    Math.abs(v - inlet - (west ? 1.91 : -0.22) * (1 - k)) -
      (west ? 3.12 : 1.56) -
      (1 - k) * (west ? 0.64 : 3.32) -
      blend * 1.8,
  );
  const join = (a: number, b: number, q: number) =>
    Math.min(a, b) - 0.25 * q * clamp(1 - Math.abs(a - b) / q, 0, 1) ** 2;
  return join(join(axial, lateral, 5), Math.hypot(u, v) - outer, 4);
}
export function localPavement(id: number, p: Point) {
  if (!inJunction(id, p, 43)) return false;
  const { right, along } = axes(p);
  return Math.hypot(right, along) >= island && verge(right, along) < 0.25;
}

type Pair = [number, number];
export type Mark = { a: Pair; b: Pair; width: number };
export const markings: Mark[] = [];
function line(a: Pair, b: Pair, width: number) {
  markings.push({ a, b, width });
}
for (const { side, station, first, last } of plan.crossings) {
  const lateral = side === "W" || side === "E";
  for (let w = first; w <= last + 0.01; w++)
    line(
      lateral ? [station - 1.86, w] : [w, station - 1.86],
      lateral ? [station + 1.86, w] : [w, station + 1.86],
      0.51,
    );
}
const hatch = (tip: Pair, left: Pair, right: Pair) => {
  const edge = (p: Pair, t: number): Pair => [
    tip[0] + (p[0] - tip[0]) * t,
    tip[1] + (p[1] - tip[1]) * t,
  ];
  line(tip, left, 0.18);
  line(tip, right, 0.18);
  line(left, right, 0.18);
  for (let j = 1; j < 10; j++)
    line(edge(left, j / 10), edge(right, j / 10), 0.35);
};
hatch([0, -28.5], [-3.4, -14.1], [4.1, -13.2]);
hatch([0.3, 29.4], [-2.3, 13.6], [2.9, 13.8]);
hatch([24, 2.5], [14.1, 1.22], [13.2, 4.36]);
hatch([23.5, -5.55], [14.4, -4.9], [13.6, -7.3]);
line([0, -28.5], [-0.2, -31.2], 0.14);
line([-5.3, -29.3], [0, -29.3], 0.38);
line([0.3, 29.4], [5.3, 29.4], 0.38);
line([0.3, 29.4], [0.3, 31.7], 0.14);
line([24, -13], [24, -5.6], 0.39);
line([31.4, 2.1], [31.4, 8.9], 0.39);
line([-26.5, 4.7], [-26.5, 13], 0.39);
line([-34.4, -8.6], [-34.4, 0.7], 0.39);
for (const sign of [-1, 1]) {
  line([-0.29, sign * 36], [0, sign * 38], 0.13);
}
line([18, -9.6], [22.6, -9.6], 0.13);
line([22.8, 5.75], [25.4, 5.75], 0.13);
// Estimated pavement yield markings, never a source of exam penalties.
const giveWay = (centre: Pair, yaw: number, span: number) => {
  const f = (x: number, y: number): Pair => [
    centre[0] + x * Math.cos(yaw) - y * Math.sin(yaw),
    centre[1] + y * Math.cos(yaw) + x * Math.sin(yaw),
  ];
  for (let d = -span / 2; d < span / 2 - 0.2; d += 0.86)
    line(f(d, 0), f(d + 0.49, 0), 0.26);
  yaw -= 0.64;
  const tip = f(0, -6.8),
    left = f(-0.72, -3.3),
    right = f(0.72, -3.3);
  line(tip, left, 0.16);
  line(tip, right, 0.16);
  line(left, right, 0.28);
};
export const yieldLine = { u: 6.18, v: -12.49, angle: 0.38 };
giveWay([yieldLine.u, yieldLine.v], yieldLine.angle, 4.25);
giveWay([-4.65, 13.18], Math.PI + 0.35, 4.5);
giveWay([12.7, 6.3], Math.PI / 2 + 0.42, 5.6);
giveWay([-13.25, -4.55], -Math.PI / 2 + 0.32, 6.7);

// Index the painted rectangles once. The same outlines feed the map,
// the 3D mesh and the four contact patches on a wet or dry road.
const cells = new Map<number, ((u: number, v: number) => boolean)[]>();
function cell(x: number) {
  return Math.floor(x / 4);
}
for (const {
  a: [u, v],
  b: [U, V],
  width,
} of markings) {
  const x = U - u,
    z = V - v,
    l2 = x * x + z * z;
  const contains = (i: number, j: number) => {
    const t = (i - u) * x + (j - v) * z;
    return (
      t >= 0 &&
      t <= l2 &&
      ((i - u) * z - (j - v) * x) ** 2 <= 0.25 * width * width * l2
    );
  };
  for (
    let i = cell(Math.min(u, U) - width);
    i <= cell(Math.max(u, U) + width);
    i++
  )
    for (
      let j = cell(Math.min(v, V) - width);
      j <= cell(Math.max(v, V) + width);
      j++
    ) {
      const k = i * 64 + j;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(contains);
    }
}
export function localPaint(p: Point) {
  const { right: u, along: v } = axes(p);
  const r = Math.hypot(u, v);
  if (r >= island + 0.06 && r <= island + 0.19) return true;
  if (
    r >= divider &&
    r <= divider + 0.14 &&
    ((Math.atan2(u, -v) * 60) / Math.PI + 120) % 15 < 5
  )
    return true;
  return cells.get(cell(u) * 64 + cell(v))?.some((mark) => mark(u, v)) ?? false;
}
