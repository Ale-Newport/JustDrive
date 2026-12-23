import survey from "./pirez-court.json";
import { at, frame } from "./light-frame.ts";
import { albahaca, curbSegments, pirezWay, type Rim } from "./pirez.ts";
import { blend, ease, interpolate } from "./profile.ts";
import type { Mark } from "./markings.ts";
import type { Network, Point, Pose } from "./network.ts";
import type { Parked } from "./parking.ts";

export { survey as courtSurvey };
export const court = survey.site;
export const courtPoint = (u: number, q: number) => at(u, q, court);
type XY = [number, number];
const school = (x: number, z: number): XY => {
  const { u, q } = frame(courtPoint(x, z), albahaca);
  return [u, q];
};
export const westEdge = 0.46,
  eastEdge = survey.edge[1].x,
  northEdge = -26.13;
export const plazaJoint = survey.plaza[1].x!;
export const plazaMarks = survey.plaza[1].rows.map((r) => r!);
export const courtMarks: Mark[] = [];
export const courtGrates: Mark[] = [];
export const courtCars: Parked[] = [];
export const slotRows = survey.slots.map(({ views, pitch, start }, i) => {
  const near = i ? eastEdge - 5.01 : westEdge + 0.09;
  const far = near + 4.92;
  const marks = views[0].map((p, j) => {
    const fit = start + j * pitch;
    const q = p.ok && Math.abs(fit - p.q) < 0.14 ? p.q : fit;
    courtMarks.push({ a: school(near, q), b: school(far, q), width: 0.109 });
    return q;
  });
  const slots = marks.slice(1).map((q, j) => {
    const x = (near + far) / 2,
      z = (marks[j] + q) / 2;
    const pose = {
      ...courtPoint(x, z),
      yaw: court.yaw + ((j + i) % 3 ? i : 1 - i) * Math.PI,
    };
    // Occupancy is illustrative. Reserve a gap facing the aisle in both rows.
    const index = (
      i
        ? [1, 2, -1, 8, 7, -1, 1, 0, 9, 3, -1, 2, 1, -1, 8, 3, -1]
        : [2, 0, -1, -1, -1, 1, -1, 8, 3, -1, -1]
    )[j];
    if (index >= 0) courtCars.push({ ...pose, index });
    return { pose, index, x, z };
  });
  return { near, far, marks, slots };
});
// Only one arrow shaft is readable. Preserve bidirectional routing, since
// this isolated mark cannot establish access or a legal turn restriction.
const shaft = 35.56 + survey.arrow[0].delta;
courtMarks.push({
  a: school(29.76, shaft - 0.02),
  b: school(33.58, shaft + 1.91),
  width: 0.158,
});
for (let i = 0; i < 5; i++) {
  const half = 0.56 - i * 0.115;
  const x = 32.55 + i * 0.24,
    z = shaft + 1.41 + 0.1212 * i;
  courtMarks.push({
    a: school(x + 0.45 * half, z - 0.89 * half),
    b: school(x - 0.45 * half, z + 0.89 * half),
    width: 0.275,
  });
}

const joinX = -22.223019996854,
  joinZ = 2.829806532404;
const finalX = 53.98007687715,
  finalZ = 57.51479201334;
const startAngle = Math.atan2(2.2, 15.8) - court.yaw,
  endAngle = Math.PI / 2 - court.yaw;
const nx = (yaw: number, s: number) => -s * Math.sin(yaw);
const nz = (yaw: number, s: number) => s * Math.cos(yaw);
const wall = survey.wall[1];
export const schoolFence = (u: number) => wall.offset + u * wall.slope;
const plazaBase = 21.52;
const south = (x: number) => schoolFence(x) - 1.81 - 1.6 * ease(x, 24, 37);
const startNorth = [
  [joinX, joinZ - 3.12, Math.tan(startAngle)],
  [-17, -0.22, 0.21],
  [-9, 2.69, 0.44],
  [-5, 3.98, 0.025],
  [-2.15, 3.48, -0.31],
  [westEdge, 2.46, -0.56],
];
const startSouth = [
  [joinX, joinZ + 3.12, Math.tan(startAngle)],
  [-18, 6.53, 0.39],
  [-7, 11.22, 0.43],
  [-1.85, 13.55, 0.65],
  [westEdge, south(westEdge), 1.18],
];
const top = [
  [eastEdge, plazaBase, 0.59],
  [25.5, 27.23, 0.61],
  [32, 30.85, 0.54],
  [41, 36.03, 0.62],
];
const cuts = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) =>
    i === 0 ? a : i === n ? b : blend(a, b, i / n),
  );
