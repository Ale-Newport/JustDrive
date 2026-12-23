import survey from "./aulaga.json";
import { albahaca, mainEnd, curbSegments, grid, type Rim } from "./pirez.ts";
import { at, frame } from "./light-frame.ts";
import { ease, blend, interpolate } from "./profile.ts";
import type { Mark } from "./markings.ts";
import type { Point, Pose } from "./network.ts";
import { beyond } from "./paint-area.ts";
import { patchAt, type Patch } from "./surface.ts";
export { survey as aulagaSurvey };
export const aulagaWay = 159554256;
export const aulagaNode = at(191.07043494734, -0.35901118879, albahaca);
export const northTie = 257.06245312565;
export const westEnd = 205.4;
export const startArm = 178.6;
type UV = [number, number];

export const aulagaMarks: Mark[] = [...survey.island, ...survey.solid].map(
  ({ a, b, width }) => ({ a: [a[0], a[1]], b: [b[0], b[1]], width }),
);
for (const [j, row] of survey.rows.entries()) {
  for (const [i, dot] of row.entries()) {
    const prev = row[Math.max(0, i - 1)],
      next = row[Math.min(i + 1, row.length - 1)];
    const angle = Math.atan2(next.q - prev.q, next.x - prev.x);
    const p = (s: number): UV => [
      dot.x + (s * dot.length) / 2,
      dot.q + (s * dot.length * Math.tan(angle)) / 2,
    ];
    aulagaMarks.push({ a: p(-1), b: p(1), width: j < 2 ? 0.15 : 0.12 });
  }
}
const east = survey.edges[1][0].q,
  west = survey.edges[2][0].q;
export const aulagaGrates: Mark[] = [];
for (const [side, stations] of [
  [1, [188, 212, 236]],
  [-1, [219, 243]],
] as const) {
  for (const u of stations) {
    const q = (side > 0 ? east : west) - side * 0.216;
    aulagaGrates.push({ a: [u - 0.39, q], b: [u + 0.39, q], width: 0.34 });
  }
}
const edges = survey.tiles.map((row) =>
  row.map(([, tile]) => [
    tile!.x - tile!.length / 2,
    tile!.x + tile!.length / 2,
  ]),
);
export const northStations = grid(mainEnd, northTie, [
  startArm,
  westEnd,
  181.6,
  197,
  249.85,
  ...edges.flat(2),
]);
export function section(u: number, s: number, depth = 0): UV {
  const off = s * (3.12 + depth),
    turn = 0.0155524358198;
  const q =
    s > 0
      ? blend(6.35, east, ease(u, mainEnd, 181.6))
      : blend(-5.75, west, ease(u, 197, westEnd));
  const t = ease(u, 249.85, northTie);
  return [
    u - t * off * Math.sin(turn),
    blend(q + s * depth, 0.66740819606 + off * Math.cos(turn), t),
  ];
}
function rim(u: number, s: number): Rim {
  const depth = blend(2.58, 2.1, ease(u, 249.85, northTie));
  return {
    edge: section(u, s),
    back: section(u, s, depth),
    height: 0.144,
    station: u,
    depth,
    branch: false,
    dark: edges[s > 0 ? 0 : 1].some(
      ([lo, hi]) => u >= lo - 1e-6 && u < hi - 1e-6,
    ),
  };
}
export const aulagaRims = [
  northStations.map((u) => rim(u, 1)),
  northStations.filter((u) => u >= westEnd).map((u) => rim(u, -1)),
  northStations.filter((u) => u <= startArm).map((u) => rim(u, -1)),
];
export const aulagaSegments = curbSegments(aulagaRims);

// Taper the unkerbed western arm back to the mapped width just before
// the bend. The northern and southern corners have different flares.
function cubic(a: UV, b: UV, c: UV, d: UV, t: number): UV {
  const s = 1 - t;
  const v = (j: number) =>
    s ** 3 * a[j] + 3 * s * s * t * b[j] + 3 * s * t * t * c[j] + t ** 3 * d[j];
  return [v(0), v(1)];
}
function side(t: number, s: number): UV {
  const end: UV = [
    204.66520124338 + s * 1.80446138102,
    -33.67855994558 + s * 0.73920168046,
  ];
  return s < 0
    ? cubic(section(startArm, -1), [191, -5.75], [196.45, -23.13], end, t)
    : cubic(section(westEnd, -1), [201.2, -5.25], [201.5, -19.7], end, t);
}
export const armSpans = Array.from({ length: 51 }, (_, i) =>
  [-1, 1].map((s) => side(i / 50, s)),
);
export const armCuts = northStations
  .filter((u) => u >= startArm && u <= westEnd)
  .map((u) => [u, (u - startArm) / (westEnd - startArm)]);
