import survey from "./archivero.json";
import { at, frame } from "./light-frame.ts";
import { profesorRing as centre } from "./profesor-ring.ts";
import { albahacaSlab, rampSupport } from "./albahaca-norte.ts";
import type { Point } from "./network.ts";
import type { Mark } from "./markings.ts";
import type { Patch } from "./surface.ts";
import { indexPaint } from "./markings.ts";

type Pair = [number, number];
const { yaw, origins, nodes } = survey;
export const archAxis = { x: origins[0][0], z: origins[0][1], yaw };
const c = Math.cos(yaw),
  s = Math.sin(yaw);
const X = archAxis.x - centre.x,
  Z = archAxis.z - centre.z;
export function archPoint(u: number, q: number): Pair {
  return [X + c * u - s * q, Z + s * u + c * q];
}
export const archFrame = (x: number, z: number) => ({
  u: (x - X) * c + (z - Z) * s,
  q: (z - Z) * c - (x - X) * s,
});

// Keep the two node positions and signed frames for paint and stopping.
// Use a single through axis for the walking route, including the refuge.
const current = survey.flights[0];
export const archU = -0.14;
export const archWalks = current.entries.map(({ stripes, bar, spans }, i) => {
  const [x, z] = origins[i],
    direction = i ? -1 : 1;
  const base = frame({ x, z }, archAxis);
  const mid = base.q + (direction * (stripes[0]!.q + stripes.at(-1)!.q)) / 2;
  const atNode = (u: number, q: number) =>
    archPoint(base.u + direction * u, base.q + direction * q);
  const marks: Mark[] = stripes.flatMap((row) =>
    row!.parts.map(([a, b]) => ({
      a: atNode(a, row!.q),
      b: atNode(b, row!.q),
      width: row!.width,
    })),
  );
  const stop = (bar[0] + bar[1]) / 2;
  const bars: Mark[] = spans.map(([a, b]) => ({
    a: atNode(stop, a),
    b: atNode(stop, b),
    width: bar[1] - bar[0],
  }));
  return {
    node: nodes[i],
    axis: at(archU, mid, archAxis),
    u: 0,
    mid,
    half: 5.3,
    setback: -bar[0],
    direction,
    marks,
    bars,
  };
});
export const archWalk = (id?: number) => archWalks.find((w) => w.node === id);
export const [archIn, archOut] = archWalks;
export const archMedian = (archIn.mid + archOut.mid) / 2;
const stripes = indexPaint(archWalks.flatMap((w) => w.marks));
export function archLevel(p: Point) {
  const { u, q } = frame(p, archAxis);
  const road = q > archMedian ? archIn : archOut;
  const d = Math.abs(q - road.mid) - road.half;
  if (d >= 0) return albahacaSlab(u - archU, Math.min(d, 2));
  return d > -0.065 || stripes(p.x - centre.x, p.z - centre.z) ? 0.018 : 0.002;
}
export function archSupport(
  p: Point,
  heading: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  const { u, q } = frame(p, archAxis);
  const road = q > archMedian ? archIn : archOut;
  rampSupport(
    u - archU,
    q - road.mid,
    road.half,
    heading - yaw,
    patch,
    tread,
    steer,
    scale,
  );
}

// The arrows, dashes, chevrons and oval are interpretations of the
// latest crop. The digits cannot be resolved with enough confidence.
export const archPaint: Mark[] = archWalks.flatMap((w) => [
  ...w.marks,
  ...w.bars,
]);
const line = (x: number, z: number, u: number, v: number, width = 0.132) =>
  archPaint.push({ a: archPoint(x, z), b: archPoint(u, v), width });
for (const q of [-20, -23.4, -0.78]) {
  const neg = q < -10;
  for (let i = 0; i < 4; i++) {
    const u = -22.76 + 5.3 * i;
    line(u, q, u + 2.7, q);
  }
  if (neg) line(3.35, q, 6.16, q);
}
line(-22.8, 3.54, -7.43, 3.54, 0.114);
line(3.26, 0.94, 12.41, 1.3);
for (const q of [-18.31, -21.67, -25.03]) {
  line(-15.53, q, -19.08, q, 0.198);
  for (const sign of [-1, 1]) {
    line(-18.72, q + 0.29 * sign, -20.3, q, 0.214);
    line(-18.72, q + 0.105 * sign, -19.62, q, 0.204);
  }
}
for (const u of [-13.93, -12.99]) {
  for (const sign of [-1, 1])
    line(u + 0.27, -25.05 + 1.23 * sign, u - 0.33, -25.05, 0.136);
}
for (const [u, a, b] of current.fragments) line(u, a, u, b, 0.12);
for (let j = 0; j < 40; j++) {
  const a = (j * Math.PI) / 20,
    b = ((j + 1) * Math.PI) / 20;
  line(
    -6.39 + 1.43 * Math.cos(a),
    -25.08 + 0.96 * Math.sin(a),
    -6.39 + 1.43 * Math.cos(b),
    -25.08 + 0.96 * Math.sin(b),
    0.145,
  );
}
// PBF trunks retained in the median. Offsets and species of the
// surrounding planting beds are not part of the survey.
export const archTrees = [
  [11170773640, 45918.2, 10430.6],
  [11170773641, 45903.7, 10417.8],
  [11170773642, 45897.1, 10412],
  [11170773673, 45890.4, 10419.2],
  [11170773674, 45896.9, 10425.1],
  [11170773675, 45911.3, 10436.9],
].map(([id, x, z]) => ({ id, x, z, ...frame({ x, z }, archAxis) }));
// Model the persistent dark beds inside the two light bands. Leave
// both pedestrian landings unobstructed. Plant species are inferred.
export const archVerge = current.verges.map(({ band, shade }, i) => {
  const side = i ? -1 : 1;
  const outer = band[1 - i];
  const inner = band[i];
  const [start, end] = shade[0];
  return {
    outer,
    inner,
    side,
    start,
    end,
    q: inner - side * 0.85,
    lip: outer - side * 0.12,
  };
});
export const archCars = [
  [-19.96, 4.84, 0],
  [-14.48, 4.87, 4],
].map(([u, q, index]) => ({ ...at(u, q, archAxis), index }));