export const lotCuts = cuts(westEdge, eastEdge, 23);
export const lip = (x: number) =>
  blend(2.46, plazaBase, (x - westEdge) / (eastEdge - westEdge));
const xyz = (x: number, s: number, d = 0): XY => {
  const m = 3.12 + d;
  if (x <= westEdge) {
    const t = 1 - ease(x, joinX, -18);
    const p = s < 0 ? startNorth : startSouth;
    return [
      x + t * nx(startAngle, s * m),
      interpolate(p, x) + s * d + t * s * m * (Math.cos(startAngle) - 1),
    ];
  }
  if (x < eastEdge) return [x, s < 0 ? lip(x) : south(x) + s * d];
  return [x, s < 0 ? interpolate(top, x) - d : south(x) + d];
};
function bezier(p: XY[], t: number): XY {
  const s = 1 - t;
  const v = (j: number) =>
    p[0][j] * s ** 3 +
    3 * p[1][j] * s * s * t +
    3 * p[2][j] * s * t * t +
    p[3][j] * t ** 3;
  return [v(0), v(1)];
}
function bend(t: number, s: number, d = 0): XY {
  const p = xyz(41, s, d);
  const end: XY = [
    finalX + nx(endAngle, s * (3.12 + d)),
    finalZ + nz(endAngle, s * (3.12 + d)),
  ];
  const reach = s > 0 ? 4.7 : 8;
  return bezier(
    [p, [41 + reach, p[1] + 0.62 * reach], [end[0] - 1.06, end[1] - 6.4], end],
    t,
  );
}
const westCuts = cuts(joinX, westEdge, 39);
const eastCuts = cuts(eastEdge, 41, 38);
const bendCuts = cuts(0, 1, 40).slice(1);
export const courtRoad = [
  ...westCuts,
  ...lotCuts.slice(1),
  ...eastCuts.slice(1),
  ...bendCuts.map((t) => 41 + t),
].map((x) => {
  const profile = (s: number, d = 0) =>
    x > 41 ? bend(x - 41, s, d) : xyz(x, s, d);
  return { x, profile };
});
function rim(a: XY, b: XY, station: number, dark = false): Rim {
  return {
    edge: school(...a),
    back: school(...b),
    height: 0.144,
    station,
    depth: Math.hypot(a[0] - b[0], a[1] - b[1]),
    branch: false,
    dark,
  };
}
const roadRim = (s: number) =>
  courtRoad
    .filter(({ x }) => s > 0 || x <= westEdge || x >= eastEdge)
    .map(({ x, profile }) => {
      let w = s > 0 ? 1.58 : 2.33;
      if (s < 0 && x >= eastEdge) w = 2.08;
      const d = blend(w, 2.1, 1 - ease(x, joinX, -18) + ease(x, 41, 42));
      return rim(
        profile(s),
        profile(s, d),
        x <= 41 ? x : 41 + (x - 41) * (s > 0 ? 19 : 29),
        s < 0 && x < westEdge && Math.floor((x + 21) / 1.8) % 2 === 0,
      );
    });
