import survey from "./mercedes.json";
import south from "./reina-sur.json";
import { southPoint } from "./reina-sur.ts";
import type { Pair } from "./pilar.ts";
import type { Mark } from "./markings.ts";

// Shared 10 cm WMS grid. Convert the digitised kerbs to the Pilar frame.
export const mercedesPoint = (i: number, j: number): Pair => [
  i * 0.1 - 375.48,
  j * 0.1 + 71.4,
];
const xy = mercedesPoint;
function offset([x, z]: Pair, a: number, u: number, q: number): Pair {
  return [
    x + u * Math.cos(a) - q * Math.sin(a),
    z + u * Math.sin(a) + q * Math.cos(a),
  ];
}
// Keep one tangent through each short STOP–crossing pair. Use the same
// station at the join even when the centreline changes direction.
type Station = [number, number, number];
const profiles = new Map<number, [Station, Station]>();
function connect(first: number, ...points: Station[]) {
  for (let n = 1; n < points.length; n++)
    profiles.set(first + n - 1, [points[n - 1], points[n]]);
}
connect(
  188755,
  [338, 1153, Math.atan2(-212, 234)],
  [379, 1128, -0.18],
  [461, 1150, 0.54],
  [506, 1203, 1.05],
  [516, 1231, Math.atan2(85, 31)],
);
connect(-224674, [705, 974.25, 0.214], [840.39, 959.54, -0.0893]);
connect(
  224674,
  [837.61, 928.46, Math.PI - 0.0893],
  [705, 940.4, Math.PI],
  [678, 940.4, Math.PI],
  [557, 942.4, Math.atan2(2, -121)],
);
connect(
  -224676,
  [557, 973.6, Math.atan2(-2, 121)],
  [678, 971.6, 0],
  [705, 974.25, 0.214],
);
export function estatePose(i: number, t: number) {
  const span = profiles.get(i);
  if (!span) return;
  const [[x, z, a], [u, v, b]] = span;
  const d = Math.hypot(u - x, v - z);
  const coordinate = (
    start: number,
    end: number,
    trig: (v: number) => number,
  ) => {
    const left = d * trig(a),
      right = d * trig(b),
      c = 3 * (end - start) - 2 * left - right,
      h = left + right - 2 * (end - start);
    return [
      start + t * (left + t * (c + t * h)),
      left + t * (2 * c + 3 * t * h),
    ];
  };
  const [px, dx] = coordinate(x, u, Math.cos),
    [pz, dz] = coordinate(z, v, Math.sin);
  return { x: 45990 + px * 0.1, z: 10200 + pz * 0.1, yaw: Math.atan2(dz, dx) };
}

const nodes = survey.nodes;
export const mercedesWalks = [
  [696, 967, 0.28, 6.52],
  [504, 1224, 0.96, 4.66],
  [342, 1154, -0.738, 3.6],
].map(([i, j, yaw, half], k) => {
  const origin = xy(i, j),
    [x, z] = origin;
  return {
    node: nodes[k],
    u: 0,
    half,
    axis: { x: 46365.48 + x, z: 10128.6 + z, yaw },
    lip: (u: number, side: number) => offset(origin, yaw, u, side * half),
  };
});
const [upper, lower, west] = mercedesWalks;
export function mercedesLand(x: number, z: number) {
  for (const w of mercedesWalks) {
    const dx = x + 46365.48 - w.axis.x,
      dz = z + 10128.6 - w.axis.z;
    const c = Math.cos(w.axis.yaw),
      s = Math.sin(w.axis.yaw);
    if (Math.abs(Math.abs(dz * c - dx * s) - w.half) < 0.13)
      return Math.abs(dx * c + dz * s);
  }
  return Infinity;
}

export const estateWays = [
  1301563626, 429074835, 429074836, 1314685452, 1314685453,
];
// Meet the two unmodified one-way roads and the full two-way cross section.
export const southTangent = Math.atan2(-35.8, 36.2);
const exitSouth = (q: number) => offset(xy(547, 1316), southTangent, -13.1, q);
const exitWest = (q: number) =>
  offset(xy(338, 1153), Math.atan2(-21.2, 23.4), -8.1, q);
const exitNorth = (q: number) =>
  offset(xy(210, 831), Math.atan2(0.6, -6.3), 3.29, q);
