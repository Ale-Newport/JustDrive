import { archCorners, gregorio } from "./gregorio.ts";
import {
  archVerge,
  archAxis,
  archU,
  archFrame,
  highWalks,
  upperU,
  archCrossings,
  archIn,
  archOut,
  archSupport,
  archPaint,
  archPoint,
} from "./archivero.ts";
import { section as aulagaSection, northTie } from "./aulaga.ts";
import { albahaca as southAxis } from "./pirez.ts";
import { at as offset } from "./light-frame.ts";
import {
  albahacaPoint,
  albahacaWalk,
  albahacaSlab,
  albahacaFrame,
  albahacaStripes,
  albahacaBars,
  albahacaBands,
  albahacaSupport,
} from "./albahaca-norte.ts";
import type { Point } from "./network.ts";
import type { Mark } from "./markings.ts";
import type { Patch } from "./surface.ts";
import { coverage } from "./paint-area.ts";
import { hillEast, hillWest } from "./reina-talud.ts";
import { profesorRing as centre, profesorArcs } from "./profesor-ring.ts";
import survey from "./profesor-ring.json";

type Pair = [number, number];
export const profesorWays = new Set([32879952, 1327239087, 1327239088]);
export const profesorMouth = (id: number) =>
  id === 159554261 ||
  id === 40014592 ||
  id === 44886592 ||
  id === 32879957 ||
  id === 32879977;
export const nearProfesor = (p: Point) =>
  p.x > centre.x - 196 &&
  p.x < centre.x + 44 &&
  p.z > centre.z - 181 &&
  p.z < centre.z + 103;
export const profesorPoint = (u: number, v: number) => ({
  x: centre.x + u,
  z: centre.z + v,
});
export const ringBearing = (p: Point) =>
  Math.atan2(p.z - centre.z, p.x - centre.x);
export const profesorRadius = (p: Point) =>
  Math.hypot(p.x - centre.x, p.z - centre.z);
const circle = (a: number, r: number): Pair => [
  r * Math.cos(a),
  r * Math.sin(a),
];
export const profesorLaneRadius = 23.45;
export const profesorPosition = (a: number, r = profesorLaneRadius) => ({
  ...profesorPoint(...circle(a, r)),
  yaw: a - Math.PI / 2,
});
export function profesorLanePoint(a: Point, b: Point, t: number) {
  const start = ringBearing(a),
    d = ringBearing(b) - start;
  return profesorPosition(start + t * Math.atan2(Math.sin(d), Math.cos(d)));
}

// Distances along the signed graph's positive edges, starting at their first node.
// Retain the general road on the far side of the three seams.
const sideRoad = 9.8;
export function profesorTrim(edge: number, length: number) {
  if (edge === 57045) return { start: sideRoad, end: length };
  if (edge >= 20883 && edge <= 20889) return { start: 0, end: 0 };
  if (edge >= 30838 && edge <= 30841) return { start: 0, end: 0 };
  if (edge === 25530) return { start: 0, end: 0 };
}
function seam(
  x: number,
  z: number,
  dx: number,
  dz: number,
  d: number,
  width: number,
) {
  const l = Math.hypot(dx, dz);
  return (side: number): Pair => [
    x - centre.x + (dx * d - dz * width * side) / l,
    z - centre.z + (dz * d + dx * width * side) / l,
  ];
}
function corner(i: number): Pair {
  const [x, z] = archCorners[i];
  return [gregorio.x + x - centre.x, gregorio.z + z - centre.z];
}
const arrive = (side: number) => corner(side > 0 ? 3 : 2);
const leave = (side: number) => corner(side > 0 ? 0 : 1);
const branch = seam(45872.7, 10411.3, -6.9, 10.5, sideRoad, 3.12);
const rampStations = [
  -4.32, -3.12, -2.77, -2.42, -2.1, -1, 0, 1, 2.1, 2.42, 2.77, 3.12, 4.32,
];
const upperBank = (incoming: boolean, side: number) => {
  const w = highWalks[incoming ? 0 : 1];
  const q = w.mid + side * w.half;
  const edge = incoming ? arrive(side) : leave(-side);
  return [
    edge,
    archPoint(-185.65, q * 0.77 + 0.23 * archFrame(...edge).q),
    ...rampStations.map((d) => archPoint(upperU + d, q)),
    archPoint(-169, q),
  ];
};
// Split the south kerb at the short, two-way link to Albahaca. Its
// two end points meet the retained part of edge 57045 exactly.
const branchFar = [
  ...upperBank(true, 1),
  archPoint(-84, 6.34),
  archPoint(-52, 6.28),
  archPoint(-46, 6.27),
  archPoint(-44.15, 6.52),
  archPoint(-42.48, 7.15),
  archPoint(-41.35, 8.35),
  branch(1),
].reverse();
const archBank = (road: typeof archIn, side: number) => {
  const q = road.mid + side * road.half;
  const incoming = road === archIn;
  const start =
    incoming && side === 1
      ? [
          branch(-1),
          archPoint(-34.18, 7.97),
          archPoint(-33.52, 6.97),
          archPoint(-32.68, 6.4),
          archPoint(-31.27, 6.15),
        ]
      : [
          ...upperBank(incoming, side),
          archPoint(-82, incoming ? -4.12 : side > 0 ? -16.16 : -26.64),
          archPoint(-49, incoming ? -4.21 : side > 0 ? -16.19 : -26.71),
        ];
  return [
    ...start,
    archPoint(-24.4, q),
    archPoint(-8, q),
    ...rampStations.map((d) => archPoint(archU + d, q)),
  ];
};
// The preceding 66 metres already belong to the surveyed Aulaga deck.
const albahaca = (side: number): Pair => {
  const p = offset(...aulagaSection(northTie, side), southAxis);
  return [p.x - centre.x, p.z - centre.z];
};
const crossing = (side: number) =>
  [4.4, 3.12, 2.77, 2.42, 2.1, 1, 0, -1, -2.1, -2.42, -2.77, -3.12, -4.4].map(
    (u) => albahacaPoint(u + 0.24, 0.38 + side * albahacaWalk.half),
  );