const inner = roadRim(-1);
export const schoolWall = roadRim(1);
const lotSide = (s: number) => {
  const x = s < 0 ? westEdge : eastEdge;
  return cuts(northEdge, lip(x), s < 0 ? 44 : 75).map((q) =>
    rim([x, q], [x + s * (s < 0 ? 1.45 : 1.04), q], q),
  );
};
export const courtRims = [
  schoolWall,
  inner.slice(0, westCuts.length),
  inner.slice(westCuts.length),
  lotSide(-1),
  lotSide(1),
  lotCuts.map((x) => rim([x, northEdge], [x, northEdge - 1.49], x)),
];
export const courtSegments = curbSegments(courtRims);
export const fenceLine = schoolWall.map(({ back }) => {
  const { u: x, q: z } = frame(at(...back, albahaca), court);
  const y = x >= 1 && x < 43 ? Math.max(z + 0.11, schoolFence(x)) : z + 0.11;
  return { x, z, y };
});
function grate(x: number, z: number, angle: number) {
  const p = (s: number) =>
    school(x + Math.cos(angle) * s * 0.39, z + Math.sin(angle) * s * 0.39);
  courtGrates.push({ a: p(-1), b: p(1), width: 0.34 });
}
grate(-12, interpolate(startSouth, -12) - 0.26, Math.atan(0.43));
for (const q of [-19, 0.65]) grate(eastEdge - 0.22, q, Math.PI / 2);
grate(westEdge + 0.22, -12, Math.PI / 2);
for (const x of [10.8, 28.6])
  grate(x, south(x) - 0.27, Math.atan((south(x + 0.1) - south(x - 0.1)) / 0.2));

export function nearCourt(p: Point) {
  return p.x > 45973 && p.x < 46054 && p.z > 10616 && p.z < 10721;
}
export function courtPavement(way: number, p: Point) {
  if (way !== pirezWay || !nearCourt(p)) return false;
  const { u: x, q: z } = frame(p, court);
  if (
    x >= westEdge - 0.18 &&
    x <= eastEdge + 0.18 &&
    z >= northEdge - 0.18 &&
    z <= south(x) + 0.18
  )
    return true;
  if (x >= joinX && x < 41)
    return z >= xyz(x, -1)[1] - 0.22 && z <= xyz(x, 1)[1] + 0.22;
  return false;
}
// Screen out banks that the coarse terrain places under one side of the
// car on the tight bend. Use a single filtered centreline for both lanes,
// including the joints of the graph. Retain the terrain off the road.
function gradeProfile(net: Network) {
  const raw = Array.from({ length: 62 }, (_, j) => {
    const p = courtLane(j * 2 - 10, 0);
    return net.groundHeight(p.x, p.z);
  });
  const smooth = raw
    .slice(2, -2)
    .map(
      (_, i) =>
        (raw[i] +
          4 * raw[i + 1] +
          6 * raw[i + 2] +
          4 * raw[i + 3] +
          raw[i + 4]) /
        16,
    );
  const grade = smooth
    .slice(1, -1)
    .map((z, i) => [2 * i - 4, z, (smooth[i + 2] - smooth[i]) / 4]);
  const p = courtPoint(9, -7);
  return { grade, floor: net.groundHeight(p.x, p.z) };
}
const profiles = new WeakMap<object, ReturnType<typeof gradeProfile>>();
export function lotHeight(net: Network, x: number, z: number, h: number) {
  if (
    x < 45964 ||
    x > 46058 ||
    z < 10612 ||
    z > 10732 ||
    !net.palmas ||
    !net.heights
  )
    return h;
  let g = profiles.get(net.palmas);
  if (!g) {
    g = gradeProfile(net);
    profiles.set(net.palmas, g);
  }
  const { u, q } = frame({ x, z }, court);
  // The hardstanding continues the measured central aisle. Its outer
  // banks stay outside the painted stalls and blend back behind the curbs.
  const k =
    ease(u, -6, westEdge) *
    ease(u, 24, eastEdge) *
    ease(q, -35, northEdge) *
    ease(q, 11, 0);
  const ground = blend(h, g.floor - 0.006 * (q + 7) + 0.0016 * (u - 9) ** 2, k);
  if (q < -8) return ground;
  let i = 0,
    j = samples.length - 1;
  while (i + 1 < j) {
    const mid = (i + j) >> 1,
      p = samples[mid];
    const along = (u - p.x) * Math.cos(p.yaw) + (q - p.z) * Math.sin(p.yaw);
    if (along >= 0) i = mid;
    else j = mid;
  }
  const a = samples[i],
    b = samples[j];
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const t = Math.max(
    0,
    Math.min(1, ((u - a.x) * dx + (q - a.z) * dz) / (dx * dx + dz * dz)),
  );
  const ax = blend(a.x, b.x, t),
    az = blend(a.z, b.z, t),
    yaw = blend(a.yaw, b.yaw, t);
  const across = (q - az) * Math.cos(yaw) - (u - ax) * Math.sin(yaw);
  const s =
    blend(a.d, b.d, t) + (u - ax) * Math.cos(yaw) + (q - az) * Math.sin(yaw);
  const weight =
    ease(Math.abs(across), 8.6, 3.8) * ease(s, -4, 3) * ease(s, 106, 96);
  if (!weight) return ground;
  return blend(ground, interpolate(g.grade, s) - 0.016 * across, weight);
}
// Continuous centreline through the kink in the graph and around the
// courtyard. Normal offsets preserve lane separation through each bend.
const centre = [
  [joinX, joinZ, Math.tan(startAngle)],
  [-16, 3.37, 0.24],
  [-6, 7.37, 0.49],
  [0, 10.96, 0.79],
  [10, 20.15, 0.84],
  [18, 26.29, 0.625],
  [29, 32.67, 0.55],
  [41, 39.36, 0.62],
];
const curve = (t: number) =>
  bezier(
    [
      [41, 39.36],
      [47.4, 43.328],
      [finalX - 1.11, finalZ - 6.67],
      [finalX, finalZ],
    ],
    t,
  );
