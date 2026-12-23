import survey from "./alferez-norte.json";
import { at, frame } from "./light-frame.ts";
import type { Point, Pose } from "./network.ts";
import { blend, interpolate } from "./profile.ts";

export { survey as northSurvey };
export const northNode = survey.crossing;
export const northSite = { ...survey.site, yaw: Math.atan2(146.1, -20.7) };
export const northPoint = (u: number, q: number) => at(u, q, northSite);
export function nearNorth(p: Point) {
  return p.x > 46060 && p.x < 46106 && p.z > 10608 && p.z < 10712;
}
const entry = { x: 46087.1, z: 10607, yaw: Math.atan2(22, -4.2) };
export const northCut = 12;
export const northJoin = (q: number) => at(northCut, q, entry);
const join = frame(northJoin(0), northSite);
export const northStart = join.u,
  northEnd = 51;
const station = frame({ x: 46082.9, z: 10629 }, northSite).u;
const [ma, prior, old] = survey.flights;
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const runs = ma.zebra.flatMap((s) => (s?.full ? [s.full] : []));
const centre = mean(runs.map((r) => r[0])),
  length = mean(runs.map((r) => r[1]));
const stripes = ma.zebra.map((s, i) => {
  // Keep the two individual longitudinal profiles. The other five
  // ends are in shadow. Only the seventh band needs a historic width.
  const [q, width] = (s ?? old.zebra[i])!.band;
  const [u, l] = s?.full ?? [centre, length];
  return { q, width, lo: u - l / 2, hi: u + l / 2 };
});
export const northRow = {
  node: northNode,
  u: centre,
  stripes,
  lo: Math.min(...stripes.map((p) => p.lo)),
  hi: Math.max(...stripes.map((p) => p.hi)),
};
export const northSetback = (dir: number) =>
  (dir > 0 ? station - northRow.lo : northRow.hi - station) + 1.62;
export const northCentre = -1,
  northHalf = 3.85;
const startSlope = Math.tan(entry.yaw - northSite.yaw);
const lane = [
  [northStart, join.q, startSlope],
  [-25, northCentre, 0],
  [-19, northCentre, 0],
  [-4, 0, 0],
];
export function northPose(edge: number, t: number) {
  const e = Math.abs(edge);
  if (e !== 56414 && e !== 56415) return;
  const dir = Math.sign(edge),
    s = dir > 0 ? t : 1 - t;
  const u =
    e === 56414
      ? blend(frame(entry, northSite).u, station, s)
      : station * (1 - s);
  if (u < northStart - 1e-6) return;
  // Offset along the normal, including on the oblique cut into 56414.
  const p = northPoint(u, interpolate(lane, u));
  p.yaw += Math.atan2(
    interpolate(lane, u + 0.001) - interpolate(lane, u - 0.001),
    0.002,
  );
  const a = at(0, dir * 1.56, p);
  if (dir < 0) a.yaw += Math.PI;
  return a;
}
const outerEast = [
  [northStart, join.q - 3.12, startSlope],
  [-27, -4.85, 0],
  [-17, -4.85, 0],
  [-11, -6.79, -0.245],
  [0, -9.41, -0.209],
  [14, -11.89, -0.206],
  [22.89, -13.393, -0.004],
];
const outerWest = [
  [northStart, join.q + 3.12, startSlope],
  [-27, 2.85, 0],
  [-17, 2.85, 0],
  [-10, 3.256, 0],
  [6, 3.46, 0.049],
  [16, 5.02, 0],
  [21, 5.02, 0],
  [25, 3.78, 0],
  [27, 3.78, 0],
  [32, 5.29, 0],
  [northEnd, 5.29, 0],
];
export const northEdge = (u: number, side: number) =>
  interpolate(side < 0 ? outerEast : outerWest, u);
export const northNose = mean(
  [ma, prior].map((f) => Math.min(...f.nose.map((p) => p[1]))),
);
export const northRoot = 22.902;
const centreTip = -4.875;
function flank(side: number) {
  const i = side < 0 ? 1 : 2;
  const curve = ma.island
    .filter((_, k) => k % 4 === 0)
    .map((p, j) => {
      const u = p![0],
        slope = side < 0 ? -0.205 : j === 0 ? 0.025 : -0.016;
      const q = mean(
        ma.island
          .filter((v) => Math.abs(v![0] - u) <= 0.51)
          .map((v) => v![i] - (v![0] - u) * slope),
      );
      return [u, q, slope];
    });
  if (side < 0) curve.push([northRoot, -8.263, -0.004]);
  else
    curve.push(
      [northRoot, -3.11, 0],
      [35, -3.196, 0],
      [46.37, -3.043, 0],
      [northEnd, -5.29, 0],
    );
  return (u: number) =>
    u >= 12
      ? interpolate(curve, u)
      : centreTip +
        (curve[0][1] - centreTip) *
          Math.sqrt(Math.max(0, 1 - ((u - 12) / (northNose - 12)) ** 2));
}
export const northInner = flank(1),
  northDivider = flank(-1);
export const northCuts = [
  ...Array.from(
    { length: 15 },
    (_, j) => 12 + (northNose - 12) * Math.cos((j * Math.PI) / 28),
  ),
  ...Array.from({ length: 40 }, (_, j) => blend(12, northRoot, (j + 1) / 40)),
];