const reina = ([u, v]: Pair): Pair => [
  u + 46365.48 - centre.x,
  v + 10128.6 - centre.z,
];
const current = survey.flights[0];
function rim(index: number) {
  const [lo, hi, , , radius] = current.outer[index];
  return Array.from({ length: (hi - lo) / 2 + 1 }, (_, j) =>
    circle(((lo + 2 * j) * Math.PI) / 180, radius),
  );
}
// Clockwise in the x-east, z-south frame. The first high-contrast ridge
// fixes the four circular parts. Points on the flares are interpreted
// from the latest crop, then tapered to meet the adjacent road meshes.
const banks: Pair[][] = [
  [
    reina(hillEast.at(-1)!),
    [20.1, -20.4],
    [20, -19.35],
    [20.26, -18.05],
    [21.21, -15.86],
    ...rim(0),
    [15.51, 20.02],
    [14.87, 21.32],
    [14.82, 22.69],
    [14.93, 24.24],
    [14.94, 26.67],
    [15.65, 29.52],
    [16.4, 32.96],
    [17.23, 35.63],
    ...crossing(1),
    albahacaPoint(-12, 6.54),
    albahacaPoint(-18, 6.48),
    [27.89, 68.25],
    [29.24, 74.77],
    [29.79, 79],
    [29.86, 82.5],
    [29.46, 86.67],
    albahaca(1),
  ],
  [
    albahaca(-1),
    [17.47, 86.67],
    [17.71, 82.5],
    [17.57, 79],
    [17.15, 74.77],
    [16.18, 68.25],
    albahacaPoint(-18, -5.7),
    albahacaPoint(-12, -5.7),
    ...crossing(-1).reverse(),
    [6.1, 36.8],
    [5.01, 33.91],
    [3.85, 31.29],
    [2.46, 29.24],
    [0.92, 27.62],
    [-0.65, 26.55],
    [-2.25, 25.89],
    ...rim(1),
    [-25.99, 2.52],
    [-27.05, 0.56],
    [-28.33, -1.47],
    [-29.51, -3.69],
    [-31.78, -6.09],
    archPoint(8.35, 6.08),
    ...archBank(archIn, 1).reverse(),
  ],
  [
    ...archBank(archIn, -1),
    archPoint(8.4, -4.33),
    archPoint(11.62, -4.1),
    [-23.44, -11.39],
    ...rim(2).slice(3, -2),
    archPoint(10.43, -16.71),
    archPoint(7.43, -16.48),
    ...archBank(archOut, 1).reverse(),
  ],
  [
    ...archBank(archOut, -1),
    archPoint(7.27, -27.09),
    archPoint(10.83, -27.28),
    [-8.75, -29.47],
    [-5.97, -27.86],
    [-3.05, -26.68],
    ...rim(3),
    [6.21, -25.62],
    [7.94, -26.31],
    [9.71, -27.69],
    reina(hillWest[0]),
  ],
];