const pathXY = (x: number): XY =>
  x > 41 ? curve(x - 41) : [x, interpolate(centre, x)];
const stations = [...cuts(joinX, 41, 512), ...cuts(41, 42, 204).slice(1)];
const samples: { x: number; z: number; yaw: number; d: number }[] = [];
for (const u of stations) {
  const [x, z] = pathXY(u);
  const prev = samples.at(-1),
    h = u > 41 ? 0.00025 : 0.004;
  const [a, b] = pathXY(u - h),
    [c, d] = pathXY(u + h);
  samples.push({
    x,
    z,
    yaw: Math.atan2(d - b, c - a),
    d: prev ? prev.d + Math.hypot(x - prev.x, z - prev.z) : 0,
  });
}
samples[0].yaw = startAngle;
samples.at(-1)!.yaw = endAngle;
export const courtLength = samples.at(-1)!.d;
export function courtLane(distance: number, side: number): Pose {
  let lo = 0,
    hi = samples.length - 1;
  while (hi > lo + 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].d > distance) hi = mid;
    else lo = mid;
  }
  const a = samples[lo],
    b = samples[hi],
    t = (distance - a.d) / (b.d - a.d);
  const yaw = blend(a.yaw, b.yaw, t),
    x = blend(a.x, b.x, t),
    z = blend(a.z, b.z, t);
  const w = side * (1.56 - 0.24 * ease(x, 6, 16) * ease(x, finalX, 50));
  return {
    ...courtPoint(x + nx(yaw, w), z + nz(yaw, w)),
    yaw: court.yaw + yaw + (side < 0 ? Math.PI : 0),
  };
}
const mapNodes = [
  [45968.7, 10647.9],
  [45984.5, 10650.1],
  [45996.4, 10659.6],
  [46014.9, 10683],
  [46039.1, 10700.6],
  [46043.8, 10707.6],
  [46043.8, 10719.3],
];
const starts = [-9];
for (let i = 1; i < mapNodes.length; i++) {
  const [x, z] = mapNodes[i - 1],
    [u, q] = mapNodes[i];
  starts.push(starts[i - 1] + Math.hypot(x - u, z - q));
}
const span = starts[5] + 8;
export function courtLink(a: Point) {
  return mapNodes
    .slice(0, -1)
    .findIndex(
      ([x, z]) => Math.abs(x - a.x) < 0.06 && Math.abs(z - a.z) < 0.06,
    );
}
export function courtPose(a: Point, t: number, dir: number) {
  const i = courtLink(a);
  if (i < 0) return;
  const d = blend(starts[i], starts[i + 1], dir > 0 ? t : 1 - t);
  if (d < 0 || d > span) return;
  return courtLane((d * courtLength) / span, dir);
}
