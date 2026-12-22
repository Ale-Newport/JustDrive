import { coverage } from "./paint-area.ts";
import plan from "./forecourt.json";
import type { Point, Pose } from "./network.ts";
import { indexPaint, type Mark } from "./markings.ts";

export const forecourt = plan;
const dx = Math.cos(plan.yaw),
  dz = Math.sin(plan.yaw);
export function pad(u: number, v: number, angle = 0): Pose {
  return {
    x: plan.x + dx * u - dz * v,
    z: plan.z + dz * u + dx * v,
    yaw: plan.yaw + angle,
  };
}
export function padLocal(p: Point) {
  const x = p.x - plan.x,
    z = p.z - plan.z;
  return { u: x * dx + z * dz, v: z * dx - x * dz };
}
export const nearPad = (p: Point) =>
  Math.abs(p.x - 45163) < 65 && Math.abs(p.z - 12046) < 42;
export const serviceWays = new Set(plan.aisles);
export function forecourtBuilding(row: number[]) {
  if (row[1] < 451150 || row[1] > 451790 || row[2] < 120260 || row[2] > 120660)
    return -1;
  return plan.buildings.findIndex(
    ({ ring }) =>
      ring.length === row.length && ring.every((v, i) => v === row[i]),
  );
}
type Pair = [number, number];
// Clockwise in map coordinates. Interpolate the boundaries in shadow.
// The opening on the west leads to the small adjacent traffic circle.
export const apron: Pair[] = [
  [-67.6, 1],
  [-60.7, -0.99],
  [-54.8, -3.91],
  [-49.5, -11.28],
  [-10.8, -11.86],
  [22.36, -11.91],
  [28.82, -3.27],
  [26.15, 16.58],
  [19.3, 16.73],
  [19.3, 12.87],
  [13.62, 12.74],
  [13.42, 20.33],
  [11.05, 20.57],
  [11.34, 28.56],
  [-10.24, 28.63],
  [-10.13, 31.48],
  [-33, 32.24],
  [-66.85, 32.58],
  [-67.58, 23.21],
];
export function padPavement(p: Point) {
  if (!nearPad(p)) return false;
  const { u, v } = padLocal(p);
  let inside = false;
  for (let i = 0, j = apron.length - 1; i < apron.length; j = i++) {
    const [a, b] = apron[i],
      [c, d] = apron[j];
    if (v > b !== v > d && u < a + ((c - a) * (v - b)) / (d - b))
      inside = !inside;
  }
  return inside;
}
export function omitService(way: number, p: Point) {
  // Leave the short connections to the adjoining western roundabout.
  return (
    serviceWays.has(way) &&
    (way !== 824199613 || padLocal(p).u >= -61 || padLocal(p).v > 0.38)
  );
}
const pair = (u: number, v: number): Pair => {
  const p = pad(u, v);
  return [p.x, p.z];
};
export const padMarks: Mark[] = [];
function line(x: number, y: number, a: number, b: number, width = 0.115) {
  padMarks.push({ a: pair(x, y), b: pair(a, b), width });
}
const { pitch: w, depth: h } = plan;
export const targetColumn = 2;
export const slot = pad((targetColumn + 0.5) * w, -h * 0.5, -Math.PI / 2);
export const padCars: (Pose & { index: number })[] = [];
function park(u: number, v: number, a: number, index: number) {
  padCars.push({ ...pad(u, v, a), index });
}
// Fit to the central twelve spaces. The exercise bay remains unoccupied.
for (let i = 0; i <= 6; i++) line(i * w, -plan.northEnds[i], i * w, h);
line(0, 0, w * 6, 0);
for (const [i, index] of [2, 5, -1, 8, -1, 4].entries()) {
  if (index >= 0)
    park((i + 0.5) * w, -h * 0.5, i === 5 ? Math.PI / 2 : -Math.PI / 2, index);
}
for (const [i, index] of [-1, 1, 3, -1, 2, 7].entries()) {
  if (index >= 0)
    park((i + 0.5) * w, h * 0.5, i === 2 ? Math.PI / 2 : -Math.PI / 2, index);
}
// The three additional fits share their axes and spacing with the
// parked bodies, wheel patches and map. Ends remain approximations.
export const sideRows = [
  { name: "west", start: -10.22, end: -5.27, models: [2, -1, 8, 1] },
  { name: "east", start: 21.33, end: 26.11, models: [-1, 2, 8, -1] },
  { name: "south", start: 10.73, end: 15.72, models: [3, -1, 5, -1] },
] as const;
for (const { name, start, end, models } of sideRows) {
  const row = plan.sides[name];
  const at = (t: number, i: number): Pair => {
    const n = row.first + i * row.pitch + (t - row.mid) * row.slope;
    return name === "south" ? [n, t] : [t, n];
  };
  for (let i = 0; i <= models.length; i++) {
    const a = at(start, i),
      b = at(end, i);
    line(...a, ...b);
    const index = models[i];
    if (index >= 0) {
      const center = at((start + end) * 0.5, i + 0.5);
      park(...center, Math.atan2(a[1] - b[1], a[0] - b[0]), index);
    }
  }
}
// The strip against the shop is unresolved under equipment and vehicles.
for (let i = 0; i <= 4; i++) {
  const v = -0.7 + i * 2.67;
  line(-24.4, v, -19.58, v);
  if (i === 0 || i === 2) park(-22.04, v + 1.31, 0, i === 0 ? 8 : 3);
}
for (let j = 0; j < 4; j++)
  line(20.24, -3.57 + j * 0.27, 21.76, -3.57 + j * 0.27, 0.17);