export function armPoint(i: number, fraction: number): UV {
  if (i === 0) return section(blend(startArm, westEnd, fraction), -1);
  const [a, b] = armSpans[i];
  return [blend(a[0], b[0], fraction), blend(a[1], b[1], fraction)];
}

// The same strips define the visible aggregate shoulder and the pressure
// split. Project onto the closest segment so the normal rotates around
// the flare. Reject the far side of the road and either pavement.
export const verges = [0, 1].map((j) =>
  armSpans.map((pair, i) => {
    const [u, q] = pair[j];
    const a = armSpans[Math.max(0, i - 1)][j],
      b = armSpans[Math.min(armSpans.length - 1, i + 1)][j];
    const x = b[0] - a[0],
      y = b[1] - a[1],
      k = (j ? 1 : -1) / Math.hypot(x, y);
    return { u, q, nx: -y * k, nz: x * k };
  }),
);
const shoulders = verges.flatMap((row) =>
  row.slice(1).map((b, i) => {
    const a = row[i],
      x = b.u - a.u,
      y = b.q - a.q;
    return { a, b, x, y, l2: x * x + y * y };
  }),
);
export function aulagaShoulder(
  p: Point,
  u: number,
  q: number,
  yaw: number,
  patch: Patch,
  tread: number,
  scale: number,
) {
  if (q > -4.98 || q < -34.42 || u < startArm || u > 208.5) return;
  let best = 2.4 ** 2,
    dist = -1,
    heading = 0;
  for (const { a, b, x, y, l2 } of shoulders) {
    const t = Math.max(0, Math.min(1, ((u - a.u) * x + (q - a.q) * y) / l2));
    const dx = u - a.u - x * t,
      dy = q - a.q - y * t;
    const d = dx * dx + dy * dy;
    if (d >= best) continue;
    best = d;
    const nx = blend(a.nx, b.nx, t),
      nz = blend(a.nz, b.nz, t);
    dist = (dx * nx + dy * nz) / Math.hypot(nx, nz);
    heading = yaw - Math.atan2(nz, nx);
  }
  if (best >= 2.4 ** 2 || dist < -0.3) return;
  const share = beyond(
    dist,
    0.35 * scale * tread * Math.abs(Math.cos(heading)),
    0.5 * tread * Math.abs(Math.sin(heading)),
  );
  if (!share) return;
  patch.gravelShare = share;
  patch.height += share * (patchAt("gravel", p, false).height - 0.012);
  if (share >= 0.5) patch.material = "gravel";
}

// Through lanes run outside the hatched island. Fit the paths in the
// survey frame while preserving the original graph and route distances.
const right = [
  [157.18, 1.668, -0.0138],
  [168, 2.24, 0.088],
  [186.8, 4.375, 0.034],
  [194.5, 4.4, -0.038],
  [206, 3.54, -0.093],
  [219, 2.69, -0.011],
  [240, 2.69, 0],
  [248, 2.72, -0.01],
  [258, 2.24, 0.01555],
  [262.77, 2.31636, 0.01555],
];
const left = [
  [157.17, -1.452, -0.0138],
  [166, -1.79, -0.062],
  [186.7, -3.39, -0.036],
  [195, -3.42, 0.022],
  [208, -2.14, 0.11],
  [226, -1.18, 0.012],
  [246, -0.985, 0.006],
  [262.82, -0.80326, 0.01555],
];
export function throughQ(u: number, s: number) {
  return interpolate(s > 0 ? right : left, u);
}
export function throughPoint(u: number, s: number): Pose {
  const slope = (throughQ(u + 0.12, s) - throughQ(u - 0.12, s)) / 0.24;
  return {
    ...at(u, throughQ(u, s), albahaca),
    yaw: albahaca.yaw + Math.atan(slope) + (s < 0 ? Math.PI : 0),
  };
}
export function sideLane(
  a: Point,
  b: Point,
  yaw: number,
  t: number,
  dir: number,
): Pose {
  const westLink = Math.abs((dir > 0 ? a.x : b.x) - 45920.2) < 0.1;
  const s = dir > 0 ? t : 1 - t;
  const off = (x: number) => 1.42 * (westLink ? ease(x, 0, 0.66) : 1);
  const delta = ((off(s + 0.001) - off(s - 0.001)) * dir) / 0.002;
  return {
    x: blend(a.x, b.x, t) - Math.sin(yaw) * off(s),
    z: blend(a.z, b.z, t) + Math.cos(yaw) * off(s),
    yaw: yaw + Math.atan2(delta, Math.hypot(b.x - a.x, b.z - a.z)),
  };
}
export function aulagaPoint(a: Point, b: Point, t: number, sign: number) {
  const from = frame(a, albahaca).u,
    to = frame(b, albahaca).u;
  // The two consecutive OSM links share one station at the junction.
  return throughPoint(blend(from, to, t), sign);
}
