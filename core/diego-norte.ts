import {
  penichetMarks,
  nearPenichet,
  penichetWay,
  penichetRow,
  penichetLine,
  penichetSetback,
  penichetTrim,
  onPenichet,
  penichetHeight,
  penichetContact,
} from "./penichet.ts";
import survey from "./diego-norte.json";
import giro from "./diego-giro.json";
import { dobleAxis, doblePoint, dobleFrame } from "./doble-axis.ts";
export { dobleAxis, doblePoint, dobleFrame };
import { ease, blend, interpolate } from "./profile.ts";
import type { Network, Point } from "./network.ts";
import type { Parked } from "./parking.ts";
import type { Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import { support, type Patch } from "./surface.ts";
import { terrainGrid } from "./terrain-grid.ts";

export const nearDoble = (p: Point) =>
  (Math.abs(p.x - 46280) < 65 && Math.abs(p.z - 10394) < 142) ||
  nearPenichet(p);
export const dobleWay = (way: number) =>
  survey.ways.includes(way) || penichetWay(way);
const ma = survey.flights[0];
export const dobleRows = ma.rows.map(({ bands, run: [u, width] }, j) => ({
  node: survey.nodes[j].node,
  u,
  lo: u - width / 2,
  hi: u + width / 2,
  stripes: bands.map((b) => ({ q: b![0], width: b![1] })),
}));
export const [aisle, main] = dobleRows;
const recent = giro.flights[0];
export const stop76 = giro.stop;
export const paso76 = {
  node: giro.cross.node,
  u: recent.run[0],
  lo: recent.run[0] - recent.run[1] / 2,
  hi: recent.run[0] + recent.run[1] / 2,
  stripes: recent.bands.map((b) => ({ q: b![0], width: b![1] })),
};
const axis = recent.centre.map(([u, q]) => [u, q, 0.012]);
export const line76 = (u: number) => interpolate(axis, u);
// Centre the wheels in the available lane instead of following the
// older graph axis as it diverges under the two rows of parked cars.
export function giroLane(u: number, dir: number, bus = false) {
  const offset = (s: number) => {
    const k = ease(s, 296.5, 310) * ease(s, 415.7, 396);
    const lane = blend(5.24 + dir * 1.56, 4.93 + dir * 1.56, ease(s, 308, 397));
    const centre =
      line76(s) + dir * (dir > 0 ? 1.83 - 0.49 * ease(s, 352, 381) : 1.59);
    const bay = bus ? ease(s, 362, 378) * ease(s, 405, 389) : 0;
    const right = dir > 0 ? 1.86 : 1.88;
    return blend(
      blend(lane, blend(centre, 1.66, bay), k),
      penichetLine(s) + dir * right,
      ease(s, 392, 411),
    );
  };
  const p = doblePoint(u, offset(u));
  p.yaw +=
    Math.atan((offset(u + 0.05) - offset(u - 0.05)) * 10) +
    (dir < 0 ? Math.PI : 0);
  return p;
}
export const dobleNode = (id?: number) =>
  id === aisle.node ||
  id === main.node ||
  id === paso76.node ||
  id === penichetRow.node;
export function dobleSetback(node: number, edge: number) {
  if (node === penichetRow.node) return penichetSetback(edge);
  if (node === paso76.node) {
    const [u, w] = recent.bars[edge > 0 ? 1 : 0]!;
    return Math.abs(giro.cross.u - u) + w / 2;
  }
  if (node === aisle.node) return aisle.hi + 1.24 - survey.nodes[0].u;
  const [u, w] = ma.bars[edge > 0 ? 1 : 0];
  return Math.abs(survey.nodes[1].u - u) + w / 2;
}
export function dobleTrim(i: number, length: number) {
  if ((i >= 56595 && i <= 56601) || (i >= 56712 && i <= 56718) || i === 224763)
    return { start: 0, end: 0 };
  if (i === 224699) return { start: 15.5, end: length };
  return penichetTrim(i, length);
}
export const start = 162.39,
  end = 415.7;
const nose = 178,
  tip = giro.lip[3][0];
const west = [
  [start, 1.39, 0],
  [165, 0.12, -0.75],
  [171, -8.25, -0.68],
  [191, -20.47, -0.5],
  [195, -21.24, 0],
  [240, -21.24, 0],
  [242, -22.25, 0],
  [249, -22.25, 0],
  [250.75, -21.24, 0],
  [287, -21.24, 0],
  [314.5, -21.24, 0],
  [318.4, -19.57, 1.82],
  [327.7, -2.16, 1.82],
  [331, 0.08, 0],
  [373, 0.08, 0],
  [375, -0.14, 0],
  [391, -0.14, 0],
  [397, 0.12, 0],
  [403, 0.12, 0],
  [end, 1.8, 0],
];
const east = [
  [start, 7.63, 0],
  [168, 14.48, 0],
  [215.6, 14.48, 0],
  [218, 10.36, 0],
  [234, 10.36, 0],
  [236.6, 20.56, 0],
  [244.7, 20.56, 0],
  [247.32, 10.1, 0],
  [258.67, 10.1, 0],
  [261.28, 14.6, 0],
  [287, 14.6, 0],
  [370, 14.68, 0],
  [377, 14.38, 0],
  [381, 11.44, 0],
  [398, 11.44, 0],
  [end, 10.12, 0.065],
];
// The parking aisle and the through road share a slip at the south end.
// Sample both faces of the splitter in the same sections as the outer kerbs.
const left = [
  [nose, -2.21, -0.57],
  [181, -3.96, -0.55],
  [195, -11.72, -0.44],
  [199, -12.21, 0],
  [201, -6.05, 0],
  [287, -6.05, 0],
  [...giro.lip[6], 0],
  [...giro.lip[5], -1.6],
  [...giro.lip[4], 0],
  [tip, -0.736, 1.67],
];
const right = [
  [nose, -2.21, 0.98],
  [181, -0.59, 0.07],
  [196, -0.27, 0],
  [198, -4.96, 0],
  [287, -4.96, 0],
  [...giro.lip[7], 0],
  [...giro.lip[0], 0.78],
  [...giro.lip[1], 0],
  [tip, -0.736, -1.34],
];
export const edges = [west, left, right, east];
export const lip = (u: number, j: number) => interpolate(edges[j], u);
export const opening = (u: number, j: number) =>
  j === 0
    ? u > 242 && u < 249
    : j === 3
      ? u > 236.6 && u < 244.7
      : u < nose || u > tip;
export function doblePavement(p: Point) {
  if (!nearDoble(p)) return false;
  const { u, q } = dobleFrame(p);
  if (u > 415)
    return onPenichet(u, q) || (u <= end && q >= lip(u, 0) && q <= lip(u, 3));
  return (
    u >= start &&
    u <= end &&
    q >= lip(u, 0) &&
    q <= lip(u, 3) &&
    (u < nose || u > tip || q <= lip(u, 1) || q >= lip(u, 2))
  );
}
export const stations = [
  ...new Set([
    ...edges.flat().map((a) => a[0]),
    ...Array.from({ length: 507 }, (_, i) => 162.5 + i * 0.5),
    ...Array.from({ length: 89 }, (_, i) => 353 + i * 0.125),
    ...Array.from({ length: 105 }, (_, i) => 250 + i * 0.125),
  ]),
].sort((a, b) => a - b);
export const outside = (j: number) => j === 0 || j === 3;
export const sign = (j: number) => (j % 2 ? 1 : -1);
export const midQ = (u: number) => (lip(u, 1) + lip(u, 2)) / 2;
export function slab(u: number, d: number, j: number) {
  const middle = !outside(j);
  const delta = middle
    ? Math.max(0, Math.abs(u - (aisle.u + main.u) / 2) - 0.25)
    : Math.abs(u - (j === 0 ? aisle.u : main.u));
  const drop =
    u > 330
      ? ease(Math.abs(u - paso76.u), 1.81, 3.04)
      : ease(delta, 1.58, 2.82);
  // A single, low slab at the refuge. The two sides meet without a crest.
  return middle
    ? blend(0.019, 0.122, drop) *
        ease(u, nose, nose + 1.1) *
        ease(u, tip, tip - 0.48)
    : blend(blend(0.018, 0.122, drop), 0.143, ease(d, 0, 1.56));
}
export const dobleKerbs = edges.flatMap((_, j) =>
  stations.slice(1).flatMap((b, i) => {
    const a = stations[i],
      t = (a + b) / 2,
      height = slab(t, 0, j);
    if (opening(t, j) || height < 0.072) return [];
    const p = doblePoint(a, lip(a, j)),
      r = doblePoint(b, lip(b, j));
    const length = Math.hypot(r.x - p.x, r.z - p.z),
      tx = (r.x - p.x) / length,
      tz = (r.z - p.z) / length;
    return [
      {
        x: p.x,
        z: p.z,
        tx,
        tz,
        nx: sign(j) * tz,
        nz: -sign(j) * tx,
        height,
        length,
      },
    ];
  }),
);

export const dobleMarks: Mark[] = [];
function line(a: number, q: number, b: number, r: number, width = 0.104) {
  dobleMarks.push({ a: [a, q], b: [b, r], width });
}
for (const row of dobleRows)
  for (const { q, width } of row.stripes) line(row.lo, q, row.hi, q, width);
// Approximate transverse line before the mapped STOP on the oblique exit.
line(172.042, -3.035, 174.63, -0.129, 0.32);
for (const [u, w] of ma.bars) line(u, 4.5, u, u > 256 ? 0.08 : 9.82, w);
for (const [a, b] of [
  [177, 232.7],
  [243.7, ma.bars[1][0]],
  [ma.bars[0][0], 290.6],
])
  line(a, 4.5, b, 4.5, 0.165);
for (let u = 233.3; u < 243; u += 2.05) line(u, 4.5, u + 1.14, 4.5, 0.165);
for (const [tip, q, dir] of [
  [189, 6.93, 1],
  [293.6, 7.01, 1],
  [289.1, 2.36, -1],
]) {
  line(tip - 4.9 * dir, q, tip - 0.22 * dir, q, 0.226);
  for (let i = 0; i < 11; i++)
    line(
      tip - 0.16 * i * dir,
      q,
      tip - 0.16 * (i + 1) * dir,
      q,
      0.105 + i * 0.091,
    );
}
// Representative parked cars, outside the two crossing corridors and
// the swept paths of turns into both driveways. Empty slots are intentional.
export const dobleCars: Parked[] = [];
for (const [row, q] of [-18.71, -8.54, -2.45, 12.02].entries()) {
  const begin = [195.2, 201.4, 198.8, 169][row];
  for (let i = 0; begin + i * 2.52 < 287; i++) {
    const u = begin + i * 2.52;
    if (
      (row === 0 && u > 237 && u < 252) ||
      (row === 3 && u > 215.8 && u < 261) ||
      (u > 251.65 && u < 261)
    )
      continue;
    const dir = row % 2 ? 1 : -1;
    line(u, q - dir * 2.58, u, q + dir * 2.25);
    if (
      u > 283 ||
      (u > 248 && u < 265) ||
      (row === 3 && u > 211 && u < 265) ||
      (row === 0 && u > 233 && u < 264) ||
      ![0, 2, 3].includes((i + row * 2) % 9)
    )
      continue;
    const p = doblePoint(u + 1.26, q);
    dobleCars.push({
      ...p,
      yaw: p.yaw + Math.PI * ((i + row) % 3 ? -0.5 : 0.5) + 0.018 * Math.cos(i),
      index: (row * 3 + i) % 5,
    });
  }
}
// The last four strips pass under the shadow of a parked vehicle in
// the MA image. Extend the measured central run to the east pavement.
for (const { q, width } of paso76.stripes)
  line(paso76.lo, q, paso76.hi, q, width);
for (const [i, bar] of recent.bars.entries()) {
  const [u, w] = bar!;
  line(u, line76(u), u, i ? 10.16 : 2.48, w);
}
for (const [x, y] of [
  [290.6, 316.5],
  [325.5, 354.28],
  [362.77, 410],
]) {
  const q = (s: number) =>
    s < 299 ? blend(4.5, line76(299), ease(s, 290.6, 299)) : line76(s);
  for (let u = x; u < y; u += 2) {
    const r = Math.min(u + 2, y);
    line(u, q(u), r, q(r), 0.155);
  }
}
for (let u = 317; u < 325; u += 2)
  line(u, line76(u), u + 1.05, line76(u + 1.05), 0.155);
// Diagonal bay hatch and BUS stencil. These strokes are visual
// estimates. They share contact area with the drawn white paint.
// Leave the centre of the bay clear for the three painted letters.
line(380.02, 0.23, 380.83, 2.14, 0.136);
line(380.83, 2.14, 381.69, 0.29, 0.136);
for (const start of [384.34, 389.59, 394.84]) {
  line(start, 0.23, start + 0.81, 2.14, 0.136);
  line(start + 0.81, 2.14, start + 2.14, 0.29, 0.136);
  line(start + 2.14, 0.29, start + 3.46, 2.14, 0.136);
  line(start + 3.46, 2.14, start + 4.79, 0.23, 0.136);
}
for (const q of [3.59, 4.21, 4.83]) line(375.28, q, 376.65, q, 0.297);
for (const u of [
  372.39, 374.51, 376.63, 378.75, 401.93, 404.11, 406.29, 408.47,
])
  line(u, 2.41, u + 1.09, 2.41, 0.138);
line(379.84, 2.37, 379.84, 0.12, 0.13);
line(410, 2.41, 410, 0.87, 0.13);
const letters = [
  [
    [0, 0],
    [1, 0],
    [1, 0.85],
    [0.82, 1],
    [0.5, 0.9],
    [0.5, 0],
    [0.5, 0.9],
    [0.19, 1],
    [0, 0.85],
    [0, 0],
  ],
  [
    [1, 0],
    [0.16, 0],
    [0, 0.16],
    [0, 0.84],
    [0.16, 1],
    [1, 1],
  ],
  [
    [0.82, 0],
    [1, 0.21],
    [1, 0.89],
    [0.85, 1],
    [0.56, 1],
    [0.5, 0.85],
    [0.5, 0.15],
    [0.39, 0],
    [0.16, 0],
    [0, 0.15],
    [0, 0.86],
    [0.17, 1],
  ],
];
for (const [j, glyph] of letters.entries()) {
  const origin = 2.08 - 0.575 * j;
  const lateral = (y: number) => origin - 0.404 * (j === 2 ? 1 - y : y);
  for (let k = 1; k < glyph.length; k++) {
    const [x, y] = glyph[k - 1],
      [X, Y] = glyph[k];
    line(383.7 - 1.68 * x, lateral(y), 383.7 - 1.68 * X, lateral(Y), 0.097);
  }
}
// Faded shared-lane marking. The digits in the oval are not resolved.
for (const u of [400.98, 402.035]) {
  line(u, 4.36, u + 0.52, 2.98, 0.25);
  line(u, 4.36, u + 0.52, 5.74, 0.25);
}
function oval(
  u: number,
  q: number,
  l: number,
  w: number,
  steps: number,
  width: number,
) {
  const a = (2 * Math.PI) / steps;
  for (let j = 0; j < steps; j++)
    line(
      u + l * Math.sin(a * j),
      q + w * Math.cos(a * j),
      u + l * Math.sin(a * (j + 1)),
      q + w * Math.cos(a * (j + 1)),
      width,
    );
}
oval(408.84, 4.36, 1.63, 0.994, 28, 0.253);
for (const q of [3.8, 4.92]) oval(405.03, q, 0.485, 0.305, 12, 0.115);
line(405.03, 4.92, 404.41, 4.66, 0.111);
line(404.41, 4.66, 404.99, 4.33, 0.111);
line(404.99, 4.33, 405.03, 4.92, 0.111);
line(404.99, 4.33, 404.51, 4.03, 0.111);
line(404.51, 4.03, 404.41, 4.66, 0.111);
line(405.03, 3.8, 404.2, 4.14, 0.111);
line(404.2, 4.14, 404.2, 3.85, 0.111);
// Simulated occupancy, with an unobstructed door zone and zebra.
function parked(u: number, q: number, heading: number, index: number) {
  const p = doblePoint(u, q);
  dobleCars.push({ ...p, yaw: p.yaw + heading, index });
}
for (const [q, from, n] of [
  [-18.73, 288.44, 10],
  [-8.56, 286.96, 7],
  [-2.38, 287.95, 6],
  [12.13, 287.64, 25],
  [12.13, 364, 4],
]) {
  for (let k = 0; k <= n; k++) {
    const u = from + 2.55 * k;
    line(u, q - 2.27, u, q + 2.27, 0.09);
    if (k < n && (k * 7 + Math.round(q) + 25) % 10 < 6)
      parked(u + 1.275, q, ((k % 3 ? 1 : -1) * Math.PI) / 2, (k + 2) % 5);
  }
}
for (const u of [333.7, 340.2, 346.7]) {
  parked(u, 1.04, Math.PI, 0);
  line(u - 3.1, 2.48, u + 3.1, 2.48, 0.105);
}
for (const u of [384.7, 391.6]) parked(u, 10.365, 0, 1);
for (let j = 0; j <= 6; j++) {
  const q = -17.32 + j * 2.35,
    u = 329.52 + 0.53 * q;
  line(u, q, u - 4.1, q + 2.173, 0.1);
  if (j === 0 || j === 2 || j === 3 || j === 5)
    parked(u - 2.04, q + 2.38, Math.PI - Math.atan(0.53), 0);
}

// One coverage calculation at the seam, including the last oval and the new axis.
const ink = coverage([...dobleMarks, ...penichetMarks]);
export function dobleContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = dobleFrame(p),
    heading = yaw - dobleAxis.yaw;
  if (u > end) return penichetContact(p, yaw, patch, tread, steer, scale);
  if (u < start) return;
  const share = ink(u, q, heading + steer, tread, 0, scale);
  if (share > 0) {
    patch.paintShare = share;
    patch.height = 0.001 * share;
    if (share >= 0.5) patch.material = "paint";
  }
  const cross = u > 330 ? paso76.u : 256.6;
  if (Math.abs(u - cross) > 3.8) return;
  const j =
    u > 330 ? (q < 7 ? 0 : 3) : q < -13 ? 0 : q < midQ(u) ? 1 : q < 2 ? 2 : 3;
  const side = sign(j),
    depth = (x: number, y: number) => side * (y - lip(x, j));
  const fade = (x: number, d: number) =>
    ease(Math.abs(x - cross), 3.7, 3.04) * ease(d, 2.4, 1.94);
  const d = depth(u, q);
  if (d < -0.21 || d > 2.42) return;
  support(
    u,
    q,
    heading,
    patch,
    tread,
    steer,
    scale,
    (x) => side * lip(x, j),
    (x, y) => {
      const t = depth(x, y);
      return slab(x, t, j) * ease(t, -0.195, 0.195) * fade(x, t);
    },
    fade(u, d),
    side,
  );
}
// The terrain samples include the raised eastern frontage at the stop.
// Compress the lateral sampling window on the carriageway, then taper
// out before the original terrain takes over beyond the stop.
const terrain = terrainGrid(
  (u, q) =>
    doblePoint(
      u,
      blend(
        q,
        5 + 0.55 * (q - 5),
        ease(u, 300, 330) * ease(u, 415, 395) * ease(Math.abs(q - 5), 23, 10),
      ),
    ),
  150,
  -35,
  57,
  15,
);
export function dobleHeight(net: Network, x: number, z: number, h: number) {
  const { u, q } = dobleFrame({ x, z });
  if (u > 406) h = penichetHeight(net, u, q, h);
  if (u <= start || u >= end || Math.abs(q) >= 27) return h;
  const lateral = blend(27, 20, ease(Math.abs(u - 242), 12, 5));
  const weight =
    ease(u, start, 176) *
    ease(u, end, 399) *
    ease(Math.abs(q), lateral, lateral - 4.5);
  return weight ? blend(h, terrain(net, u, q), weight) : h;
}