function arrow(x: number, y: number, t: number) {
  const c = Math.cos(t),
    s = Math.sin(t);
  line(x - c * 1.72, y - s * 1.72, x + 1.29 * c, y + 1.29 * s, 0.18);
  for (const d of [-1, 1])
    line(
      x + 0.3 * c + d * 0.48 * s,
      y + 0.3 * s - d * 0.48 * c,
      x + 1.35 * c,
      y + 1.35 * s,
      0.21,
    );
}
for (const [u, v, a] of [
  [8.9, -8.22, 0],
  [17.7, 1.9, 1.57],
  [5.7, 7.99, Math.PI],
  [-2.65, 0.18, -1.57],
  [-15.82, 5.3, 1.57],
  [-36.5, -7.8, 0],
  [-46.2, 19.65, Math.PI],
  [-31.4, 19.58, Math.PI],
])
  arrow(u, v, a);
// Contrast in the cast shadow suggests a striped pedestrian route.
// This is visual paint only. No crossing priority is inferred.
for (let j = 0; j < 6; j++)
  line(-17.72, 22.7 + j * 1.03, -7.42, 22.7 + j * 1.03, 0.47);
for (let j = 0; j < 7; j++) {
  line(-10.2 + j * 0.76, -7.38, -9.6 + j * 0.76, -6.64, 0.25);
  line(-10.1 + j * 0.73, -1.13, -9.5 + j * 0.73, -0.48, 0.21);
}
for (const u of [-60.6, -49.67, -38.1]) {
  line(u, 15.19, u, 17.04, 0.135);
  line(u, 17.04, u + 3.46, 17.04, 0.135);
  line(u, 15.18, u - 0.35, 15.87, 0.183);
  line(u, 15.18, u + 0.35, 15.87, 0.183);
}
for (const v of [-1.4, 14.31]) {
  line(-3.42, v, -1.94, v, 0.18);
  line(-3.42, v, -2.68, v + 1.75, 0.18);
  line(-1.94, v, -2.68, v + 1.75, 0.18);
}
const paint = indexPaint(padMarks);
const area = coverage(padMarks);
export function padArea(p: Point, yaw: number, tread: number, scale = 1) {
  return area(p.x, p.z, yaw, tread, 0, scale);
}
export function padPaint(p: Point) {
  return paint(p.x, p.z);
}

// The two roof outlines are open underneath. Only solid supports and
// dispenser islands participate in body contacts and reversing sensors.
export const islands = [-56.2, -44.12, -35.28];
export const fixtures = [
  ...islands.map((u) => ({
    ...pad(u, 7.73, Math.PI / 2),
    width: 1.04,
    length: 5.7,
  })),
  ...[-66.17, -61.77].flatMap((u) =>
    [26.76, 31.62].map((v) => ({ ...pad(u, v), length: 0.29, width: 0.29 })),
  ),
];
// Walkable boundary on the Hoya de la Gallina and roundabout sides.
// Positive normal points inward. Leave the openings to the west free.
export const boundary = apron.slice(3, 8).flatMap(([x, y], j) => {
  const [a, b] = apron[j + 4],
    p = pad(x, y),
    q = pad(a, b);
  const span = Math.hypot(q.x - p.x, q.z - p.z),
    n = Math.ceil(span / 0.72);
  const tx = (q.x - p.x) / span,
    tz = (q.z - p.z) / span;
  return Array.from({ length: n }, (_, k) => ({
    x: p.x + (tx * k * span) / n,
    z: p.z + (tz * k * span) / n,
    tx,
    tz,
    nx: -tz,
    nz: tx,
    length: span / n,
    height: 0.156,
  }));
});
