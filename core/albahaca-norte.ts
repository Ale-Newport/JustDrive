import survey from "./albahaca-norte.json";
import { profesorRing } from "./profesor-ring.ts";
import { indexPaint, type Mark } from "./markings.ts";
import { blend, ease } from "./profile.ts";
import { support, type Patch } from "./surface.ts";
import type { Point } from "./network.ts";

type Pair = [number, number];
const [x, z] = survey.origin;
const { yaw } = survey,
  c = Math.cos(yaw),
  s = Math.sin(yaw);
export const albahacaPoint = (u: number, q: number): Pair => [
  x - profesorRing.x + u * c - q * s,
  z - profesorRing.z + u * s + q * c,
];
const [X, Z] = albahacaPoint(0.24, 0.38);
export const albahacaWalk = {
  node: survey.node,
  axis: { x: X + profesorRing.x, z: Z + profesorRing.z, yaw },
  u: 0,
  half: 6.12,
};
export const albahacaFrame = (a: number, b: number) => ({
  u: (a - X) * c + (b - Z) * s,
  q: (b - Z) * c - (a - X) * s,
});
const flight = survey.flights[0];
export const albahacaStripes: Mark[] = (
  flight.stripes as [number, number, number[]][]
).map(([q, width, [a, b]]) => ({
  a: albahacaPoint(a, q),
  b: albahacaPoint(b, q),
  width,
}));
export const albahacaBars: Mark[] = flight.bars.map(([lo, hi, q, r]) => ({
  a: albahacaPoint((lo + hi) * 0.5, q),
  b: albahacaPoint((lo + hi) * 0.5, r),
  width: hi - lo,
}));
export const albahacaSetback = (edge: number) =>
  edge > 0 ? -flight.bars[0][0] : flight.bars[1][1];
export const albahacaBands: Mark[] = flight.bands.map(
  ([u, q, v, r, width]) => ({
    a: albahacaPoint(u, q),
    b: albahacaPoint(v, r),
    width,
  }),
);
const stripes = indexPaint(albahacaStripes);
// The slopes and tile heights are estimates. One continuous surface
// serves both kerb returns, wheel contacts and the two foot trajectories.
export function albahacaSlab(u: number, d: number) {
  const normal = d <= 0.193 ? 0.148 : 0.132 + 0.006 * d;
  const ramp = ease(Math.abs(u), 3.12, 2.1) * ease(d, 1.67, 0);
  return blend(normal, 0.019 + 0.077 * d, ramp);
}
export function albahacaLevel(p: Point) {
  const x = p.x - profesorRing.x,
    z = p.z - profesorRing.z;
  const { u, q } = albahacaFrame(x, z);
  const d = Math.abs(q) - albahacaWalk.half;
  if (d >= 0) return albahacaSlab(u, d);
  return d > -0.065 || stripes(x, z) ? 0.018 : 0.002;
}
export function albahacaSupport(
  p: Point,
  heading: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  const { u, q } = albahacaFrame(p.x - profesorRing.x, p.z - profesorRing.z);
  rampSupport(
    u,
    q,
    albahacaWalk.half,
    heading - yaw,
    patch,
    tread,
    steer,
    scale,
  );
}
// Archivero and Albahaca share the same estimated dropped kerb profile.
export function rampSupport(
  u: number,
  q: number,
  half: number,
  heading: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  const depth = Math.abs(q) - half;
  if (Math.abs(u) > 3.42 || depth < -0.425 || depth > 2.84) return;
  const side = Math.sign(q);
  const weight = (t: number, d: number) =>
    ease(Math.abs(t), 3.18, 2.1) * ease(d, 2.6, 1.67);
  const rise = (t: number, l: number) => {
    const d = side * l - half;
    return (
      albahacaSlab(t, Math.max(0, d)) * ease(d, -0.185, 0.185) * weight(t, d)
    );
  };
  support(
    u,
    q,
    heading,
    patch,
    tread,
    steer,
    scale,
    () => half,
    rise,
    weight(u, depth),
    side,
  );
}
