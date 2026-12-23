import survey from "./diego-norte.json";
import { diegoPoint, diegoAxis } from "./diego.ts";
import { frame, at } from "./light-frame.ts";
import { ease, blend, interpolate } from "./profile.ts";
import type { Network, Point } from "./network.ts";
import type { Parked } from "./parking.ts";
import type { Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import { support, type Patch } from "./surface.ts";
import { terrainGrid } from "./terrain-grid.ts";

// Rotate around the road crossing. Keep the chainage of the school and
// the miniroundabout to within a metre without shearing either zebra.
export const dobleAxis = at(-257.47, -4.46, {
  ...diegoPoint(257.47, 4.46),
  yaw: diegoAxis.yaw + survey.milliradians / 1000,
});
export const doblePoint = (u: number, q: number) => at(u, q, dobleAxis);
export const dobleFrame = (p: Point) => frame(p, dobleAxis);
export const nearDoble = (p: Point) =>
  Math.abs(p.x - 46267) < 48 && Math.abs(p.z - 10457) < 78;
export const dobleWay = (way: number) => survey.ways.includes(way);
const ma = survey.flights[0];
export const dobleRows = ma.rows.map(({ bands, run: [u, width] }, j) => ({
  node: survey.nodes[j].node,
  u,
  lo: u - width / 2,
  hi: u + width / 2,
  stripes: bands.map((b) => ({ q: b![0], width: b![1] })),
}));
export const [aisle, main] = dobleRows;
export const dobleNode = (id?: number) => id === aisle.node || id === main.node;
export function dobleSetback(node: number, edge: number) {
  if (node === aisle.node) return aisle.hi + 1.24 - survey.nodes[0].u;
  const [u, w] = ma.bars[edge > 0 ? 1 : 0];
  return Math.abs(survey.nodes[1].u - u) + w / 2;
}
export function dobleTrim(i: number, length: number) {
  if ((i >= 56595 && i <= 56598) || (i >= 56714 && i <= 56718) || i === 224763)
    return { start: 0, end: 0 };
  if (i === 56713) return { start: 0, end: 18.85 };
  if (i === 224699) return { start: 15.5, end: length };
}
export const start = 162.39,
  end = 296.54;
const nose = 178;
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
  [end, -15.99, 0],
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
  [end, 8.4, 0],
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
  [end, -12.09, 0],
];
const right = [
  [nose, -2.21, 0.98],
  [181, -0.59, 0.07],
  [196, -0.27, 0],
  [198, -4.96, 0],
  [287, -4.96, 0],
  [end, 2.1, 0],
];
export const edges = [west, left, right, east];
export const lip = (u: number, j: number) => interpolate(edges[j], u);
export const opening = (u: number, j: number) =>
  j === 0 ? u > 242 && u < 249 : j === 3 ? u > 236.6 && u < 244.7 : u < nose;
export function doblePavement(p: Point) {
  if (!nearDoble(p)) return false;
  const { u, q } = dobleFrame(p);
  return (
    u >= start &&
    u <= end &&
    q >= lip(u, 0) &&
    q <= lip(u, 3) &&
    (u < nose || q <= lip(u, 1) || q >= lip(u, 2))
  );
}
export const stations = [
  ...new Set([
    ...edges.flat().map((a) => a[0]),
    ...Array.from({ length: 268 }, (_, i) => 162.5 + i * 0.5),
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
  const drop = ease(delta, 1.58, 2.82);
  // A single, low slab at the refuge. The two sides meet without a crest.
  return middle
    ? blend(0.019, 0.122, drop) * ease(u, nose, nose + 1.1)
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
const ink = coverage(dobleMarks);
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
  if (u < start || u > end) return;
  const share = ink(u, q, heading + steer, tread, 0, scale);
  if (share > 0) {
    patch.paintShare = share;
    patch.height = 0.001 * share;
    if (share >= 0.5) patch.material = "paint";
  }
  if (Math.abs(u - 256.6) > 3.8) return;
  const j = q < -13 ? 0 : q < midQ(u) ? 1 : q < 2 ? 2 : 3;
  const side = sign(j),
    depth = (x: number, y: number) => side * (y - lip(x, j));
  const fade = (x: number, d: number) =>
    ease(Math.abs(x - 256.6), 3.7, 3.04) * ease(d, 2.4, 1.94);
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
const terrain = terrainGrid(doblePoint, 150, -35, 33, 15);
export function dobleHeight(net: Network, x: number, z: number, h: number) {
  const { u, q } = dobleFrame({ x, z });
  if (u <= start || u >= end || Math.abs(q) >= 27) return h;
  const lateral = blend(27, 20, ease(Math.abs(u - 242), 12, 5));
  const weight =
    ease(u, start, 176) *
    ease(u, end, 282) *
    ease(Math.abs(q), lateral, lateral - 4.5);
  return weight ? blend(h, terrain(net, u, q), weight) : h;
}