// Fit only the continuous part of the MA bar, clear of the parked cars.
const samples = ma.bar.filter((p) => p && p[0] >= -5).map((p) => p!);
const mid = mean(samples.map((p) => p[0])),
  value = mean(samples.map((p) => p[1]));
const slope =
  mean(samples.map((p) => (p[0] - mid) * (p[1] - value))) /
  mean(samples.map((p) => (p[0] - mid) ** 2));
export const northLine = (s: number) => value + slope * (s - mid);
export const northWidth = mean(samples.map((p) => p[2]));
// Normal clearance of the leading corner. The painted line is almost
// parallel to the main street. A distance to the OSM node is misleading.
export function northStopGap(p: Pose, length: number, width: number) {
  const { u, q } = frame(p, northSite);
  const yaw = p.yaw - northSite.yaw - Math.atan(slope);
  return (
    (northLine(u) - q) / Math.hypot(1, slope) -
    northWidth / 2 -
    0.5 * (length * Math.sin(yaw) + width * Math.abs(Math.cos(yaw)))
  );
}

// Free-drive STOP assessment is local to this approach. A halt on an
// upstream link (for a parked car or a queue) does not count at the bar.
// Called with the body centre, not the centre of mass, at 10 Hz.
export class NorthStop {
  private before = false;
  private held = false;
  private crossed = false;
  check(edge: number, p: Pose, length: number, width: number, kph: number) {
    if (edge !== 188669 && edge !== 188668 && edge !== 188670) {
      this.before = this.held = this.crossed = false;
      return false;
    }
    const gap = northStopGap(p, length, width);
    if (gap > 2.15) this.held = this.crossed = false;
    if (gap >= 0) {
      this.before = true;
      if (gap <= 1.66 && kph < 0.5) this.held = true;
      return false;
    }
    const missed = this.before && !this.held && !this.crossed && kph > 3;
    this.before = false;
    this.crossed = true;
    return missed;
  }
}

// The return above the eastern pavement connects two different levels.
// Work along the actual OSM chain and bisect the angles at the bends.
let lengthWalk = 0;
export const northWalk = survey.walk.path.map(([a, b], j, points) => {
  const x = a / 10,
    z = b / 10;
  const origin = points[Math.max(0, j - 1)],
    end = points[Math.min(points.length - 1, j + 1)];
  const before = j
    ? Math.atan2(b - origin[1], a - origin[0])
    : Math.atan2(end[1] - b, end[0] - a);
  const after =
    j < points.length - 1 ? Math.atan2(end[1] - b, end[0] - a) : before;
  const yaw =
    before +
    0.5 * Math.atan2(Math.sin(after - before), Math.cos(after - before));
  lengthWalk += Math.hypot(a - origin[0], b - origin[1]) / 10;
  return { x, z, yaw, s: lengthWalk, stretch: 1 / Math.cos(yaw - before) };
});
export const walkLength = lengthWalk;

// The mitres on the switchback are skewed. A point on the centre
// line and the two edges need not have the same triangle weights.
export function walkSpan(i: number) {
  const a = northWalk[i - 1],
    c = northWalk[i];
  const count = Math.ceil((c.s - a.s) / 1.94);
  const left = at(0, a.stretch, a),
    right = at(0, c.stretch, c);
  function point(t: number, d: number) {
    const x = blend(a.x, c.x, t),
      z = blend(a.z, c.z, t);
    return {
      x: x + d * (blend(left.x, right.x, t) - x),
      z: z + d * (blend(left.z, right.z, t) - z),
    };
  }
  function station(p: Point) {
    const cross = (o: Point, v: Point, w: Point) =>
      (v.x - o.x) * (w.z - o.z) - (v.z - o.z) * (w.x - o.x);
    // Each slab splits from the low outside corner to the high
    // inside corner, in the same order used by Batch.quad.
    for (let k = 0; k < count; k++) {
      const t = k / count,
        next = (k + 1) / count;
      const A = point(t, -0.86),
        B = point(next, -0.86),
        C = point(next, 0.86),
        D = point(t, 0.86);
      if (
        cross(A, B, p) >= -1e-7 &&
        cross(B, C, p) >= -1e-7 &&
        cross(C, D, p) >= -1e-7 &&
        cross(D, A, p) >= -1e-7
      ) {
        const f =
          cross(C, A, p) >= 0
            ? 1 - cross(B, C, p) / cross(B, C, A)
            : cross(D, A, p) / cross(D, A, C);
        return (k + f) / count;
      }
    }
  }
  return { point, count, station };
}

export function closestWalk(x: number, z: number) {
  let offset = Infinity,
    along = 0;
  for (let j = 1; j < northWalk.length; j++) {
    const a = northWalk[j - 1],
      b = northWalk[j];
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(
      0,
      Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)),
    );
    const sq = (x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2;
    if (sq < offset) {
      offset = sq;
      along = blend(a.s, b.s, t);
    }
  }
  return { along, distance: Math.sqrt(offset) };
}
export const northBeds = survey.gardens
  .flatMap((g) => g.cells)
  .filter(([u, q, ...v]) => {
    const p = northPoint(u, q);
    return (
      v.filter((x) => x >= 0.25).length >= 2 &&
      northEdge(u, -1) - q > 4.65 &&
      closestWalk(p.x, p.z).distance > 2.12
    );
  });
