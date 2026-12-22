import { indexPaint, forty, type Mark } from "./markings.ts";
import { coverage, pavingArea } from "./paint-area.ts";
import type { Patch } from "./surface.ts";
import plan from "./matias.json";
import type { Point, Pose, Network } from "./network.ts";

const [x, z] = plan.start,
  dx = plan.end[0] - x,
  dz = plan.end[1] - z;
export const length = Math.hypot(dx, dz),
  cx = dx / length,
  cz = dz / length;
export const matias: Pose = { x, z, yaw: Math.atan2(dz, dx) };
export const arenaWay = plan.way,
  arenaCrossings = plan.markings.crossings;
const middle = arenaCrossings[1];
export const zebra = {
    node: middle.node,
    lo: middle.u + middle.lo,
    hi: middle.u + middle.hi,
    centres: middle.stripes.map(([q]) => q),
  },
  crossingU = (zebra.lo + zebra.hi) / 2;
export const pathWidth = plan.width;
export const atCourt = (u: number, q: number) => ({
  x: x + u * cx - q * cz,
  z: z + u * cz + q * cx,
});
export const coordinates = (p: Point) => ({
  u: (p.x - x) * cx + (p.z - z) * cz,
  q: (p.z - z) * cx - (p.x - x) * cz,
});
export function arenaSite(net: Network) {
  for (const i of net.near(x, z, 12)) {
    const w = net.way(i);
    if (
      w[0] !== plan.way ||
      w[8] ||
      net.controls.get(net.to(i))?.[1] !== zebra.node
    )
      continue;
    const { a, b } = net.segment(i);
    if (
      Math.hypot(a.x - x, a.z - z) < 0.1 &&
      Math.hypot(b.x - plan.end[0], b.z - plan.end[1]) < 0.1
    )
      return { edge: i, t: 264 / length };
  }
}
// Cubic interpolation with a centred tangent at each measured station.
// Both bicycle wheels and the track mesh follow the same curve.
const knots = plan.track;
const slope = knots.map((_, j) => {
  const a = knots[Math.max(0, j - 1)],
    b = knots[Math.min(knots.length - 1, j + 1)];
  return (b[1] - a[1]) / (b[0] - a[0]);
});
export function cycleAxis(u: number) {
  let i = 0;
  while (i < knots.length - 2 && knots[i + 1][0] < u) i++;
  const [a, p] = knots[i],
    [b, r] = knots[i + 1];
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  if (t === 1) return r;
  return (
    p +
    (r - p) * t * t * (3 - 2 * t) +
    (b - a) * t * (1 - t) * ((1 - t) * slope[i] - t * slope[i + 1])
  );
}
export function cycleLine(u: number, dir: number) {
  const q = cycleAxis(u) + dir * pathWidth * 0.25;
  const tangent = Math.atan((cycleAxis(u + 0.25) - cycleAxis(u - 0.25)) * 2);
  return {
    ...atCourt(u, q),
    yaw: matias.yaw + tangent + (dir < 0 ? Math.PI : 0),
  };
}
const clamp = (x: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, x));
function blend(u: number, a: number, b: number) {
  const t = clamp((u - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
const { pivots } = plan.markings;
export const arenaStart =
    pivots[0][0] + 63 * Math.cos(Math.atan(pivots[0][1] / pivots[0][0])),
  arenaEnd = pivots.at(-1)![0];
export function axis(u: number) {
  for (let i = 1; i < pivots.length; i++) {
    const [a, l] = pivots[i - 1],
      [b, h] = pivots[i];
    if (u <= b) return l + ((h - l) * (u - a)) / (b - a);
  }
  return pivots.at(-1)![1];
}
// Taper to the adjoining 6.24 m road at each end.
const apron = (u: number) =>
  blend(u, arenaStart, -3) * (1 - blend(u, 566, arenaEnd));
export const curb = (u: number) =>
  axis(u) +
  3.12 +
  apron(u) *
    (0.26 +
      0.42 * blend(u, 211, 242) +
      2.96 * blend(u, 277, 282) * (1 - blend(u, 284, 305)) -
      0.24 * blend(u, 392, 470));
export const westCurb = (u: number) =>
  axis(u) -
  3.12 -
  apron(u) * (0.05 + 0.3 * (1 - blend(u, 3, 14) + blend(u, 533, 558)));

type Crossing = (typeof arenaCrossings)[number];
export function crossOffset(
  s: Crossing,
  t: number,
  q: number,
): [number, number] {
  const c = Math.cos(s.turn),
    d = Math.sin(s.turn);
  return [s.u + t * c - q * d, s.q + t * d + q * c];
}
export function courtPoint(s: Crossing, t: number, q: number) {
  return atCourt(...crossOffset(s, t, q));
}
export function kerbHeight(u: number) {
  let gap = Infinity;
  for (const s of arenaCrossings) {
    // At the bend the crossing is skewed relative to the main baseline.
    // Keep the entire walk, including the path, in the dropped section.
    const extra = Math.abs(Math.sin(s.turn));
    gap = Math.min(
      gap,
      Math.max(s.u + s.lo - 4 * extra - u, u - s.u - s.hi - 9 * extra),
    );
  }
  return 0.028 + 0.106 * blend(gap, 0.18, 1.63);
}

export const arenaStrokes: Mark[] = [];
for (const s of arenaCrossings) {
  for (const [q, width] of s.stripes)
    arenaStrokes.push({
      a: crossOffset(s, s.lo, q),
      b: crossOffset(s, s.hi, q),
      width,
    });
  for (const [t, side, width] of s.stops ?? [])
    arenaStrokes.push({
      a: crossOffset(s, t, 0.13 * side),
      b: crossOffset(s, t, 3.15 * side),
      width,
    });
}
function longitudinal(a: number, b: number, q: number, width: number) {
  arenaStrokes.push({ a: [a, axis(a) + q], b: [b, axis(b) + q], width });
}
for (let u = 3.5; u < 305.45; u += 6)
  longitudinal(u, Math.min(u + 6, 305.45), -0.05, 0.12);
for (const [u, l, q] of plan.markings.dashes)
  longitudinal(u - l / 2, u + l / 2, q, 0.123);
for (const [u, l] of plan.markings.access)
  longitudinal(u - l / 2, u + l / 2, 3.7, 0.22);
for (const { oval, marks } of plan.markings.signs)
  for (const [u, q] of marks) {
    const turn = Math.atan(axis(u + 0.5) - axis(u - 0.5)),
      c = Math.cos(turn) * Math.sign(q),
      s = Math.sin(turn) * Math.sign(q);
    const local = (x: number, y: number): [number, number] => [
      u - y * c - x * s,
      axis(u) + q + x * c - y * s,
    ];
    const stroke = (
      x: number,
      y: number,
      X: number,
      Y: number,
      width = 0.088,
    ) => {
      arenaStrokes.push({ a: local(x, y), b: local(X, Y), width });
    };
    if (oval) forty(stroke);
    else {
      stroke(0, 1.86, 0, -1.34, 0.16);
      for (const sign of [-1, 1]) stroke(0, -1.4, 0.48 * sign, -0.34, 0.18);
    }
  }
const painted = indexPaint(arenaStrokes),
  cover = coverage(arenaStrokes);
export function arenaPaint(p: Point) {
  const { u, q } = coordinates(p);
  return painted(u, q);
}
export function arenaArea(p: Point, yaw: number, tread: number, scale = 1) {
  const { u, q } = coordinates(p);
  return cover(u, q, yaw - matias.yaw, tread, 0, scale);
}

export function arenaRamp(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = coordinates(p);
  if (u < arenaStart || u > arenaEnd) return;
  const side = q > axis(u) ? 1 : -1,
    lip = side > 0 ? curb : westCurb;
  const tangent = Math.atan((lip(u + 0.04) - lip(u - 0.04)) / 0.08);
  const normal = side * Math.cos(tangent);
  const d = normal * (q - lip(u));
  if (d < -0.25 || d > 3) return;
  const height = (t: number, v: number) =>
    kerbHeight(t) * blend(v, -0.2, 0.09) * (1 - blend(v, 2.1, 3));
  const h = height(u, d);
  if (h > 0) {
    // Separate the varying height along the street from climbing the
    // kerb. Rotate the crossfall into the vehicle's longitudinal frame.
    const du = (height(u + 0.06, d) - height(u - 0.06, d)) / 0.12;
    const dn = (side * (height(u, d + 0.06) - height(u, d - 0.06))) / 0.12;
    const heading = yaw - matias.yaw;
    patch.rise = h;
    patch.height += h;
    patch.grade = du * Math.cos(heading) + dn * Math.sin(heading - tangent);
    patch.bank = -du * Math.sin(heading) + dn * Math.cos(heading - tangent);
  }
  const share = pavingArea(d, yaw + steer - matias.yaw - tangent, tread, scale);
  if (share > 0) patch.pavingShare = share;
  if (d > 0) patch.material = "paving";
}