export const profesorSegments = 160;
export const profesorIsland = Array.from(
  { length: profesorSegments + 1 },
  (_, j) =>
    circle(
      (-2 * Math.PI * (j % profesorSegments)) / profesorSegments,
      centre.radius,
    ),
);
// One-metre kerb units. Break up long approaches to keep collision
// culling, the vertical profile and the visual joints in agreement.
export const profesorRims = [...banks, profesorIsland, branchFar].map(
  (line) => [
    line[0],
    ...line.slice(1).flatMap(([x, z], i) => {
      const [u, v] = line[i],
        n = Math.ceil(Math.hypot(x - u, z - v) / 1.05);
      return Array.from({ length: n }, (_, j): Pair => [
        u + ((x - u) * (j + 1)) / n,
        v + ((z - v) * (j + 1)) / n,
      ]);
    }),
  ],
);
export const profesorOutline = [0, 1, 5, 2, 3].flatMap((k) => profesorRims[k]);
export function profesorSlab(x: number, z: number, depth: number) {
  if (x < -15 && z < -3) {
    const p = archFrame(x, z);
    for (const w of archCrossings)
      if (
        Math.abs(p.u - w.station) <= 3.13 &&
        Math.abs(Math.abs(p.q - w.mid) - w.half) < 0.06
      )
        return albahacaSlab(p.u - w.station, depth);
  }
  const { u, q } = albahacaFrame(x, z);
  if (Math.abs(Math.abs(q) - albahacaWalk.half) < 0.06 && Math.abs(u) <= 3.13)
    return albahacaSlab(u, depth);
  return depth <= 0.193 ? 0.148 : 0.132 + 0.006 * depth;
}
export const profesorKerbs = profesorRims.flatMap((line) =>
  line.slice(1).map(([x, z], i) => {
    const [u, v] = line[i],
      length = Math.hypot(x - u, z - v),
      tx = (x - u) / length,
      tz = (z - v) / length;
    return {
      ...profesorPoint(u, v),
      length,
      tx,
      tz,
      nx: -tz,
      nz: tx,
      height: profesorSlab((x + u) / 2, (z + v) / 2, 0),
    };
  }),
);

export const profesorWalls = profesorKerbs.filter((k) => k.height >= 0.072);
for (const { start, end, side, q } of archVerge) {
  const n = Math.ceil(end - start);
  const tx = -side * Math.cos(archAxis.yaw),
    tz = -side * Math.sin(archAxis.yaw);
  for (let j = 0; j < n; j++) {
    const u = (side > 0 ? end : start) - (side * (end - start) * j) / n;
    profesorWalls.push({
      ...profesorPoint(...archPoint(u, q - side * 0.57)),
      length: (end - start) / n,
      tx,
      tz,
      nx: -tz,
      nz: tx,
      height: 0.23,
    });
  }
}

// The last three kerb sections on the adjoining panel carry the taper
// on Profesor Reina. Include it without drawing a second layer of asphalt.
const drivable = [
  ...profesorOutline,
  ...hillWest.slice(1, 4).map(reina),
  ...hillEast.slice(-4, -1).map(reina),
];
export function profesorPavement(p: Point) {
  if (!nearProfesor(p)) return false;
  const u = p.x - centre.x,
    v = p.z - centre.z,
    r = Math.hypot(u, v);
  if (r < centre.radius) return false;
  if (r <= 25.38) return true;
  let inside = false;
  let [x, z] = drivable.at(-1)!;
  for (const [a, b] of drivable) {
    if (z > v !== b > v && u < x + ((a - x) * (v - z)) / (b - z))
      inside = !inside;
    x = a;
    z = b;
  }
  return inside;
}

export const profesorPaint: Mark[] = [];
for (const { lo, hi, radius: r } of profesorArcs) {
  const n = Math.ceil(((hi - lo) * r) / 0.49);
  for (let i = 0; i < n; i++) {
    const a = lo + ((hi - lo) * i) / n,
      b = lo + ((hi - lo) * (i + 1)) / n;
    profesorPaint.push({
      a: circle(a - (i ? 0.002 / r : 0), r),
      b: circle(b + (i + 1 < n ? 0.002 / r : 0), r),
      width: 0.15,
    });
  }
}
// Two shortened traces are obscured in the latest flight. Match both
// to their 2021 station instead of extending across the surrounding gap.
export const profesorGive = current.give.map((lines, i) =>
  lines.map((coords, j) => {
    const from2021 = (i === 0 && j === 1) || (i === 2 && j === 2);
    const [x, z, X, Z] = from2021 ? survey.flights[1].give[i][j] : coords;
    return { a: [x, z] as Pair, b: [X, Z] as Pair, width: 0.38, from2021 };
  }),
);
const line = (a: Pair, b: Pair, width = 0.14) =>
  profesorPaint.push({ a, b, width });
