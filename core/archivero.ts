import upper from "./archivero-alto.json";
import survey from "./archivero.json";
import { at, frame } from "./light-frame.ts";
import { profesorRing as centre } from "./profesor-ring.ts";
import { albahacaSlab, rampSupport } from "./albahaca-norte.ts";
import type { Point } from "./network.ts";
import type { Mark } from "./markings.ts";
import type { Patch } from "./surface.ts";
import { indexPaint } from "./markings.ts";

type Pair = [number, number];
const { yaw, origins } = survey;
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
export const upperU = -180.21;
function pair(
  {
    nodes,
    origins,
    flights,
  }: Pick<typeof survey, "nodes" | "origins" | "flights"> | typeof upper,
  station: number,
  half: number,
) {
  return flights[0].entries.map(({ stripes, bar, spans }, i) => {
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
      axis: at(station, mid, archAxis),
      station,
      u: 0,
      mid,
      half,
      setback: -bar[0],
      direction,
      marks,
      bars,
    };
  });
}
export const archWalks = pair(survey, archU, 5.3);
export const highWalks = pair(upper, upperU, 5.21);
export const archCrossings = [...archWalks, ...highWalks];
export const archWalk = (id?: number) =>
  archCrossings.find((w) => w.node === id);
export const [archIn, archOut] = archWalks;
export const archMedian = (archIn.mid + archOut.mid) / 2;
const roadAt = (u: number, q: number) =>
  (u < -90 ? highWalks : archWalks)[q > archMedian ? 0 : 1];
const stripes = indexPaint(archCrossings.flatMap((w) => w.marks));
export function archLevel(p: Point) {
  const { u, q } = frame(p, archAxis);
  const road = roadAt(u, q);
  const d = Math.abs(q - road.mid) - road.half;
  if (d >= 0) return albahacaSlab(u - road.station, Math.min(d, 2));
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
  const road = roadAt(u, q);
  rampSupport(
    u - road.station,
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
export const archPaint: Mark[] = archCrossings.flatMap((w) => [
  ...w.marks,
  ...w.bars,
]);
const line = (x: number, z: number, u: number, v: number, width = 0.132) =>
  archPaint.push({ a: archPoint(x, z), b: archPoint(u, v), width });
for (const [a, b, q] of upper.flights[0].dashes.flat()) line(a, q, b, q, 0.137);
// Keep the short gaps beside parked vehicles and leave the mouth of
// the side street open. Arrows are interpretations of the upper approach.
for (const [a, b] of [
  [-167, -145.9],
  [-140.3, -122.1],
  [-115.7, -95.6],
  [-89.1, -67.5],
])
  line(a, 3.54, b, 3.48, 0.104);
line(-176.1, -19.57, -160, -19.61);
line(-176.1, -22.94, -160, -23.01);
for (const q of [-24.68, -21.32, -17.94]) {
  line(-184.13, q, -187.27, q, 0.21);
  for (const sign of [-1, 1]) {
    line(-185.94, q + 0.52 * sign, -187.27, q, 0.17);
    line(-186.41, q + 0.17 * sign, -187.22, q, 0.177);
  }
}
for (const u of [-151.8, -150.91])
  for (const sign of [-1, 1])
    line(u - 0.3, 1.67 + 1.12 * sign, u + 0.31, 1.67, 0.147);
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
  ...upper.trees,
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
// The long side strips coincide with the dark runs in the latest
// flight. Keep a gap beside each 35 stop and the Albahaca junction.
for (const [i, spans] of upper.flights[0].beds.entries()) {
  const side = i ? -1 : 1,
    q = i ? -28.03 : 7.44;
  for (const [start, end] of spans)
    archVerge.push({
      start,
      end,
      q,
      side,
      outer: i ? -31.16 : 10.46,
      inner: q + side * 0.85,
      lip: i ? -31.04 : 10.34,
    });
}
// Position the pole at the kerb, preserving the OSM station along
// the road. Both original points fall in the outer lane.
export function archPole(p: Point, ref: number) {
  if (ref !== 597 && ref !== 606) return;
  const { u } = frame(p, archAxis);
  return {
    ...at(u, ref === 597 ? -27.1 : 6.95, archAxis),
    yaw: yaw + (ref === 597 ? Math.PI : 0),
  };
}
export const archCars = [
  ...[
    -171.3, -165.83, -155.2, -149.3, -143.6, -137.95, -126.8, -121.4, -115.95,
    -110.1, -104.5, -93.3, -87.5, -81.9,
  ].map((u, i) => [
    u,
    4.87 + 0.09 * Math.sin(i * 1.13),
    [4, 0, 2, 6, 9, 1, 7][i % 7],
  ]),
  [-19.96, 4.84, 0],
  [-14.48, 4.87, 4],
].map(([u, q, index]) => ({ ...at(u, q, archAxis), index }));