export const mercedesEast: Pair[] = [
  xy(868, 999),
  xy(808, 1075),
  xy(754, 1149),
  xy(688, 1233),
  xy(605, 1334),
  xy(544, 1393),
  exitSouth(3.12),
];
export const mercedesSouth: Pair[] = [
  exitSouth(-3.12),
  xy(460, 1328),
  xy(483, 1302),
  lower.lip(4.18, 1),
  lower.lip(-4.18, 1),
  xy(429, 1190),
  xy(415, 1166),
  xy(403, 1156),
  west.lip(4.18, 1),
  west.lip(-4.18, 1),
  exitWest(1.56),
];
export const mercedesWest: Pair[] = [
  exitWest(-1.56),
  west.lip(-4.18, -1),
  west.lip(4.18, -1),
  xy(352, 1082),
  xy(369, 1060),
  xy(382, 1029),
  xy(384, 992),
  xy(380, 967),
  xy(366, 949),
  xy(339, 929),
  xy(315, 904),
  xy(244, 865),
  xy(214, 848),
  exitNorth(-1.56),
];
export const mercedesNorth: Pair[] = [
  exitNorth(1.56),
  xy(216, 815),
  xy(258, 827),
  xy(308, 852),
  xy(367, 884),
  xy(406, 902),
  xy(458, 918),
  xy(537, 922),
  xy(626, 910),
  xy(665, 891),
  upper.lip(-4.18, -1),
  upper.lip(4.18, -1),
  xy(784, 872),
];
// An island winds opposite to the outer ring. Keep its three corners
// separate from the hatched area near the give-way line.
export const mercedesGarden: Pair[] = [
  xy(446, 1101),
  xy(477, 1121),
  xy(501, 1145),
  lower.lip(-4.18, -1),
  lower.lip(4.18, -1),
  xy(591, 1201),
  xy(626, 1157),
  xy(672, 1088),
  upper.lip(4.18, 1),
  upper.lip(-4.18, 1),
  xy(613, 1002),
  xy(559, 999),
  xy(526, 1006),
  xy(498, 1024),
  xy(459, 1069),
  xy(446, 1101),
];
export const mercedesTrim = (i: number, l: number) => {
  if (
    i === 25534 ||
    i === 188740 ||
    (i >= 188755 && i <= 188761) ||
    (i >= 224674 && i <= 224676) ||
    (i >= 224991 && i <= 224993)
  )
    return { start: 0, end: 0 };
  if (i === 25533) return { start: 0, end: l - 13 };
  if (i === 188754) return { start: 0, end: l - 8 };
  if (i === 188741) return { start: 0, end: 0 };
  if (i === 188742) return { start: 3.26, end: l };
};

const ma = survey.flights[0];
export const mercedesMarks: (Mark & { yellow?: boolean })[] = [];
function line(a: Pair, b: Pair, width = 0.15) {
  mercedesMarks.push({ a, b, width });
}
for (const mark of [...ma.stripes.flat(), ...ma.bars]) {
  if (!mark) throw Error("Falta la medida de Reina Mercedes");
  const [x, z, u, v, w] = mark;
  line([x, z], [u, v], w);
}
for (const [u, q, a, l, w] of south.flights[0].bands) {
  if (u >= 0) continue;
  const middle = southPoint(u, q);
  line(offset(middle, a, -l / 2, 0), offset(middle, a, l / 2, 0), w);
}
const draw = (x: number, z: number, u: number, v: number, w = 0.15) =>
  line(xy(x, z), xy(u, v), w);
draw(547, 1316, 839, 944);
draw(426, 960, 688, 955);
draw(662, 938, 621, 940, 0.22);
draw(632, 936, 614, 940, 0.29);
draw(614, 940, 633, 943, 0.27);
draw(388, 965, 397, 964, 0.42);
draw(401, 963, 410, 961, 0.42);
draw(413, 961, 422, 959, 0.42);
draw(401, 974, 413, 973, 0.21);
draw(413, 973, 407, 1007, 0.21);
draw(407, 1007, 401, 974, 0.21);
draw(425, 960, 434, 1024, 0.24);
draw(434, 1024, 532, 962, 0.24);
for (const [x, z, u, v] of [
  [430, 961, 442, 987],
  [446, 962, 457, 1007],
  [462, 963, 475, 996],
  [479, 963, 492, 984],
  [494, 963, 504, 976],
  [508, 963, 515, 970],
])
  draw(x, z, u, v, 0.36);

// Approximate the worn yellow zigzag alongside the island, following
// the reconstructed kerb instead of extending it under the paving.
const zig = (j: number) => {
  const t = j / 16;
  const [x, z] = xy(568 + 137 * t, 1224 - 174 * t);
  const q = j % 2 === 0 ? 0.62 : 1.92;
  return [x + 0.786 * q, z + 0.619 * q] as Pair;
};
for (let j = 0; j < 16; j++)
  mercedesMarks.push({ a: zig(j), b: zig(j + 1), width: 0.114, yellow: true });