export const profesorRoadMarks = profesorPaint.length;
profesorPaint.push(...profesorGive.flat());
function triangle(x: number, z: number, dx: number, dz: number) {
  const n = Math.hypot(dx, dz),
    u = (-0.55 * dz) / n,
    v = (0.55 * dx) / n;
  const a: Pair = [x + u, z + v],
    b: Pair = [x - u, z - v],
    tip: Pair = [x + dx, z + dz];
  line(a, b, 0.38);
  line(a, tip, 0.15);
  line(b, tip, 0.15);
}
triangle(12.32, -25.03, 1.9, -2.36);
triangle(12.3, 25.61, 0.14, 3.04);
triangle(-25.78, -10.51, -2.04, -2.28);
triangle(-27.97, -5.7, -2.12, -2.23);
// Painted wedges at Profesor Reina and Albahaca. These do not form
// physical obstacles. Keep the end of the taper off the zebra stripes.
const north: Pair = [18.84, -28.75],
  southTip: Pair = [12.08, 40.12];
line([13.58, -22.4], north);
line([17.1, -21.32], north);
line([13.58, -22.4], [17.1, -21.32]);
line([4.73, 25.06], [10.05, 23.98]);
line([4.73, 25.06], [9.56, 33.97]);
line([9.56, 33.97], southTip);
line([10.05, 23.98], [10.54, 33.84]);
line([10.54, 33.84], southTip);
for (const [x, z, u, v] of [
  [14.21, -23.14, 17.34, -22.62],
  [15.46, -24.69, 17.7, -24.42],
  [16.69, -26.19, 18.11, -26.22],
  [5.47, 26.24, 6.79, 24.67],
  [6.38, 27.8, 9.1, 24.21],
  [7.23, 29.52, 10.11, 25.42],
  [8.04, 31.12, 10.27, 28.01],
  [8.9, 32.66, 10.4, 30.42],
  [9.82, 34.71, 10.55, 33.22],
])
  line([x, z], [u, v], 0.32);

profesorPaint.push(
  ...archPaint,
  ...albahacaStripes,
  ...albahacaBars,
  ...albahacaBands,
);
// Interpret the longitudinal paint between the bars and the bend.
// Decrease the width of the unmarked margins before the general road.
for (const [q, tail] of [
  [0.33, 23.41],
  [3.93, 26.83],
  [-3.29, 19.92],
]) {
  const dashed = q !== 0.33;
  const guide = [
    albahacaPoint(-3.75, q),
    albahacaPoint(-19.1, q),
    [tail - 0.35, 73.1],
    [tail + 0.18, 78],
    [tail + 0.32, 82.5],
    [tail, 86.3],
  ] as Pair[];
  for (let i = 1; i < guide.length; i++) {
    const [x, z] = guide[i - 1],
      [u, v] = guide[i],
      n = Math.ceil(Math.hypot(u - x, v - z) / 2.1);
    const at = (s: number): Pair => [
      x + ((u - x) * s) / n,
      z + ((v - z) * s) / n,
    ];
    for (let j = 0; j < n; j++)
      line(at(j), at(j + (dashed ? 0.52 : 1)), dashed ? 0.104 : 0.128);
  }
  if (!dashed) {
    const [x, z] = albahaca(0);
    line(guide.at(-1)!, [x + 0.016, z - 0.12], 0.128);
  }
}
const ink = coverage(profesorPaint);
export function profesorContact(
  point: Point,
  yaw: number,
  patch: Patch,
  tread = 0.196,
  steer = 0,
  scale = 1,
) {
  const share = ink(
    point.x - centre.x,
    point.z - centre.z,
    yaw + steer,
    tread,
    0,
    scale,
  );
  if (point.x < centre.x - 15)
    archSupport(point, yaw, patch, tread, steer, scale);
  else albahacaSupport(point, yaw, patch, tread, steer, scale);
  if (!share) return;
  patch.paintShare = Math.max(patch.paintShare ?? 0, share);
  patch.height = (patch.rise ?? 0) + 0.001 * patch.paintShare;
  if (patch.paintShare >= 0.5) patch.material = "paint";
}
